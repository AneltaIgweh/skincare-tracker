const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const R = require("../routine.js");
const P = require("../photos.js");

const START = "2026-11-02";

function isoFor(week, weekday) {
  const start = R.weekStart(START, week);
  return R.addDays(start, (weekday - R.weekdayIndex(start) + 7) % 7);
}

test("weeks continue past week 4 with the full routine", () => {
  [5, 6, 12, 40].forEach((week) => {
    const monday = R.planForDate(START, isoFor(week, 1), R.blankDay(), false);
    assert.equal(monday.weekNumber, week);
    assert.equal(monday.plan.phase, 4);
    assert.match(monday.plan.intro, new RegExp("Week " + week));
    assert.equal(R.findItem(monday.plan, "pm-bha").status, "ready");
    assert.equal(R.findItem(monday.plan, "pm-sa").status, "ready");
    assert.match(R.findItem(monday.plan, "pm-serum").line, /Rest of face/);

    const tuesday = R.planForDate(START, isoFor(week, 2), R.blankDay(), false).plan;
    assert.equal(R.findItem(tuesday, "pm-bha").status, "blocked");
    assert.equal(R.findItem(tuesday, "pm-sa").status, "blocked");
    assert.equal(R.findItem(tuesday, "pm-amlactin").status, "ready");
    assert.match(R.findItem(tuesday, "pm-serum").line, /including chin/);

    const friday = R.planForDate(START, isoFor(week, 5), R.blankDay(), false).plan;
    assert.equal(R.findItem(friday, "pm-bha").status, "blocked");
    assert.equal(R.findItem(friday, "pm-sa").status, "ready");

    const sunday = R.planForDate(START, isoFor(week, 0), R.blankDay(), false).plan;
    assert.equal(R.findItem(sunday, "pm-bha").status, "blocked");
    assert.equal(R.findItem(sunday, "pm-sa").status, "blocked");
    assert.equal(R.findItem(sunday, "pm-amlactin").optional, true);
    ["pm-scar", "pm-aestura", "pm-lip"].forEach((id) => {
      assert.notEqual(R.findItem(sunday, id).status, "blocked");
    });
  });
  const dates = [];
  for (let i = 0; i < 7; i += 1) dates.push(R.addDays(R.weekStart(START, 9), i));
  assert.equal(new Set(dates.map((iso) => R.weekdayIndex(iso))).size, 7);
  assert.equal(R.weekNumberOf(START, dates[6]), 9);
});

test("Differin still starts at week 8 on later weeks", () => {
  const early = R.planForDate(START, isoFor(7, 2), R.blankDay(), true).plan;
  assert.match(R.findItem(early, "pm-differin").reason, /week 8/);
  const later = R.planForDate(START, isoFor(8, 4), R.blankDay(), true).plan;
  assert.equal(R.findItem(later, "pm-differin").status, "ready");
  assert.match(R.findItem(later, "pm-serum").reason, /Differin night/);
  const far = R.planForDate(START, isoFor(20, 2), R.blankDay(), true).plan;
  assert.equal(R.findItem(far, "pm-differin").status, "ready");
  assert.equal(R.findItem(far, "pm-bha").status, "blocked");
});

test("progress counts completion, actives, and streaks across weeks", () => {
  const monday = isoFor(1, 1);
  const days = {};
  const first = R.planForDate(START, monday, R.blankDay(), false).plan;
  const required = R.allItems(first).filter((item) => !item.virtual && !item.optional && item.status !== "blocked").map((item) => item.id);
  days[monday] = Object.assign(R.blankDay(), { checks: required });
  const tuesday = R.addDays(monday, 1);
  days[tuesday] = Object.assign(R.blankDay(), { checks: ["pm-amlactin"], shavedLegs: true, irritated: true });
  const report = R.buildProgress(START, days, false, tuesday);
  assert.equal(report.weeks.length, 1);
  assert.ok(report.weeks[0].morningTotal > 0);
  assert.ok(report.weeks[0].morningDone > 0);
  assert.ok(report.weeks[0].morningDone < report.weeks[0].morningTotal);
  assert.equal(report.totals.shavedLegDays, 1);
  assert.equal(report.totals.irritatedDays, 1);
  assert.equal(report.currentStreak, 1);
  assert.equal(report.bestStreak, 1);
  assert.equal(report.totals.bhaScheduled, 0);

  const later = R.buildProgress(START, {}, false, isoFor(6, 1));
  assert.equal(later.weeks.length, 6);
  assert.equal(later.weeks[4].week, 5);
  assert.equal(later.weeks[5].week, 6);
  assert.ok(later.totals.bhaScheduled > 4);
});

test("photo names, missing weeks, and backups stay on device data only", () => {
  assert.equal(P.cleanAreaName("  Face  "), "Face");
  assert.equal(P.cleanAreaName("Chin — jaw"), "Chin - jaw");
  assert.equal(P.cleanAreaName(""), "");
  assert.equal(P.cleanAreaName("x".repeat(50)).length, 40);
  const missing = P.weeksMissingPhotos(START, isoFor(3, 1), [1], R.weekNumberOf);
  assert.deepEqual(missing, [2, 3]);
  const backup = P.buildPhotoBackup(
    [{ id: "a1", name: "Legs" }],
    [{ id: "p1", areaId: "a1", weekNumber: 2, createdAt: "2026-11-09T00:00:00.000Z", dataBase64: "abc" }]
  );
  assert.equal(backup.kind, "skincare-photos");
  assert.equal(JSON.stringify(backup).indexOf("checks"), -1);
  const parsed = P.parsePhotoBackup(backup);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.photos[0].weekNumber, 2);
  assert.equal(P.parsePhotoBackup({ version: 1, days: {} }).ok, false);
});

test("photo buttons are real file inputs the phone can open", () => {
  const app = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
  const css = fs.readFileSync(path.join(__dirname, "..", "styles.css"), "utf8");
  assert.match(app, /Take photo/);
  assert.match(app, /Choose from library/);
  assert.match(app, /accept="image\/\*"/);
  assert.match(app, /capture="environment"/);
  assert.match(app, /useCamera \? ' capture="environment"' : ''/);
  assert.match(css, /\.photo-input\s*\{[^}]*opacity:\s*0/s);
  assert.equal(/\.photo-input\s*\{[^}]*display:\s*none/s.test(css), false);
  assert.equal(/\.photo-input\s*\{[^}]*clip:\s*rect\(0/s.test(css), false);
  assert.match(app, /maxSide = 1600/);
  assert.match(app, /"image\/jpeg", 0\.85/);
  const sw = fs.readFileSync(path.join(__dirname, "..", "sw.js"), "utf8");
  assert.match(sw, /skincare-routine-v4/);
});

const test = require("node:test");
const assert = require("node:assert/strict");
const R = require("../routine.js");

const START = "2026-11-02"; // Monday

function isoForWeekday(weekNumber, weekday) {
  const start = R.weekStart(START, weekNumber);
  const startDow = R.weekdayIndex(start);
  const delta = (weekday - startDow + 7) % 7;
  return R.addDays(start, delta);
}

function planOn(weekNumber, weekday, extra) {
  const iso = isoForWeekday(weekNumber, weekday);
  const rec = Object.assign(R.blankDay(), extra || {});
  const built = R.planForDate(START, iso, rec, !!(extra && extra.differinEnabled));
  assert.equal(built.beforeStart, false);
  assert.equal(built.weekNumber, weekNumber);
  assert.equal(R.weekdayIndex(iso), weekday);
  return built.plan;
}

function byId(plan, id) {
  return R.findItem(plan, id);
}

function ready(plan, id) {
  const item = byId(plan, id);
  assert.ok(item, "missing " + id);
  assert.equal(item.status, "ready", id + " status " + item.status + " " + item.reason);
  return item;
}
function blocked(plan, id) {
  const item = byId(plan, id);
  assert.ok(item, "missing " + id);
  assert.equal(item.status, "blocked", id + " was " + item.status);
  return item;
}
function absent(plan, id) {
  assert.equal(byId(plan, id), null);
}

test("week math is based on the start date, not the calendar week", () => {
  assert.equal(R.daysBetween("2026-11-02", "2026-11-02"), 0);
  assert.equal(R.weekNumberOf(START, "2026-11-02"), 1);
  assert.equal(R.weekNumberOf(START, "2026-11-08"), 1);
  assert.equal(R.weekNumberOf(START, "2026-11-09"), 2);
  assert.equal(R.weekNumberOf(START, "2026-11-23"), 4);
  assert.equal(R.weekNumberOf(START, "2026-12-22"), 8);
  assert.equal(R.formatFull("2026-11-02"), "Monday, November 2, 2026");
  assert.equal(R.planForDate(START, "2026-11-01", R.blankDay(), false).beforeStart, true);
});

test("week 1 is basics only", () => {
  const plan = planOn(1, 1);
  ready(plan, "am-cleanser");
  ready(plan, "am-aestura");
  ready(plan, "am-sunscreen");
  ready(plan, "am-lip");
  ready(plan, "am-scar");
  ready(plan, "am-tattoo");
  blocked(plan, "am-serum");
  blocked(plan, "am-body");
  blocked(plan, "pm-bha");
  blocked(plan, "pm-serum");
  blocked(plan, "pm-sa");
  blocked(plan, "pm-amlactin");
  absent(plan, "pm-differin");
  assert.equal(plan.meter, null);
  const score = R.completion(plan);
  assert.ok(score.total >= 8);
  assert.equal(score.done, 0);
});

test("week 2 Monday adds morning actives and the first body-acid night", () => {
  const plan = planOn(2, 1);
  ready(plan, "am-serum");
  ready(plan, "am-body");
  blocked(plan, "pm-serum");
  blocked(plan, "pm-bha");
  ready(plan, "pm-sa");
  ready(plan, "pm-amlactin");
  assert.equal(plan.meter.total, 0);
  assert.match(plan.intro, /Monday, Wednesday, and Saturday/);
});

test("week 2 Tuesday holds body acids", () => {
  const plan = planOn(2, 2);
  ready(plan, "am-serum");
  blocked(plan, "pm-sa");
  blocked(plan, "pm-amlactin");
  blocked(plan, "pm-bha");
  blocked(plan, "pm-serum");
});

test("week 3 Monday is a BHA night and skips chin serum", () => {
  const plan = planOn(3, 1);
  ready(plan, "pm-bha");
  const serum = ready(plan, "pm-serum");
  assert.match(serum.line, /Rest of face and neck/);
  const chin = blocked(plan, "pm-serum-chin");
  assert.equal(chin.reason, "Not tonight: BHA night, serum skipped on chin");
  ready(plan, "pm-sa");
  ready(plan, "pm-amlactin");
  assert.ok(plan.warnings.some((w) => /skip Eucerin serum on the chin/i.test(w.text)));
});

test("week 3 Thursday is serum without BHA, and Friday has AmLactin but not SA", () => {
  const thursday = planOn(3, 4);
  blocked(thursday, "pm-bha");
  const serum = ready(thursday, "pm-serum");
  assert.match(serum.line, /including chin/);
  absent(thursday, "pm-serum-chin");
  ready(thursday, "pm-amlactin");
  blocked(thursday, "pm-sa");

  const friday = planOn(3, 5);
  blocked(friday, "pm-bha");
  ready(friday, "pm-amlactin");
  blocked(friday, "pm-sa");
});

test("week 4 follows the named night schedule", () => {
  const monday = planOn(4, 1);
  ready(monday, "pm-bha");
  ready(monday, "pm-sa");
  ready(monday, "pm-amlactin");
  blocked(monday, "pm-serum-chin");

  const wednesday = planOn(4, 3);
  ready(wednesday, "pm-bha");
  ready(wednesday, "pm-sa");

  const friday = planOn(4, 5);
  blocked(friday, "pm-bha");
  ready(friday, "pm-sa");
  ready(friday, "pm-amlactin");
  assert.match(ready(friday, "pm-serum").line, /including chin/);

  const sunday = planOn(4, 0);
  blocked(sunday, "pm-bha");
  blocked(sunday, "pm-sa");
  const aml = byId(sunday, "pm-amlactin");
  assert.equal(aml.status, "ready");
  assert.equal(aml.optional, true);
  assert.match(aml.tag, /legs feel fine/);
  const score = R.completion(sunday);
  assert.equal(score.optionalTotal, 2);
});

test("irritation pauses acids and serum and keeps gentle basics", () => {
  const plan = planOn(4, 1, { irritated: true });
  blocked(plan, "pm-bha");
  blocked(plan, "pm-sa");
  blocked(plan, "pm-amlactin");
  blocked(plan, "am-body");
  blocked(plan, "am-serum");
  blocked(plan, "pm-serum");
  ready(plan, "am-aestura");
  ready(plan, "am-sunscreen");
  ready(plan, "am-scar");
  ready(plan, "am-tattoo");
  ready(plan, "pm-lip");
  absent(plan, "pm-serum-chin");

  const logged = planOn(4, 1, { irritated: true, checks: ["pm-bha", "am-serum", "am-cleanser"] });
  assert.equal(byId(logged, "pm-bha").conflict, true);
  assert.equal(byId(logged, "am-cleanser").status, "done");
  const cleared = R.checksToClear(logged, "irritated");
  assert.ok(cleared.includes("pm-bha"));
  assert.ok(cleared.includes("am-serum"));
  assert.ok(!cleared.includes("am-cleanser"));
});

test("shaved legs blocks leg acids and keeps chest steps", () => {
  const plan = planOn(4, 1, { shavedLegs: true, checks: ["pm-amlactin", "am-body"] });
  assert.equal(byId(plan, "pm-amlactin").conflict, true);
  const sa = ready(plan, "pm-sa");
  assert.match(sa.line, /Chest only/);
  blocked(plan, "pm-sa-legs");
  const body = byId(plan, "am-body");
  assert.equal(body.status, "done");
  assert.match(body.line, /not on legs/);
  blocked(plan, "am-body-legs");
  ready(plan, "am-legs-plain");
  ready(plan, "pm-legs-plain");
  assert.ok(R.checksToClear(plan, "shavedLegs").includes("pm-amlactin"));
  assert.ok(!R.checksToClear(plan, "shavedLegs").includes("am-body"));
  const nightAcids = plan.night.filter((item) => item.id === "pm-amlactin" || item.id === "pm-sa");
  assert.ok(nightAcids.every((item) => item.status !== "blocked" || item.id === "pm-amlactin"));
});

test("morning body cream does not block the night acids", () => {
  const plan = planOn(4, 1, { checks: ["am-body"] });
  ready(plan, "pm-sa");
  ready(plan, "pm-amlactin");
  assert.ok(plan.warnings.some((w) => /same session/i.test(w.text) && /Tonight is a separate session/.test(w.text)));
  assert.equal(plan.meter.body, 1);
  assert.equal(plan.meter.total, 1);
});

test("shaved chin removes BHA and allows serum on the chin", () => {
  const plan = planOn(4, 1, { shavedChin: true });
  blocked(plan, "pm-bha");
  assert.match(ready(plan, "pm-serum").line, /including chin/);
  absent(plan, "pm-serum-chin");
});

test("Differin stays hidden until enabled, then only Tuesday and Thursday from week 8", () => {
  absent(planOn(8, 2), "pm-differin");
  const early = planOn(4, 2, { differinEnabled: true });
  assert.match(blocked(early, "pm-differin").reason, /week 8/);
  ready(early, "pm-serum");

  const night = planOn(8, 2, { differinEnabled: true });
  ready(night, "pm-differin");
  assert.match(blocked(night, "pm-serum").reason, /Differin night/);
  blocked(night, "pm-bha");
  ready(night, "am-serum");

  const monday = planOn(8, 1, { differinEnabled: true });
  ready(monday, "pm-bha");
  blocked(monday, "pm-differin");
  assert.notEqual(byId(monday, "pm-bha").status, "blocked");
  const bothReady = monday.night.filter((item) => {
    return (item.id === "pm-bha" || item.id === "pm-differin") && item.status === "ready";
  });
  assert.equal(bothReady.length, 1);
});

test("checking night serum blocks Differin the same night", () => {
  const plan = planOn(8, 2, { differinEnabled: true, checks: ["pm-serum"] });
  assert.equal(byId(plan, "pm-serum").conflict, true);
  blocked(plan, "pm-differin");
});

test("Radiant Tone count reaches the plan at 3 and the hard stop at 4", () => {
  const checks = ["am-serum", "pm-serum", "am-body"];
  const plan = planOn(4, 2, { checks: checks });
  assert.equal(plan.meter.total, 3);
  assert.equal(plan.meter.body, 1);
  assert.ok(plan.warnings.some((w) => w.text.indexOf("3 of 4") !== -1));

  const stopped = planOn(4, 2, { checks: checks, rtExtra: 1 });
  assert.equal(stopped.meter.total, 4);
  assert.ok(stopped.warnings.some((w) => /limit of 4/.test(w.text)));
});

test("a full day still counts night serum as one use, not two", () => {
  const plan = planOn(4, 1, { checks: ["am-serum", "pm-serum", "am-body"] });
  assert.equal(plan.meter.total, 3);
});

test("tomorrow card uses the next calendar day and today's checks", () => {
  const sunday = isoForWeekday(4, 0);
  const record = Object.assign(R.blankDay(), { checks: ["pm-bha"], shavedLegs: true });
  // Sunday of week 4 is not a BHA day, so use Monday for the BHA check story via a direct record.
  const monday = isoForWeekday(4, 1);
  const tomorrow = R.describeTomorrow(START, monday, {
    checks: ["pm-bha", "am-body", "am-serum"],
    shavedLegs: true,
    shavedChin: false,
    irritated: false,
    rtExtra: 0
  }, false);
  assert.equal(tomorrow.iso, R.addDays(monday, 1));
  assert.equal(tomorrow.built.weekdayName, "Tuesday");
  const names = R.allItems(tomorrow.built.plan).filter((item) => item.status === "ready").map((item) => item.name);
  assert.ok(names.includes("AmLactin"));
  assert.ok(!names.includes("Paula's Choice BHA"));
  assert.ok(tomorrow.because.some((line) => /Leg acids can restart/.test(line)));
  assert.ok(tomorrow.because.some((line) => /resets tomorrow/.test(line)));
  assert.ok(sunday);
});

test("review after BHA names the chin block, the wait, and the next step", () => {
  const plan = planOn(4, 1, { checks: ["pm-bha"] });
  const review = R.reviewAfterCheck("pm-bha", plan);
  assert.equal(review.name, "Paula's Choice BHA");
  assert.equal(review.wait.label, "5 to 10 min");
  assert.equal(review.nextName, "Eucerin Radiant Tone serum");
  assert.ok(review.hints.some((hint) => /off the chin/.test(hint)));
});

test("backup json round trip and csv stay readable", () => {
  const iso = isoForWeekday(4, 1);
  const state = {
    startDate: START,
    differinEnabled: false,
    days: {}
  };
  state.days[iso] = {
    checks: ["am-cleanser", "am-serum"],
    shavedLegs: false,
    shavedChin: true,
    irritated: false,
    rtExtra: 0,
    timers: {}
  };
  const raw = R.serialize(state);
  const parsed = R.parseBackup(raw);
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.state.days[iso].checks, ["am-cleanser", "am-serum"]);
  const csv = R.toCSV(state, iso);
  assert.match(csv, /Morning/);
  assert.match(csv, /Eucerin Radiant Tone serum/);
  assert.match(csv, /Done/);
  assert.match(csv, /Not allowed/);
  const bad = R.parseBackup({ version: 2 });
  assert.equal(bad.ok, false);
});

test("user-facing copy has no em dashes and no personal identifiers", () => {
  const blob = JSON.stringify({ products: R.PRODUCTS, guide: R.GUIDE, intros: R.INTROS });
  assert.equal(blob.includes("\u2014"), false);
  assert.equal(blob.includes("\u2013"), false);
  assert.equal(/anelta|igweh|bariatric|pcos/i.test(blob), false);

  const dynamic = [];
  for (const week of [1, 2, 3, 4, 8]) {
    for (let weekday = 0; weekday < 7; weekday += 1) {
      const toggles = [
        {},
        { shavedLegs: true },
        { shavedChin: true },
        { irritated: true },
        { differinEnabled: true },
        { differinEnabled: true, checks: ["pm-bha", "am-serum", "pm-serum", "am-body"], rtExtra: 2 }
      ];
      toggles.forEach((extra) => {
        const plan = planOn(week, weekday, extra);
        dynamic.push(plan.intro);
        plan.warnings.forEach((w) => dynamic.push(w.text));
        if (plan.meter) dynamic.push(plan.meter.note);
        R.allItems(plan).forEach((item) => {
          dynamic.push(item.name, item.line, item.reason, item.tag);
        });
      });
    }
  }
  const text = dynamic.join("\n");
  assert.equal(text.includes("\u2014"), false);
  assert.equal(text.includes("\u2013"), false);
  assert.equal(/anelta|igweh|bariatric|pcos/i.test(text), false);
});

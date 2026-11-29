const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const R = require("../routine.js");

const START = "2026-11-02"; // Monday, week 1 day 1

function on(week, weekday, extra) {
  const startDow = R.weekdayIndex(R.weekStart(START, week));
  const iso = R.addDays(R.weekStart(START, week), (weekday - startDow + 7) % 7);
  const rec = Object.assign(R.blankDay(), extra || {});
  const built = R.planForDate(START, iso, rec, !!(extra && extra.differinEnabled));
  assert.equal(built.weekNumber, week);
  assert.equal(built.weekday, weekday);
  return built.plan;
}
function item(plan, id) {
  const found = R.findItem(plan, id);
  assert.ok(found, "missing " + id);
  return found;
}
function ready(plan, id) {
  const found = item(plan, id);
  assert.equal(found.status, "ready", id + " " + found.status + " " + found.reason);
  return found;
}
function blocked(plan, id) {
  const found = item(plan, id);
  assert.equal(found.status, "blocked", id + " was " + found.status);
  return found;
}
function texts(plan) {
  return plan.warnings.map((warning) => warning.text).join("\n");
}

test("BHA nights skip serum on the chin only", () => {
  [1, 3, 6].forEach((weekday) => {
    const plan = on(4, weekday);
    ready(plan, "pm-bha");
    assert.match(ready(plan, "pm-serum").line, /Rest of face and neck/);
    assert.equal(blocked(plan, "pm-serum-chin").reason, "Not tonight: BHA night, serum skipped on chin");
    assert.match(texts(plan), /skip Eucerin serum on the chin/);
  });
  [0, 2, 4, 5].forEach((weekday) => {
    const plan = on(4, weekday);
    assert.match(ready(plan, "pm-serum").line, /including chin/);
    assert.equal(R.findItem(plan, "pm-serum-chin"), null);
  });
});

test("AmLactin and body cream stay in different sessions", () => {
  const plan = on(4, 1, { checks: ["am-body", "pm-amlactin"] });
  assert.equal(item(plan, "am-body").status, "done");
  assert.equal(item(plan, "pm-amlactin").status, "done");
  assert.match(texts(plan), /Different sessions/);
  assert.match(texts(plan), /Do not layer them at the same time/);
  const rule = R.GUIDE.mix.find((row) => row.combo.indexOf("AmLactin") !== -1);
  assert.match(rule.rule, /same session/);
  assert.match(rule.why, /lactic acid/);
});

test("SA wash and body cream stay in different sessions", () => {
  const plan = on(4, 1, { checks: ["am-body", "pm-sa"] });
  assert.equal(item(plan, "pm-sa").status, "done");
  assert.match(texts(plan), /Different sessions/);
  const rule = R.GUIDE.mix.find((row) => row.combo.indexOf("SA wash") !== -1);
  assert.match(rule.rule, /SA wash at night, body cream in the morning/);
});

test("nothing goes under the scar gel", () => {
  const plan = on(4, 2);
  assert.match(texts(plan), /No lotion under the scar gel/);
  assert.match(R.PRODUCTS.body.avoidText.join(" "), /under the scar gel|On top of scars/);
  assert.match(R.GUIDE.mix.find((row) => row.combo.indexOf("ScarAway") !== -1).rule, /Never put lotion under the gel/);
  ready(plan, "am-scar");
  ready(plan, "pm-scar");
});

test("Radiant Tone stops at 4 total and body cream stops at 2", () => {
  const planned = on(4, 2, { checks: ["am-serum", "pm-serum", "am-body"] });
  assert.equal(planned.meter.total, 3);
  assert.equal(planned.meter.body, 1);
  assert.match(texts(planned), /3 of 4/);

  const hard = on(4, 2, { checks: ["am-serum", "pm-serum", "am-body"], rtExtra: 1 });
  assert.equal(hard.meter.total, 4);
  assert.match(texts(hard), /limit of 4/);

  const body = on(4, 2, { checks: ["am-body"], bodyExtra: 1 });
  assert.equal(body.meter.body, 2);
  assert.match(texts(body), /limit of 2 uses/);
  const blockedBody = on(4, 2, { bodyExtra: 2 });
  assert.equal(blocked(blockedBody, "am-body").reason, "At the limit: Eucerin body cream is 2 uses a day.");
});

test("wait times match the guide", () => {
  const morning = on(4, 2);
  assert.deepEqual(
    { min: ready(morning, "am-serum").wait.minSec, max: ready(morning, "am-serum").wait.maxSec, until: ready(morning, "am-serum").wait.until },
    { min: 60, max: 120, until: "Aestura" }
  );
  assert.equal(ready(morning, "am-aestura").wait.minSec, 300);
  assert.equal(ready(morning, "am-aestura").wait.maxSec, 600);
  assert.match(ready(morning, "am-aestura").wait.until, /sunscreen/);
  assert.equal(ready(morning, "am-scar").wait.minSec, 240);
  assert.equal(ready(morning, "am-body").wait.minSec, 60);
  const bha = on(4, 1);
  assert.equal(ready(bha, "pm-bha").wait.minSec, 300);
  assert.equal(ready(bha, "pm-bha").wait.maxSec, 600);
  assert.equal(R.PRODUCTS.sawash.inStepTimer.minSec, 60);
  assert.equal(R.PRODUCTS.sawash.inStepTimer.maxSec, 120);
});

test("weeks 1 to 3 ramp exactly, then week 4 uses the named nights", () => {
  const week1 = on(1, 1);
  ["am-cleanser", "am-aestura", "am-sunscreen", "am-lip", "am-scar", "pm-aestura", "pm-lip", "pm-scar"].forEach((id) => ready(week1, id));
  ["am-serum", "am-body", "pm-bha", "pm-serum", "pm-sa", "pm-amlactin"].forEach((id) => blocked(week1, id));

  const week2mon = on(2, 1);
  ready(week2mon, "am-serum");
  ready(week2mon, "am-body");
  ready(week2mon, "pm-sa");
  ready(week2mon, "pm-amlactin");
  blocked(week2mon, "pm-serum");
  blocked(week2mon, "pm-bha");
  blocked(on(2, 2), "pm-sa");
  blocked(on(2, 2), "pm-amlactin");
  const week2Sa = [0, 1, 2, 3, 4, 5, 6].filter((day) => on(2, day).night.some((row) => row.id === "pm-sa" && row.status === "ready"));
  assert.deepEqual(week2Sa, [1, 3, 6]);

  const bha3 = [0, 1, 2, 3, 4, 5, 6].filter((day) => on(3, day).night.some((row) => row.id === "pm-bha" && row.status === "ready"));
  assert.deepEqual(bha3, [1, 6]);
  ready(on(3, 4), "pm-serum");
  ready(on(3, 2), "pm-amlactin");
  assert.equal(item(on(3, 0), "pm-amlactin").optional, true);

  assert.equal(item(on(4, 1), "pm-bha").status, "ready");
  assert.equal(item(on(4, 1), "pm-sa").status, "ready");
  assert.equal(item(on(4, 1), "pm-amlactin").status, "ready");
  assert.equal(item(on(4, 3), "pm-bha").status, "ready");
  assert.equal(item(on(4, 6), "pm-bha").status, "ready");
  blocked(on(4, 2), "pm-bha");
  blocked(on(4, 2), "pm-sa");
  ready(on(4, 2), "pm-amlactin");
  assert.match(ready(on(4, 2), "pm-serum").line, /including chin/);
  blocked(on(4, 4), "pm-sa");
  ready(on(4, 4), "pm-amlactin");
  blocked(on(4, 5), "pm-bha");
  ready(on(4, 5), "pm-sa");
  ready(on(4, 5), "pm-amlactin");
  blocked(on(4, 0), "pm-bha");
  blocked(on(4, 0), "pm-sa");
  assert.equal(item(on(4, 0), "pm-amlactin").optional, true);

  for (let day = 0; day < 7; day += 1) {
    const plan = on(4, day);
    ["pm-scar", "pm-aestura", "pm-lip", "am-scar", "am-aestura", "am-sunscreen", "am-tattoo"].forEach((id) => {
      assert.notEqual(item(plan, id).status, "blocked", id + " on weekday " + day);
    });
  }
});

test("tattoo arm gets plain lotion and sunscreen, never acids", () => {
  const blob = [
    R.PRODUCTS.tattoo.avoidText.join(" "),
    R.PRODUCTS.body.avoidText.join(" "),
    R.PRODUCTS.bha.avoidText.join(" "),
    R.PRODUCTS.sawash.avoidText.join(" "),
    R.PRODUCTS.amlactin.avoidText.join(" ")
  ].join("\n");
  assert.match(blob, /tattoo/i);
  assert.match(R.PRODUCTS.tattoo.avoidText.join(" "), /AmLactin/);
  assert.match(R.PRODUCTS.tattoo.avoidText.join(" "), /SA wash/);
  assert.match(R.PRODUCTS.tattoo.avoidText.join(" "), /body cream/i);
  assert.match(R.PRODUCTS.tattoo.avoidText.join(" "), /BHA/);
  assert.match(ready(on(4, 1), "am-tattoo").line, /Sunscreen if exposed/);
  assert.match(R.GUIDE.tattoo.off.join(" "), /AmLactin/);
});

test("a leg shave skips SA wash, AmLactin, and body cream on the legs", () => {
  const plan = on(4, 1, { shavedLegs: true });
  assert.match(ready(plan, "pm-sa").line, /Chest only/);
  assert.match(blocked(plan, "pm-sa-legs").reason, /legs were shaved/);
  assert.match(blocked(plan, "pm-amlactin").reason, /legs were shaved/);
  assert.match(blocked(plan, "am-body-legs").reason, /Skip body cream on legs/);
  assert.match(item(plan, "am-body").line, /not on legs/);
  ready(plan, "pm-legs-plain");
});

test("irritation pauses BHA, SA wash, AmLactin, and body cream", () => {
  const plan = on(4, 1, { irritated: true });
  ["pm-bha", "pm-sa", "pm-amlactin", "am-body"].forEach((id) => blocked(plan, id));
  ["am-cleanser", "am-aestura", "am-sunscreen", "am-scar", "pm-scar", "pm-lip"].forEach((id) => ready(plan, id));
  blocked(plan, "am-serum");
  blocked(plan, "pm-serum");
  assert.match(texts(plan), /Acids are paused: BHA, SA wash, AmLactin, and Eucerin body cream/);
});

test("optional Differin starts in week 8, replaces night serum, and never shares a BHA night", () => {
  assert.equal(R.findItem(on(8, 2), "pm-differin"), null);
  assert.match(blocked(on(4, 2, { differinEnabled: true }), "pm-differin").reason, /week 8/);
  const tuesday = on(8, 2, { differinEnabled: true });
  ready(tuesday, "pm-differin");
  ready(tuesday, "am-serum");
  assert.match(blocked(tuesday, "pm-serum").reason, /Differin night/);
  blocked(tuesday, "pm-bha");
  const monday = on(8, 1, { differinEnabled: true });
  ready(monday, "pm-bha");
  blocked(monday, "pm-differin");
  for (let day = 0; day < 7; day += 1) {
    const plan = on(8, day, { differinEnabled: true });
    const bhaOn = item(plan, "pm-bha").status === "ready";
    const differin = R.findItem(plan, "pm-differin");
    const differinOn = differin && differin.status === "ready";
    assert.equal(bhaOn && differinOn, false);
  }
  assert.match(R.PRODUCTS.differin.cautions.join(" "), /pregnant/i);
});

test("patch test, sun, and when to stop are in the guide", () => {
  assert.match(R.GUIDE.ground.join(" "), /Patch test/);
  assert.match(R.PRODUCTS.sunscreen.steps.join(" "), /2 hours/);
  assert.match(R.PRODUCTS.amlactin.cautions.join(" "), /sunscreen/i);
  assert.match(R.GUIDE.doctor.lead, /BHA, SA wash, AmLactin, and Eucerin body cream/);
  assert.ok(R.GUIDE.doctor.see.length >= 5);
  assert.match(R.PRODUCTS.bha.cautions.join(" "), /aspirin/i);
});

test("chin shaving blocks BHA for that night", () => {
  const plan = on(4, 1, { shavedChin: true });
  assert.match(blocked(plan, "pm-bha").reason, /shaved/);
  assert.match(ready(plan, "pm-serum").line, /including chin/);
});

test("each product has a short tutorial video and poster", () => {
  Object.keys(R.PRODUCTS).forEach((id) => {
    const video = path.join(__dirname, "..", "assets", "videos", id + ".mp4");
    const poster = path.join(__dirname, "..", "assets", "videos", id + ".jpg");
    assert.equal(fs.existsSync(video), true, video);
    assert.equal(fs.existsSync(poster), true, poster);
    assert.ok(fs.statSync(video).size < 3000000, id + " video is too large");
    assert.ok(fs.statSync(video).size > 1000, id + " video is empty");
  });
});

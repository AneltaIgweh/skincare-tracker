(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.RoutineData = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  var WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  var CHECK_IDS = [
    "am-cleanser", "am-serum", "am-aestura", "am-sunscreen", "am-lip", "am-scar", "am-body", "am-legs-plain", "am-tattoo",
    "pm-cleanser", "pm-bha", "pm-serum", "pm-differin", "pm-aestura", "pm-lip", "pm-sa", "pm-scar", "pm-amlactin",
    "pm-legs-plain", "pm-tattoo", "pm-chest-plain"
  ];
  var CHECK_SET = {};
  CHECK_IDS.forEach(function (id) { CHECK_SET[id] = true; });

  var INTROS = {
    1: "Week 1 is the basics only: cleanser, moisturizer, sunscreen, lips, and scar gel. Let skin settle before actives.",
    2: "Week 2 adds the morning serum and body cream. SA wash and AmLactin land on Monday, Wednesday, and Saturday. The guide says 2 to 3 nights and does not name them, so those three spaced nights are the plan.",
    3: "Week 3 adds the night serum, AmLactin on most nights, and BHA on Monday and Saturday. Wednesday BHA starts in week 4.",
    4: "Full routine. Mornings stay the same every day. BHA on Monday, Wednesday, and Saturday. SA wash on Monday, Wednesday, Friday, and Saturday. AmLactin every night, and on Sunday only if legs feel fine."
  };

  var PRODUCTS = {
    cleanser: {
      name: "La Roche-Posay cleanser",
      finish: "Rinse off",
      amountKey: "coin",
      amountLabel: "1 pump, about a small coin",
      motion: "massage",
      motionLabel: "Massage with fingertips for 30 to 60 seconds. Do not scrub.",
      diagram: "face",
      hot: ["forehead", "cheeks", "nose", "chin", "jaw"],
      avoid: ["eyes"],
      use: ["Whole face", "Around the mouth and chin, softly", "Neck if you want"],
      avoidText: ["Eyes", "Hot water", "Face brushes, scrubs, and rough washcloths"],
      steps: [
        "Wet your face with lukewarm water, not hot.",
        "Put 1 pump in your palm and rub your hands together.",
        "Massage gently with your fingertips for 30 to 60 seconds, including softly around the mouth and chin.",
        "Rinse well with lukewarm water.",
        "Pat dry with a clean, soft towel. Do not rub."
      ],
      cautions: [
        "If the mouth and chin feel very dry in the morning, a lukewarm water rinse is enough then. Use the cleanser at night.",
        "On BHA nights, let skin dry completely before the BHA."
      ]
    },
    serum: {
      name: "Eucerin Radiant Tone serum",
      finish: "Leave on",
      amountKey: "pump",
      amountLabel: "1 pump for face and neck",
      motion: "smooth",
      motionLabel: "Dot it on, then smooth it out. Do not rub hard.",
      diagram: "face",
      hot: ["forehead", "cheeks", "nose", "chin", "neck"],
      avoid: ["eyes", "lips"],
      use: ["Face and neck, including darker patches on the neck", "Chin on nights that are not BHA nights"],
      avoidText: ["Eyes, eyelids, and lips", "Chin on BHA nights", "Active breakouts or sore spots", "Irritated skin"],
      steps: [
        "Cleanse and pat dry.",
        "Press 1 pump into your fingertips and mix the two parts together.",
        "Dot onto forehead, cheeks, nose, chin, and neck. Skip the chin on BHA nights.",
        "Smooth gently over the skin.",
        "Wait 1 to 2 minutes, then apply Aestura."
      ],
      cautions: [
        "This counts toward the Radiant Tone limit of 4 uses a day. The plan is serum twice plus body cream once, which is 3.",
        "A little tingling can happen. Stinging or burning means stop.",
        "It only works with daily sunscreen. Without sunscreen, dark spots come back.",
        "On Differin nights, skip the night serum and keep the morning serum.",
        "Patch test on the side of the neck or inner arm for 2 to 3 days before wider use."
      ]
    },
    aestura: {
      name: "Aestura cream",
      finish: "Leave on",
      amountKey: "almond",
      amountLabel: "An almond-sized amount, plus a dab for dry patches",
      motion: "pat",
      motionLabel: "Dot, smooth, then press it in. Pat, do not rub.",
      diagram: "face",
      hot: ["forehead", "cheeks", "chin", "jaw", "neck"],
      avoid: ["eyes", "lips"],
      use: ["Whole face and neck", "A little extra around the mouth and chin"],
      avoidText: ["Eyes and lips", "Do not rub hard"],
      steps: [
        "Warm the cream between your fingertips.",
        "Dot it on forehead, cheeks, chin, and neck.",
        "Smooth and gently press it in.",
        "Add a thin second layer around the mouth and chin if they are flaky.",
        "In the morning, wait 5 to 10 minutes before sunscreen."
      ],
      cautions: [
        "Wait 1 to 2 minutes after serum, or 5 to 10 minutes after BHA, before this cream.",
        "If it pills under sunscreen, use slightly less and wait the full 10 minutes."
      ]
    },
    sunscreen: {
      name: "Beauty of Joseon Relief Sun: Rice + Niacinamide SPF50+",
      formerly: "Formerly called Rice + Probiotics. Same formula, so either tube is fine.",
      finish: "Leave on",
      amountKey: "fingers",
      amountLabel: "Two finger-lengths for face and neck",
      motion: "pat",
      motionLabel: "Dot it over the skin, then pat. Do not rub it on.",
      diagram: "face",
      hot: ["forehead", "cheeks", "nose", "chin", "jaw", "neck", "ears"],
      avoid: ["eyes", "lips"],
      use: ["Face, neck, and ears", "Sides of the neck and the hairline", "Chest if it shows, and the tattoo arm when it is in the sun"],
      avoidText: ["Eyes and the lash line", "Do not use the lip mask instead. It has no SPF."],
      steps: [
        "Wait 5 to 10 minutes after Aestura.",
        "Squeeze out two finger-lengths.",
        "Dot it over the face and neck.",
        "Pat it on so the layers underneath do not roll up.",
        "Include the sides of the neck, ears, and hairline.",
        "Reapply every 2 hours outdoors, after sweating or wiping, and after long stretches by a sunny window."
      ],
      cautions: [
        "This is the step that keeps dark spots from getting darker. Use it even if you stay home.",
        "Sunscreen can go on top of dry scar gel if a scar is exposed."
      ]
    },
    lipday: {
      name: "INGU SPF lip balm",
      finish: "Leave on",
      amountKey: "thin",
      amountLabel: "A thin, even coat",
      motion: "glide",
      motionLabel: "Glide a thin coat from edge to edge.",
      diagram: "lips",
      hot: ["lips"],
      avoid: [],
      use: ["Lips only, both lips, edge to edge"],
      avoidText: ["Do not swap in the night mask during the day. It has no SPF.", "No lip scrubs"],
      steps: [
        "Apply after face sunscreen.",
        "Glide a thin coat over both lips, edge to edge.",
        "Reapply after meals and every 2 hours outside."
      ],
      cautions: ["Flaky lips heal faster when you leave them alone and keep them moist."]
    },
    lipnight: {
      name: "Laneige lip mask",
      finish: "Leave on",
      amountKey: "layer",
      amountLabel: "A generous, even layer",
      motion: "glide",
      motionLabel: "Spread a generous layer and leave it overnight.",
      diagram: "lips",
      hot: ["lips"],
      avoid: [],
      use: ["Lips only, as the last face step at night"],
      avoidText: ["Fingers in the jar. Use the spatula.", "Do not use this as daytime lip balm."],
      steps: [
        "Scoop a small amount with the spatula, not your fingers.",
        "Spread a generous layer over your lips.",
        "Leave it on while you sleep.",
        "Wipe the spatula clean. In the morning, the cleanser takes off what is left."
      ],
      cautions: ["Keep the spatula clean so the jar stays fresh."]
    },
    bha: {
      name: "Paula's Choice BHA",
      finish: "Leave on",
      amountKey: "round",
      amountLabel: "A damp cotton round, 1 to 2 shakes, not dripping",
      motion: "swipe",
      motionLabel: "One gentle swipe across the chin and jawline. Do not scrub.",
      diagram: "face",
      hot: ["chin", "jaw"],
      avoid: ["eyes", "lips"],
      use: ["Chin and jawline only, on the hair-bearing skin"],
      avoidText: [
        "The rest of the face, the lips, and a finger-width around the mouth",
        "Body, tattoo arm, and surgery scars",
        "Freshly shaved, waxed, plucked, cut, or irritated skin",
        "The same night as Differin",
        "Eucerin serum on the chin the same night"
      ],
      steps: [
        "Cleanse and pat dry. Wait until the skin is completely dry.",
        "Shake 1 to 2 drops onto a smooth cotton round. It should be damp, not dripping.",
        "Swipe once over the chin and jawline. Do not scrub.",
        "Stay about a finger-width away from the lips and skip raw or flaky patches.",
        "Put Eucerin serum on the rest of the face and neck, not the chin.",
        "Wait 5 to 10 minutes from the BHA, then apply Aestura everywhere, including the chin."
      ],
      cautions: [
        "Not on skin you shaved, waxed, or plucked that day. Wait at least 24 hours.",
        "Mild tingling for a moment can be normal. Burning or stinging that lasts means stop.",
        "If you have an aspirin (salicylate) allergy, ask a doctor before using it.",
        "Keep it off the tattoo and the scars."
      ]
    },
    sawash: {
      name: "CeraVe SA wash",
      finish: "Rinse off",
      amountKey: "pump",
      amountLabel: "1 to 2 pumps per leg, 1 pump for the chest",
      motion: "lather",
      motionLabel: "Lather over the area, leave it 1 to 2 minutes, then rinse.",
      diagram: "body",
      hot: ["thighs", "shins", "chest"],
      avoid: ["tattoo", "scars", "breasts"],
      use: ["Thighs, shins, and chest only"],
      avoidText: [
        "Face",
        "Tattoo arm, surgery scars, breasts, and intimate areas",
        "Freshly shaved or broken skin",
        "The same session as Eucerin body cream"
      ],
      steps: [
        "In the shower, wash the rest of the body with a gentle body wash.",
        "Pump the SA cleanser onto wet hands and lather it over thighs, shins, and chest.",
        "Leave it on for 1 to 2 minutes.",
        "Rinse thoroughly with lukewarm water.",
        "Pat dry gently. AmLactin can go on the thighs and shins afterward. That pairing is part of the plan."
      ],
      cautions: [
        "Body only. The face has its own cleanser.",
        "Skip it if the legs or chest are sore, red, or stinging.",
        "Wash at night. Body cream stays in the morning."
      ],
      inStepTimer: { minSec: 60, maxSec: 120, label: "1 to 2 min", until: "rinsing" }
    },
    amlactin: {
      name: "AmLactin",
      finish: "Leave on",
      amountKey: "tsp",
      amountLabel: "A thin layer, about 1 teaspoon per leg",
      motion: "smooth",
      motionLabel: "Smooth a thin layer until it absorbs. More is not better.",
      diagram: "body",
      hot: ["thighs", "shins"],
      avoid: ["tattoo", "scars", "breasts", "chest"],
      use: ["Thighs and shins only"],
      avoidText: [
        "Face, tattoo arm, surgery scars, breasts, and intimate areas",
        "Freshly shaved, broken, or cracked skin",
        "The same session as Eucerin body cream"
      ],
      steps: [
        "Shake the bottle well.",
        "After the shower, pat the legs dry.",
        "Smooth a thin layer over thighs and shins until it absorbs.",
        "Wash your hands afterward so acid does not end up on the tattoo arm."
      ],
      cautions: [
        "Skip it on nights you shaved your legs.",
        "It is an AHA. Use sunscreen on treated skin if it will see the sun, during use and for a week after you stop.",
        "If stinging does not settle after the first few uses, stop and use plain moisturizer instead.",
        "SA wash before it on the same night is fine."
      ]
    },
    body: {
      name: "Eucerin body cream",
      finish: "Leave on",
      amountKey: "cherry",
      amountLabel: "A thin layer, about a cherry-sized amount per area",
      motion: "smooth",
      motionLabel: "Smooth a thin layer over dark spots. Go around scars.",
      diagram: "body",
      hot: ["chest", "abdomen", "thighs", "shins"],
      avoid: ["scars", "tattoo", "breasts"],
      use: ["Dark spots on the chest", "Abdomen, around the surgery scars, not on them", "Legs"],
      avoidText: [
        "On top of scars, and under the scar gel",
        "Tattoo arm",
        "Nipples, intimate areas, broken, irritated, or freshly shaved skin",
        "The same session as AmLactin or SA wash"
      ],
      steps: [
        "After the morning shower, put ScarAway on the scars first and let it dry 4 to 5 minutes.",
        "Smooth a thin layer over dark spots on the chest, abdomen, and legs.",
        "Go around the scars, not on them.",
        "Let it absorb 1 to 2 minutes before getting dressed.",
        "Use sunscreen on any treated skin that will be in the sun."
      ],
      cautions: [
        "Morning only, once a day in this plan.",
        "It counts as 1 Radiant Tone use, even across several areas. Body products stop at 2 uses a day. The hard total for all Radiant Tone products is 4.",
        "It contains fragrance and alcohol. Patch test first.",
        "Thiamidol does not change tattoo ink, but the lactic acid can dull a tattoo. Keep it off the tattoo arm."
      ]
    },
    scar: {
      name: "ScarAway scar gel",
      finish: "Leave on",
      amountKey: "bead",
      amountLabel: "A very thin coat, a tiny bead for each small scar",
      motion: "coat",
      motionLabel: "A thin coat on the scar only. Let it dry. Do not rub.",
      diagram: "body",
      hot: ["scars"],
      avoid: ["tattoo", "thighs", "shins", "chest"],
      use: ["Directly on the surgery scars only"],
      avoidText: ["Open wounds or broken skin", "Any lotion under the gel", "Acids on the scars", "Stretch marks as a treatment. Silicone is for scars."],
      steps: [
        "Wash the scars and dry them completely. Skip soaps with added oils on the scars.",
        "Apply a very thin coat on each scar.",
        "Let it dry 4 to 5 minutes, until it is no longer tacky. It can stain clothes if it is still wet.",
        "Then apply body products around the scars, not on them."
      ],
      cautions: [
        "Twice a day. The brand suggests 60 to 90 days.",
        "Once it is dry, sunscreen or clothing can go over it.",
        "If a scar becomes raised, itchy, painful, or keeps growing, see a doctor."
      ]
    },
    tattoo: {
      name: "Tattoo arm moisturizer",
      finish: "Leave on",
      amountKey: "thin",
      amountLabel: "A thin layer of a gentle moisturizer",
      motion: "smooth",
      motionLabel: "Smooth a plain moisturizer over the tattoo arm.",
      diagram: "body",
      hot: ["tattoo"],
      avoid: ["scars"],
      use: ["The tattoo arm", "Sunscreen on that arm whenever it will see the sun"],
      avoidText: ["AmLactin", "SA wash", "Eucerin body cream", "BHA", "Any acid or scrub"],
      steps: [
        "Use a plain, gentle, fragrance-free moisturizer. A little Aestura is fine too.",
        "In the morning, add sunscreen if the arm will be uncovered.",
        "Reapply sunscreen every 2 hours outdoors.",
        "Wash your hands after applying acids nearby so they do not transfer to the arm."
      ],
      cautions: [
        "If the tattoo were new or still healing, follow the artist aftercare until it is fully healed.",
        "Sunscreen is what keeps the tattoo from fading."
      ]
    },
    plain: {
      name: "Plain moisturizer",
      finish: "Leave on",
      amountKey: "thin",
      amountLabel: "A thin layer",
      motion: "smooth",
      motionLabel: "Smooth a plain layer over skin that is skipping acids.",
      diagram: "body",
      hot: ["thighs", "shins"],
      avoid: ["tattoo", "scars"],
      use: ["Legs after shaving", "Chest and breasts if they feel dry"],
      avoidText: ["Do not put it under the scar gel", "Keep acids off the tattoo arm"],
      steps: [
        "Pat the skin dry.",
        "Smooth a thin layer of a gentle, fragrance-free lotion.",
        "On shaving days, this replaces SA wash, AmLactin, and body cream on the legs."
      ],
      cautions: ["A little Aestura can stand in if you do not have a body lotion handy."]
    },
    differin: {
      name: "Differin gel",
      finish: "Leave on",
      amountKey: "pea",
      amountLabel: "A pea-sized amount for the whole face",
      motion: "smooth",
      motionLabel: "Dot on dry skin and smooth a thin layer. Keep it off the mouth and eyes.",
      diagram: "face",
      hot: ["forehead", "cheeks", "nose", "chin"],
      avoid: ["eyes", "lips"],
      use: ["Whole face, on dry skin, Tuesday and Thursday only once it is in the plan"],
      avoidText: [
        "Eyes, nostrils, lips, and the corners of the mouth",
        "The same night as BHA",
        "The same night as the Eucerin night serum",
        "Tattoo arm and scars"
      ],
      steps: [
        "Cleanse and dry the skin fully.",
        "Use a pea-sized amount for the whole face.",
        "Keep it away from eyes, nostrils, lips, and the corners of the mouth.",
        "Skip the night serum. Keep the morning serum.",
        "Then apply Aestura.",
        "Sunscreen the next morning is required."
      ],
      cautions: [
        "Only after 4 weeks of the full routine, and only if skin is calm. That is week 8 in this tracker.",
        "2 nights a week. Tuesday and Thursday. Never a BHA night.",
        "Expect some dryness at first. If it stings or flakes a lot, drop to once a week.",
        "Do not use it if you are pregnant or trying to conceive unless a doctor says it is okay."
      ]
    }
  };

  function detail(area, amount, finish, waitText) {
    return area + " · " + amount + " · " + finish + " · " + waitText;
  }
  function hidden() { return { mode: "hidden" }; }
  function off(reason) { return { mode: "off", reason: reason }; }
  function on(line, extra) { return Object.assign({ mode: "on", line: line, reason: "" }, extra || {}); }
  function optional(line, extra) { return Object.assign({ mode: "optional", line: line, reason: "" }, extra || {}); }

  function bhaScheduled(phase, weekday) {
    if (phase < 3) return false;
    if (phase === 3) return weekday === 1 || weekday === 6;
    return weekday === 1 || weekday === 3 || weekday === 6;
  }
  function saScheduled(phase, weekday) {
    if (phase < 2) return false;
    if (phase < 4) return weekday === 1 || weekday === 3 || weekday === 6;
    return weekday === 1 || weekday === 3 || weekday === 5 || weekday === 6;
  }
  function differinActive(ctx) {
    if (!ctx.differinEnabled || ctx.irritated) return false;
    if (ctx.weekNumber < 8) return false;
    return ctx.weekday === 2 || ctx.weekday === 4;
  }
  function bhaAppliedTonight(ctx) {
    if (ctx.irritated || ctx.shavedChin) return false;
    if (!bhaScheduled(ctx.phase, ctx.weekday)) return false;
    if (differinActive(ctx)) return false;
    return true;
  }

  var STEPS = [
    {
      id: "am-cleanser", productId: "cleanser", session: "am", order: 10, clearOn: [],
      resolve: function () {
        return on(detail("Face", "1 pump", "Rinse off", "No wait"));
      }
    },
    {
      id: "am-serum", productId: "serum", session: "am", order: 20, clearOn: ["irritated"],
      resolve: function (ctx) {
        if (ctx.irritated) return off("Paused: hold the serum while skin is irritated.");
        if (ctx.phase < 2) return off("Not yet: serum starts in the morning in week 2.");
        return on(detail("Face and neck", "1 pump", "Leave on", "Wait 1 to 2 min"), {
          wait: { minSec: 60, maxSec: 120, label: "1 to 2 min", until: "Aestura" }
        });
      }
    },
    {
      id: "am-aestura", productId: "aestura", session: "am", order: 30, clearOn: [],
      resolve: function (ctx) {
        var waitLabel = ctx.phase >= 2 ? "Wait 5 to 10 min" : "Wait 5 to 10 min";
        return on(detail("Face and neck", "almond-sized amount", "Leave on", waitLabel), {
          wait: { minSec: 300, maxSec: 600, label: "5 to 10 min", until: "sunscreen" }
        });
      }
    },
    {
      id: "am-sunscreen", productId: "sunscreen", session: "am", order: 40, clearOn: [],
      resolve: function () {
        return on(detail("Face, neck, and ears", "two finger-lengths", "Leave on", "No wait"));
      }
    },
    {
      id: "am-lip", productId: "lipday", session: "am", order: 50, clearOn: [],
      resolve: function () {
        return on(detail("Lips", "thin coat", "Leave on", "Reapply later"));
      }
    },
    {
      id: "am-scar", productId: "scar", session: "am", order: 60, clearOn: [],
      resolve: function () {
        return on(detail("Surgery scars", "very thin coat", "Leave on", "Dry 4 to 5 min"), {
          wait: { minSec: 240, maxSec: 300, label: "4 to 5 min", until: "it is fully dry" }
        });
      }
    },
    {
      id: "am-body", productId: "body", session: "am", order: 70, clearOn: ["irritated"],
      resolve: function (ctx) {
        if (ctx.irritated) return off("Paused: skin is irritated or stinging. Gentle basics only.");
        if (ctx.phase < 2) return off("Not yet: body cream starts in the morning in week 2.");
        var area = ctx.shavedLegs
          ? "Chest and abdomen, around scars, not on legs"
          : "Chest, abdomen around scars, and legs";
        return on(detail(area, "cherry-sized amount per area", "Leave on", "Wait 1 to 2 min"), {
          wait: { minSec: 60, maxSec: 120, label: "1 to 2 min", until: "getting dressed" },
          diagram: ctx.shavedLegs
            ? { hot: ["chest", "abdomen"], avoid: ["scars", "tattoo", "thighs", "shins", "breasts"] }
            : null
        });
      }
    },
    {
      id: "am-legs-plain", productId: "plain", session: "am", order: 72, clearOn: [],
      resolve: function (ctx) {
        if (!ctx.shavedLegs) return hidden();
        return on(detail("Legs", "thin layer", "Leave on", "No wait"), {
          name: "Plain moisturizer on legs"
        });
      }
    },
    {
      id: "am-tattoo", productId: "tattoo", session: "am", order: 80, clearOn: [],
      resolve: function () {
        return on(detail("Tattoo arm", "thin layer", "Leave on", "Sunscreen if exposed"));
      }
    },
    {
      id: "pm-cleanser", productId: "cleanser", session: "pm", order: 10, clearOn: [],
      resolve: function (ctx) {
        if (bhaAppliedTonight(ctx)) {
          return on(detail("Face", "1 pump", "Rinse off", "Then wait until fully dry"), {
            wait: { minSec: 120, maxSec: 180, label: "2 to 3 min", until: "BHA, once skin is fully dry" }
          });
        }
        return on(detail("Face", "1 pump", "Rinse off", "No wait"));
      }
    },
    {
      id: "pm-bha", productId: "bha", session: "pm", order: 20, clearOn: ["irritated", "shavedChin"],
      resolve: function (ctx) {
        if (ctx.irritated) return off("Paused: skin is irritated or stinging. Gentle basics only.");
        if (ctx.shavedChin) return off("Not tonight: chin or jawline was shaved. Wait at least 24 hours.");
        if (ctx.phase < 3) return off("Not yet: BHA starts in week 3, two nights a week.");
        if (!bhaScheduled(ctx.phase, ctx.weekday)) {
          if (ctx.phase === 3) return off("Not tonight: week 3 BHA is Monday and Saturday.");
          return off("Not tonight: BHA is Monday, Wednesday, and Saturday.");
        }
        if (differinActive(ctx) || ctx.checks.has("pm-differin")) {
          return off("Not tonight: BHA and Differin are never the same night.");
        }
        return on(detail("Chin and jawline", "damp cotton round", "Leave on", "Wait 5 to 10 min"), {
          wait: { minSec: 300, maxSec: 600, label: "5 to 10 min", until: "Aestura" }
        });
      }
    },
    {
      id: "pm-serum", productId: "serum", session: "pm", order: 30, clearOn: ["irritated"],
      resolve: function (ctx) {
        if (ctx.phase < 3) return off("Not yet: night serum starts in week 3.");
        if (ctx.irritated) return off("Paused: hold the serum while skin is irritated.");
        if (differinActive(ctx) || ctx.checks.has("pm-differin")) {
          return off("Not tonight: Differin night, use Differin instead of the night serum.");
        }
        if (bhaAppliedTonight(ctx)) {
          return on(detail("Rest of face and neck", "1 pump", "Leave on", "Wait 5 to 10 min from BHA"), {
            diagram: { hot: ["forehead", "cheeks", "nose", "neck"], avoid: ["eyes", "lips", "chin"] }
          });
        }
        return on(detail("Face and neck, including chin", "1 pump", "Leave on", "Wait 1 to 2 min"), {
          wait: { minSec: 60, maxSec: 120, label: "1 to 2 min", until: "Aestura" }
        });
      }
    },
    {
      id: "pm-differin", productId: "differin", session: "pm", order: 35, clearOn: ["irritated"],
      resolve: function (ctx) {
        if (!ctx.differinEnabled) return hidden();
        if (ctx.irritated) return off("Paused: skin is irritated or stinging. Gentle basics only.");
        if (ctx.weekNumber < 8) return off("Not yet: Differin waits until week 8, after 4 weeks of the full routine.");
        if (ctx.weekday !== 2 && ctx.weekday !== 4) return off("Not tonight: Differin is Tuesday and Thursday.");
        if (bhaScheduled(ctx.phase, ctx.weekday) || ctx.checks.has("pm-bha")) {
          return off("Not tonight: BHA and Differin are never the same night.");
        }
        if (ctx.checks.has("pm-serum")) return off("Not tonight: night serum is already on. Do not stack Differin.");
        return on(detail("Whole face", "pea-sized amount", "Leave on", "No wait"));
      }
    },
    {
      id: "pm-aestura", productId: "aestura", session: "pm", order: 40, clearOn: [],
      resolve: function () {
        return on(detail("Face and neck, including chin", "almond-sized amount", "Leave on", "No wait"));
      }
    },
    {
      id: "pm-lip", productId: "lipnight", session: "pm", order: 50, clearOn: [],
      resolve: function () {
        return on(detail("Lips", "generous layer", "Leave on", "Overnight"));
      }
    },
    {
      id: "pm-sa", productId: "sawash", session: "pm", order: 60, clearOn: ["irritated"],
      resolve: function (ctx) {
        if (ctx.irritated) return off("Paused: skin is irritated or stinging. Gentle basics only.");
        if (ctx.phase < 2) return off("Not yet: SA wash starts in week 2, on 2 to 3 nights.");
        if (!saScheduled(ctx.phase, ctx.weekday)) {
          if (ctx.phase < 4) return off("Not tonight: these weeks use SA wash on Monday, Wednesday, and Saturday.");
          return off("Not tonight: SA wash is Monday, Wednesday, Friday, and Saturday.");
        }
        if (ctx.shavedLegs) {
          return on(detail("Chest only", "1 pump", "Rinse off", "Leave on 1 to 2 min, then rinse"), {
            diagram: { hot: ["chest"], avoid: ["tattoo", "scars", "breasts", "thighs", "shins"] }
          });
        }
        return on(detail("Thighs, shins, and chest", "1 to 2 pumps per leg", "Rinse off", "Leave on 1 to 2 min, then rinse"));
      }
    },
    {
      id: "pm-scar", productId: "scar", session: "pm", order: 80, clearOn: [],
      resolve: function () {
        return on(detail("Surgery scars", "very thin coat", "Leave on", "Dry 4 to 5 min"), {
          wait: { minSec: 240, maxSec: 300, label: "4 to 5 min", until: "it is fully dry" }
        });
      }
    },
    {
      id: "pm-amlactin", productId: "amlactin", session: "pm", order: 90, clearOn: ["irritated", "shavedLegs"],
      resolve: function (ctx) {
        if (ctx.irritated) return off("Paused: skin is irritated or stinging. Gentle basics only.");
        if (ctx.phase < 2) return off("Not yet: AmLactin starts in week 2, on 2 to 3 nights.");
        var nightOn = ctx.phase === 2
          ? (ctx.weekday === 1 || ctx.weekday === 3 || ctx.weekday === 6)
          : ctx.weekday !== 0;
        if (ctx.phase >= 3 && ctx.weekday === 0) {
          if (ctx.shavedLegs) return off("Not today: legs were shaved. Use plain moisturizer instead.");
          return optional(detail("Thighs and shins", "1 teaspoon per leg", "Leave on", "No wait"), {
            tag: "Only if legs feel fine"
          });
        }
        if (!nightOn) return off("Not tonight: week 2 uses AmLactin on Monday, Wednesday, and Saturday.");
        if (ctx.shavedLegs) return off("Not today: legs were shaved. Use plain moisturizer instead.");
        return on(detail("Thighs and shins", "1 teaspoon per leg", "Leave on", "No wait"));
      }
    },
    {
      id: "pm-legs-plain", productId: "plain", session: "pm", order: 91, clearOn: [],
      resolve: function (ctx) {
        if (!ctx.shavedLegs) return hidden();
        return on(detail("Legs", "thin layer", "Leave on", "No wait"), {
          name: "Plain moisturizer on legs",
          diagram: { hot: ["thighs", "shins"], avoid: ["tattoo", "scars"] }
        });
      }
    },
    {
      id: "pm-tattoo", productId: "tattoo", session: "pm", order: 100, clearOn: [],
      resolve: function () {
        return on(detail("Tattoo arm", "thin layer if dry", "Leave on", "No wait"));
      }
    },
    {
      id: "pm-chest-plain", productId: "plain", session: "pm", order: 110, clearOn: [],
      resolve: function () {
        return optional(detail("Chest and breasts if dry", "thin layer", "Leave on", "No wait"), {
          name: "Plain moisturizer",
          tag: "Optional",
          diagram: { hot: ["chest", "breasts"], avoid: ["scars", "tattoo"] }
        });
      }
    }
  ];

  function blankItem(fields) {
    return Object.assign({
      line: "",
      reason: "",
      optional: false,
      virtual: false,
      conflict: false,
      clearOn: [],
      wait: null,
      diagram: null,
      tag: ""
    }, fields);
  }

  function addSynthetics(items, ctx) {
    if (bhaAppliedTonight(ctx)) {
      items.push(blankItem({
        id: "pm-serum-chin",
        productId: "serum",
        session: "pm",
        order: 31,
        name: "Eucerin serum on chin",
        status: "blocked",
        reason: "Not tonight: BHA night, serum skipped on chin",
        virtual: true,
        diagram: { hot: [], avoid: ["chin", "eyes", "lips"] }
      }));
    }
    if (ctx.shavedLegs && !ctx.irritated && ctx.phase >= 2) {
      items.push(blankItem({
        id: "am-body-legs",
        productId: "body",
        session: "am",
        order: 71,
        name: "Eucerin body cream on legs",
        status: "blocked",
        reason: "Not today: legs were shaved. Skip body cream on legs.",
        virtual: true,
        diagram: { hot: [], avoid: ["thighs", "shins"] }
      }));
    }
    if (ctx.shavedLegs && !ctx.irritated && saScheduled(ctx.phase, ctx.weekday)) {
      items.push(blankItem({
        id: "pm-sa-legs",
        productId: "sawash",
        session: "pm",
        order: 61,
        name: "CeraVe SA wash on legs",
        status: "blocked",
        reason: "Not today: legs were shaved. Skip SA wash on legs.",
        virtual: true,
        diagram: { hot: [], avoid: ["thighs", "shins"] }
      }));
    }
  }

  function applyLimits(items, ctx) {
    var rt = radiantCount(ctx.checks, ctx.rtExtra, ctx.bodyExtra);
    items.forEach(function (item) {
      if (item.virtual || item.status === "blocked" || item.status === "done") return;
      if (item.productId !== "serum" && item.productId !== "body") return;
      if (rt.total >= 4) {
        item.status = "blocked";
        item.reason = "At the limit: 4 Radiant Tone uses today.";
        item.wait = null;
      } else if (item.productId === "body" && rt.body >= 2) {
        item.status = "blocked";
        item.reason = "At the limit: Eucerin body cream is 2 uses a day.";
        item.wait = null;
      }
    });
    return rt;
  }

  function meterNote(rt) {
    if (rt.total >= 4) return "At the hard limit of 4. Do not apply more Radiant Tone today.";
    if (rt.body >= 2) return "Body cream is at 2 uses. Do not apply more today.";
    if (rt.total === 3) return "Planned total reached (3 of 4). Do not add another use. Body cream stops at 2 a day.";
    if (rt.body === 1) return "Body cream is 1 of 2 today. Once is the plan. Do not apply it a second time.";
    return "The plan is 3 uses: serum twice and body cream once. Hard limit is 4 a day, and body cream stops at 2.";
  }

  function buildWarnings(ctx) {
    var warnings = [];
    var checks = ctx.checks;
    if (ctx.irritated) {
      warnings.push({
        level: "warn",
        text: "Skin is irritated or stinging. Acids are paused: BHA, SA wash, AmLactin, and Eucerin body cream. Serum is held too. Gentle basics only."
      });
    }
    if (ctx.shavedLegs) {
      warnings.push({
        level: "warn",
        text: "Legs were shaved today. SA wash, AmLactin, and Eucerin body cream stay off the legs. Use plain moisturizer there instead."
      });
    }
    if (ctx.shavedChin) {
      warnings.push({
        level: "warn",
        text: "Chin or jawline was shaved today. No BHA tonight. Wait at least 24 hours."
      });
    }
    if (bhaAppliedTonight(ctx)) {
      warnings.push({
        level: "warn",
        text: "BHA tonight: skip Eucerin serum on the chin. Serum can go on the rest of the face and neck."
      });
    }
    var bodyOn = checks.has("am-body");
    var nightAcid = checks.has("pm-sa") || checks.has("pm-amlactin");
    if (bodyOn && nightAcid) {
      warnings.push({
        level: "info",
        text: "Body cream was this morning, and SA wash or AmLactin is on tonight. Different sessions fit the plan. Do not layer them at the same time."
      });
    } else if (bodyOn) {
      warnings.push({
        level: "info",
        text: "Body cream is on this morning. No SA wash or AmLactin on those same spots in this same session. Tonight is a separate session."
      });
    } else if (nightAcid) {
      warnings.push({
        level: "info",
        text: "SA wash or AmLactin is on tonight. Do not add Eucerin body cream on those spots in this same session."
      });
    }
    if (ctx.phase >= 2 && !ctx.irritated) {
      warnings.push({
        level: "info",
        text: "No lotion under the scar gel. Creams go around the scars after the gel dries 4 to 5 minutes."
      });
    }
    if (amlactinPlanned(ctx)) {
      warnings.push({
        level: "info",
        text: "AmLactin can make legs more sensitive to the sun. Use sunscreen on exposed legs while you use it, and for a week after you stop."
      });
    }
    var rt = radiantCount(checks, ctx.rtExtra, ctx.bodyExtra);
    if (rt.total >= 4) {
      warnings.push({
        level: "stop",
        text: "Radiant Tone is at the limit of 4 uses today. Do not apply more serum or body cream."
      });
    } else if (rt.total === 3) {
      warnings.push({
        level: "warn",
        text: "Radiant Tone uses today: 3 of 4. That is the plan. Do not add another use."
      });
    }
    if (rt.body >= 2) {
      warnings.push({
        level: "stop",
        text: "Eucerin body cream is at its limit of 2 uses today. Do not apply more."
      });
    }
    if (checks.has("pm-bha") && checks.has("pm-differin")) {
      warnings.push({
        level: "stop",
        text: "BHA and Differin are both checked. They never go on the same night. Uncheck one."
      });
    }
    if (ctx.weekday === 0 && ctx.phase >= 3 && !ctx.irritated && !ctx.shavedLegs) {
      warnings.push({
        level: "info",
        text: "Sunday: no BHA and no SA wash. AmLactin only if your legs feel fine."
      });
    }
    return warnings;
  }

  function planDay(input) {
    var ctx = {
      phase: input.phase,
      weekNumber: input.weekNumber || input.phase,
      weekday: input.weekday,
      checks: asSet(input.checks),
      shavedLegs: !!input.shavedLegs,
      shavedChin: !!input.shavedChin,
      irritated: !!input.irritated,
      differinEnabled: !!input.differinEnabled,
      rtExtra: clampExtra(input.rtExtra),
      bodyExtra: clampBody(input.bodyExtra)
    };
    var items = [];
    STEPS.forEach(function (step) {
      var result = step.resolve(ctx);
      if (!result || result.mode === "hidden") return;
      var checked = ctx.checks.has(step.id);
      var status = "ready";
      var conflict = false;
      if (result.mode === "off") {
        if (checked) {
          status = "done";
          conflict = true;
        } else {
          status = "blocked";
        }
      } else if (checked) {
        status = "done";
      }
      items.push(blankItem({
        id: step.id,
        productId: step.productId,
        session: step.session,
        order: step.order,
        name: result.name || PRODUCTS[step.productId].name,
        line: result.line || "",
        status: status,
        reason: (status === "blocked" || conflict) ? (result.reason || "") : "",
        optional: result.mode === "optional",
        conflict: conflict,
        clearOn: step.clearOn || [],
        wait: status === "blocked" ? null : (result.wait || null),
        diagram: result.diagram || null,
        tag: result.tag || ""
      }));
    });
    var rt = applyLimits(items, ctx);
    addSynthetics(items, ctx);
    items.sort(function (a, b) { return a.order - b.order; });
    var meter = ctx.phase >= 2 ? {
      total: rt.total,
      limit: 4,
      body: rt.body,
      bodyLimit: 2,
      note: meterNote(rt)
    } : null;
    return {
      phase: ctx.phase,
      weekNumber: ctx.weekNumber,
      weekday: ctx.weekday,
      weekdayName: WEEKDAYS[ctx.weekday],
      intro: ctx.weekNumber > 4 ? ("Week " + ctx.weekNumber + " follows the full week 4 routine.") : INTROS[ctx.phase],
      morning: items.filter(function (item) { return item.session === "am"; }),
      night: items.filter(function (item) { return item.session === "pm"; }),
      warnings: buildWarnings(ctx),
      meter: meter
    };
  }

  function planForDate(startDate, iso, record, differinEnabled) {
    var rec = record || blankDay();
    var diff = daysBetween(startDate, iso);
    if (!isFinite(diff)) return null;
    if (diff < 0) {
      return {
        beforeStart: true,
        iso: iso,
        weekday: weekdayIndex(iso),
        weekdayName: WEEKDAYS[weekdayIndex(iso)],
        weekNumber: 0,
        plan: null
      };
    }
    var week = Math.floor(diff / 7) + 1;
    var phase = Math.min(4, week);
    return {
      beforeStart: false,
      iso: iso,
      weekday: weekdayIndex(iso),
      weekdayName: WEEKDAYS[weekdayIndex(iso)],
      weekNumber: week,
      phase: phase,
      plan: planDay({
        phase: phase,
        weekNumber: week,
        weekday: weekdayIndex(iso),
        checks: rec.checks,
        shavedLegs: rec.shavedLegs,
        shavedChin: rec.shavedChin,
        irritated: rec.irritated,
        differinEnabled: !!differinEnabled,
        rtExtra: rec.rtExtra,
        bodyExtra: rec.bodyExtra
      })
    };
  }

  function allItems(plan) {
    return plan.morning.concat(plan.night);
  }

  function completion(plan) {
    var items = allItems(plan).filter(function (item) {
      return !item.virtual && !item.optional && item.status !== "blocked" && !item.conflict;
    });
    var done = items.filter(function (item) { return item.status === "done"; }).length;
    var optionalItems = allItems(plan).filter(function (item) { return item.optional && !item.conflict; });
    return {
      done: done,
      total: items.length,
      optionalDone: optionalItems.filter(function (item) { return item.status === "done"; }).length,
      optionalTotal: optionalItems.length
    };
  }

  function checksToClear(plan, flag) {
    return allItems(plan).filter(function (item) {
      return item.conflict && item.clearOn && item.clearOn.indexOf(flag) !== -1;
    }).map(function (item) { return item.id; });
  }

  function reviewAfterCheck(itemId, plan) {
    var items = allItems(plan);
    var item = null;
    items.forEach(function (candidate) {
      if (candidate.id === itemId) item = candidate;
    });
    if (!item) return null;
    var same = items.filter(function (candidate) {
      return candidate.session === item.session && !candidate.virtual;
    });
    var index = -1;
    same.forEach(function (candidate, i) {
      if (candidate.id === itemId) index = i;
    });
    var next = null;
    same.slice(index + 1).forEach(function (candidate) {
      if (!next && candidate.status === "ready") next = candidate;
    });
    if (!next) {
      var other = item.session === "am" ? plan.night : plan.morning;
      other.forEach(function (candidate) {
        if (!next && !candidate.virtual && candidate.status === "ready") next = candidate;
      });
    }
    var hints = [];
    var bha = null;
    items.forEach(function (candidate) {
      if (candidate.id === "pm-bha") bha = candidate;
    });
    var bhaNight = bha && bha.status !== "blocked";
    if (itemId === "pm-bha") hints.push("Eucerin serum stays off the chin tonight.");
    if (itemId === "pm-serum" && bhaNight) hints.push("Keep the BHA wait of 5 to 10 minutes before Aestura.");
    if (itemId === "am-serum" || itemId === "pm-serum" || itemId === "am-body") {
      if (plan.meter) {
        hints.push("Radiant Tone is " + plan.meter.total + " of 4. Body cream is " + plan.meter.body + " of 2.");
      }
    }
    if (itemId === "am-body") {
      hints.push("No SA wash or AmLactin on those spots in this same morning session. Keep cream off scars and the tattoo arm.");
    }
    if (itemId === "pm-sa" || itemId === "pm-amlactin") {
      hints.push("Do not add Eucerin body cream on those spots in this same session.");
    }
    if (itemId === "pm-differin") {
      hints.push("Night serum stays off. BHA stays off. They never share a night with Differin.");
    }
    if (itemId === "am-scar" || itemId === "pm-scar") {
      hints.push("Nothing goes under the gel. Creams go around the scars after it dries.");
    }
    return {
      name: item.name,
      wait: item.wait,
      nextName: next ? next.name : "",
      nextSession: next ? next.session : "",
      hints: hints
    };
  }

function becauseOfToday(record) {
  var because = [];
  var checks = (record && record.checks) || [];
  var rt = radiantCount(checks, record && record.rtExtra, record && record.bodyExtra);
  if (record && record.shavedLegs) {
    because.push("Legs were shaved today. Leg acids can restart tomorrow if they are on the schedule.");
  }
  if (record && record.shavedChin) {
    because.push("Chin or jawline was shaved today. BHA stays off tonight. Tomorrow, use BHA only if 24 hours have passed and it is a BHA night.");
  }
  if (record && record.irritated) {
    because.push("Irritation is on today only. If skin still stings tomorrow, turn the toggle on again.");
  }
  if (checks.indexOf("pm-bha") !== -1) {
    because.push("BHA was used today. Serum can go on the chin tomorrow morning. Keep using sunscreen.");
  }
  if (rt.total > 0) {
    because.push("Radiant Tone count resets tomorrow. Today is " + rt.total + " of 4.");
  }
  return because;
}

function describeTomorrow(startDate, iso, record, differinEnabled) {
  if (!startDate) return null;
  var next = addDays(iso, 1);
  var built = planForDate(startDate, next, blankDay(), differinEnabled);
  return { iso: next, built: built, because: becauseOfToday(record) };
}

  function radiantCount(checks, rtExtra, bodyExtra) {
    var extraBody = clampBody(bodyExtra);
    var total = clampExtra(rtExtra) + extraBody;
    var body = extraBody;
    if (hasCheck(checks, "am-serum")) total += 1;
    if (hasCheck(checks, "pm-serum")) total += 1;
    if (hasCheck(checks, "am-body")) {
      total += 1;
      body += 1;
    }
    return { total: total, body: body, limit: 4, bodyLimit: 2 };
  }

  function amlactinPlanned(ctx) {
    if (ctx.irritated || ctx.shavedLegs || ctx.phase < 2) return false;
    if (ctx.phase === 2) return ctx.weekday === 1 || ctx.weekday === 3 || ctx.weekday === 6;
    return true;
  }

  function hasCheck(checks, id) {
    if (!checks) return false;
    if (typeof checks.has === "function" && !Array.isArray(checks)) return checks.has(id);
    return checks.indexOf(id) !== -1;
  }
  function asSet(checks) {
    var set = new Set();
    if (Array.isArray(checks)) checks.forEach(function (id) { set.add(id); });
    return set;
  }
  function clampExtra(value) {
    var n = parseInt(value, 10);
    if (!isFinite(n) || n < 0) return 0;
    if (n > 6) return 6;
    return n;
  }
  function clampBody(value) {
    var n = parseInt(value, 10);
    if (!isFinite(n) || n < 0) return 0;
    if (n > 2) return 2;
    return n;
  }

  function parts(iso) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!match) return null;
    return { y: +match[1], m: +match[2], d: +match[3] };
  }
  function daysBetween(a, b) {
    var pa = parts(a);
    var pb = parts(b);
    if (!pa || !pb) return NaN;
    var ua = Date.UTC(pa.y, pa.m - 1, pa.d);
    var ub = Date.UTC(pb.y, pb.m - 1, pb.d);
    return Math.round((ub - ua) / 86400000);
  }
  function addDays(iso, n) {
    var p = parts(iso);
    if (!p) return "";
    var dt = new Date(Date.UTC(p.y, p.m - 1, p.d + n));
    return dt.getUTCFullYear() + "-" + pad(dt.getUTCMonth() + 1) + "-" + pad(dt.getUTCDate());
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function weekdayIndex(iso) {
    var p = parts(iso);
    if (!p) return 0;
    return new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay();
  }
  function formatFull(iso) {
    var p = parts(iso);
    if (!p) return "";
    return WEEKDAYS[weekdayIndex(iso)] + ", " + MONTHS[p.m - 1] + " " + p.d + ", " + p.y;
  }
  function formatMedium(iso) {
    var p = parts(iso);
    if (!p) return "";
    return MONTHS_SHORT[p.m - 1] + " " + p.d;
  }
  function weekStart(startDate, weekNumber) {
    return addDays(startDate, (weekNumber - 1) * 7);
  }
  function weekNumberOf(startDate, iso) {
    var diff = daysBetween(startDate, iso);
    if (!isFinite(diff) || diff < 0) return 0;
    return Math.floor(diff / 7) + 1;
  }
  function blankDay() {
    return { checks: [], shavedLegs: false, shavedChin: false, irritated: false, rtExtra: 0, bodyExtra: 0, timers: {} };
  }

  function findItem(plan, id) {
    var found = null;
    allItems(plan).forEach(function (item) {
      if (item.id === id) found = item;
    });
    return found;
  }

  function resultLabel(item) {
    if (item.conflict) return "Checked, but skip";
    if (item.status === "blocked") return "Not allowed";
    if (item.optional && item.status === "done") return "Optional, done";
    if (item.optional) return "Optional";
    if (item.status === "done") return "Done";
    return "Not done";
  }

  function csvCell(value) {
    var text = value == null ? "" : String(value);
    if (/^[=+\-@]/.test(text)) text = "'" + text;
    if (/[",\n]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
    return text;
  }

  function toCSV(state, today) {
    var dates = {};
    var days = state.days || {};
    Object.keys(days).forEach(function (iso) { dates[iso] = true; });
    if (state.startDate && today && /^\d{4}-\d{2}-\d{2}$/.test(today)) {
      var end = today < state.startDate ? state.startDate : today;
      var cursor = state.startDate;
      var guard = 0;
      while (cursor <= end && guard < 4000) {
        dates[cursor] = true;
        cursor = addDays(cursor, 1);
        guard += 1;
      }
    }
    var list = Object.keys(dates).sort();
    var rows = [
      ["Skincare routine history"],
      ["Start date", state.startDate || ""],
      ["Differin enabled", state.differinEnabled ? "yes" : "no"],
      ["Date", "Weekday", "Week", "Part of day", "Product", "Details", "Result", "Reason", "Shaved legs", "Shaved chin or jawline", "Skin irritated", "Radiant Tone extra uses", "Body cream extra uses"]
    ];
    list.forEach(function (iso) {
      var rec = days[iso] || blankDay();
      var built = state.startDate ? planForDate(state.startDate, iso, rec, state.differinEnabled) : null;
      if (!built || built.beforeStart || !built.plan) return;
      allItems(built.plan).forEach(function (item) {
        rows.push([
          iso,
          built.weekdayName,
          String(built.weekNumber),
          item.session === "am" ? "Morning" : "Night",
          item.name,
          item.line,
          resultLabel(item),
          item.reason || "",
          rec.shavedLegs ? "yes" : "no",
          rec.shavedChin ? "yes" : "no",
          rec.irritated ? "yes" : "no",
          String(clampExtra(rec.rtExtra)),
          String(clampBody(rec.bodyExtra))
        ]);
      });
    });
    return rows.map(function (row) {
      return row.map(csvCell).join(",");
    }).join("\n");
  }

  function sanitizeTimers(raw) {
    var timers = {};
    if (!raw || typeof raw !== "object") return timers;
    Object.keys(raw).forEach(function (id) {
      if (!CHECK_SET[id]) return;
      var timer = raw[id];
      if (!timer || typeof timer !== "object") return;
      var startedAt = Number(timer.startedAt);
      var minSec = Number(timer.minSec);
      var maxSec = Number(timer.maxSec);
      if (!isFinite(startedAt) || !isFinite(minSec) || !isFinite(maxSec)) return;
      timers[id] = {
        startedAt: startedAt,
        minSec: minSec,
        maxSec: maxSec,
        label: typeof timer.label === "string" ? timer.label.slice(0, 80) : "",
        until: typeof timer.until === "string" ? timer.until.slice(0, 80) : ""
      };
    });
    return timers;
  }

  function serialize(state) {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      startDate: state.startDate || null,
      differinEnabled: !!state.differinEnabled,
      days: state.days || {}
    };
  }

  function parseBackup(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { ok: false, error: "That file is not a backup this tracker can read." };
    }
    if (data.version !== 1) return { ok: false, error: "That backup version is not supported." };
    var startDate = data.startDate == null || data.startDate === "" ? null : String(data.startDate);
    if (startDate && !/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      return { ok: false, error: "The start date in that file is not valid." };
    }
    var days = {};
    var src = data.days && typeof data.days === "object" ? data.days : {};
    Object.keys(src).forEach(function (iso) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return;
      var rec = src[iso];
      if (!rec || typeof rec !== "object") return;
      var checks = Array.isArray(rec.checks) ? rec.checks.filter(function (id) { return CHECK_SET[id]; }) : [];
      days[iso] = {
        checks: checks,
        shavedLegs: !!rec.shavedLegs,
        shavedChin: !!rec.shavedChin,
        irritated: !!rec.irritated,
        rtExtra: clampExtra(rec.rtExtra),
        bodyExtra: clampBody(rec.bodyExtra),
        timers: sanitizeTimers(rec.timers)
      };
    });
    return {
      ok: true,
      state: {
        startDate: startDate,
        differinEnabled: !!data.differinEnabled,
        days: days
      }
    };
  }

  var GUIDE = {
    ground: [
      "Sunscreen every morning, even at home. Daylight through windows still darkens marks.",
      "Start slowly. Do not begin every active on day one.",
      "Keep acids apart. Do not stack exfoliants on the same spot in the same session.",
      "Pat, never scrub. No face brushes, scrubs, or rubbing with a towel.",
      "Dark spots usually need 8 to 12 weeks of steady use to fade.",
      "Patch test anything new on the side of the neck or inner arm for 2 to 3 days before using it on a larger area."
    ],
    mix: [
      { combo: "Eucerin serum + BHA on the chin", rule: "Not on the chin the same night. On BHA nights, serum goes everywhere except the chin.", why: "Avoids stacking actives on the same small area." },
      { combo: "AmLactin + Eucerin body cream", rule: "Never on the same spot in the same session. Body cream in the morning, AmLactin at night.", why: "Both contain lactic acid." },
      { combo: "SA wash + Eucerin body cream", rule: "Not in the same session. SA wash at night, body cream in the morning.", why: "Two exfoliating products at once can irritate." },
      { combo: "Any lotion + ScarAway", rule: "Never put lotion under the gel. Creams go around the scars.", why: "The gel needs clean, dry skin." },
      { combo: "Acids + scars", rule: "Keep BHA, SA wash, AmLactin, and body cream off the scars.", why: "Scar skin is delicate and can darken if it is irritated." },
      { combo: "Acids + tattoo arm", rule: "Keep BHA, SA wash, AmLactin, and body cream off the tattoo.", why: "Exfoliating over time can dull a tattoo and irritate it." },
      { combo: "Acids + freshly shaved skin", rule: "No BHA, SA wash, AmLactin, or body cream on skin shaved that day.", why: "Stinging can leave dark marks." },
      { combo: "Differin + BHA", rule: "Never on the same night.", why: "Too much exfoliation at once." },
      { combo: "Differin + night serum", rule: "On Differin nights, Differin replaces the night serum. Keep the morning serum.", why: "The night is one active, not two." },
      { combo: "Radiant Tone total", rule: "Maximum 4 uses a day across serum and body cream. Body cream maximum 2 a day. This plan uses 3 total and body cream once.", why: "That is the brand limit." },
      { combo: "Everything else", rule: "Fine together. Nothing cancels anything else out.", why: "The real risk is irritation from stacking acids." }
    ],
    map: [
      { area: "Face", morning: "Cleanser, Eucerin serum, Aestura, sunscreen", night: "Cleanser, Eucerin serum, Aestura. Later, Differin can replace the night serum 2 nights a week.", avoid: "SA wash, AmLactin, Eucerin body cream, scrubs, face brushes" },
      { area: "Lips", morning: "INGU SPF balm, and reapply", night: "Laneige lip mask", avoid: "BHA, serum, Differin, lip scrubs" },
      { area: "Chin, jawline, and neck", morning: "Cleanser, serum on chin and neck, Aestura, sunscreen", night: "Monday, Wednesday, and Saturday: BHA on chin and jawline, no serum on the chin, serum on the neck. Other nights: serum on chin and neck. Aestura every night.", avoid: "BHA on freshly shaved skin. BHA and serum on the chin the same night. Body acids." },
      { area: "Chest", morning: "Eucerin body cream on dark spots. Sunscreen if exposed.", night: "SA wash on SA nights (Monday, Wednesday, Friday, Saturday). Plain moisturizer if dry.", avoid: "Eucerin body cream and SA wash in the same session" },
      { area: "Breasts", morning: "Eucerin body cream on any darker marks, not the nipples, or plain moisturizer", night: "Plain moisturizer", avoid: "SA wash, AmLactin, BHA. Silicone gel is not the plan for stretch marks." },
      { area: "Abdomen and surgery scars", morning: "ScarAway on the scars first. Once dry, Eucerin body cream on dark spots around the scars.", night: "ScarAway on the scars", avoid: "Any lotion under the gel. Acids on the scars." },
      { area: "Thighs and shins", morning: "Eucerin body cream. Sunscreen if legs are exposed.", night: "SA wash on Monday, Wednesday, Friday, and Saturday, then AmLactin.", avoid: "AmLactin and body cream in the same session. Acids on freshly shaved legs." },
      { area: "Tattoo arm", morning: "Regular moisturizer. Sunscreen when the arm is exposed.", night: "Regular moisturizer", avoid: "AmLactin, SA wash, Eucerin body cream, BHA" }
    ],
    tattoo: {
      fine: ["Plain, gentle, fragrance-free moisturizer", "A little Aestura", "Sunscreen when the arm is in the sun", "A gentle body wash"],
      off: ["AmLactin", "CeraVe SA wash", "Eucerin body cream", "Paula's Choice BHA"],
      notes: [
        "Thiamidol does not affect tattoo ink, but the body cream also has lactic acid. Acids can dull a tattoo, so the cream stays off the arm.",
        "Sunscreen is the best way to keep the tattoo from fading. Reapply every 2 hours outdoors.",
        "Wash your hands after acids so they do not end up on the arm."
      ]
    },
    shaving: [
      "Chin, jawline, and neck: a clean sharp razor or an electric trimmer, softened hair, light strokes with the grain. No BHA that night. Wait at least 24 hours. Tuesday, Thursday, Friday, or Sunday are easier shave days.",
      "Do not pick ingrown hairs. A warm compress can help. Do not dig with tweezers.",
      "Legs: on the day you shave, no SA wash, no AmLactin, and no Eucerin body cream on the legs. Use plain moisturizer. Restart leg products the next day.",
      "Sunday, Tuesday, or Thursday are gentler leg-shave days, then skip AmLactin that night."
    ],
    doctor: {
      lead: "If skin stings, burns, or looks darker, stop the acids first: BHA, SA wash, AmLactin, and Eucerin body cream. Keep cleanser, Aestura, sunscreen, and scar gel. When skin is calm, add one product back at a time, a few days apart.",
      stops: [
        "Chin or mouth flaking more: pause BHA, use Aestura generously, and restart BHA once a week when calm.",
        "Legs sting after AmLactin: check that you did not shave that day. Use a thinner layer, every other night, or pause.",
        "Sunscreen pills: use less cream, wait the full 10 minutes, and pat the sunscreen on.",
        "Scar gel feels sticky: use a thinner coat and let it dry fully."
      ],
      see: [
        "Anything burns, blisters, spreads, swells, or does not improve after you stop the product.",
        "Dark spots, bumps, or ingrown hairs do not improve after about 12 weeks of steady use.",
        "An ingrown hair is painful, swollen, pus-filled, or keeps coming back.",
        "A scar becomes raised, thick, itchy, painful, or keeps growing, or looks red, warm, or sore.",
        "A mole or spot changes shape, size, or color, or bleeds."
      ],
      extra: "Chin hair together with darker, velvety patches on the neck can sometimes be linked to hormone or insulin issues. Ask a doctor whether any checks make sense."
    }
  };

  function sessionScore(plan, session) {
    var items = (session === "am" ? plan.morning : plan.night).filter(function (item) {
      return !item.virtual && !item.optional && item.status !== "blocked" && !item.conflict;
    });
    return {
      done: items.filter(function (item) { return item.status === "done"; }).length,
      total: items.length
    };
  }

  function activeWasScheduled(plan, id) {
    var found = null;
    allItems(plan).forEach(function (item) {
      if (item.id === id) found = item;
    });
    return !!(found && found.status !== "blocked");
  }

  function buildProgress(startDate, days, differinEnabled, throughISO) {
    var emptyTotals = { bhaUsed: 0, bhaScheduled: 0, saUsed: 0, saScheduled: 0, amlUsed: 0, amlScheduled: 0, irritatedDays: 0, shavedLegDays: 0, shavedChinDays: 0, skippedDays: 0 };
    if (!startDate || !throughISO || daysBetween(startDate, throughISO) < 0) {
      return { weeks: [], currentStreak: 0, bestStreak: 0, totals: emptyTotals };
    }
    var end = throughISO;
    Object.keys(days || {}).forEach(function (iso) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(iso) && iso > end && daysBetween(startDate, iso) >= 0) end = iso;
    });
    var lastWeek = weekNumberOf(startDate, end);
    var buckets = {};
    var dayRows = [];
    var best = 0;
    var run = 0;
    var totals = { bhaUsed: 0, bhaScheduled: 0, saUsed: 0, saScheduled: 0, amlUsed: 0, amlScheduled: 0, irritatedDays: 0, shavedLegDays: 0, shavedChinDays: 0, skippedDays: 0 };
    var cursor = startDate;
    var guard = 0;
    while (cursor <= end && guard < 20000) {
      var rec = (days && days[cursor]) || blankDay();
      var checks = rec.checks || [];
      var built = planForDate(startDate, cursor, rec, differinEnabled);
      var base = planForDate(startDate, cursor, blankDay(), differinEnabled);
      var plan = built.plan;
      var morning = sessionScore(plan, "am");
      var night = sessionScore(plan, "pm");
      var score = completion(plan);
      var complete = score.total > 0 && score.done === score.total;
      if (complete) {
        run += 1;
        if (run > best) best = run;
      } else if (cursor !== end) {
        run = 0;
      }
      var week = built.weekNumber;
      if (!buckets[week]) {
        buckets[week] = { week: week, morningDone: 0, morningTotal: 0, nightDone: 0, nightTotal: 0, bhaUsed: 0, saUsed: 0, amlUsed: 0 };
      }
      var bucket = buckets[week];
      bucket.morningDone += morning.done;
      bucket.morningTotal += morning.total;
      bucket.nightDone += night.done;
      bucket.nightTotal += night.total;
      if (activeWasScheduled(base.plan, "pm-bha")) totals.bhaScheduled += 1;
      if (activeWasScheduled(base.plan, "pm-sa")) totals.saScheduled += 1;
      if (activeWasScheduled(base.plan, "pm-amlactin")) totals.amlScheduled += 1;
      if (checks.indexOf("pm-bha") !== -1) { totals.bhaUsed += 1; bucket.bhaUsed += 1; }
      if (checks.indexOf("pm-sa") !== -1) { totals.saUsed += 1; bucket.saUsed += 1; }
      if (checks.indexOf("pm-amlactin") !== -1) { totals.amlUsed += 1; bucket.amlUsed += 1; }
      if (rec.irritated) totals.irritatedDays += 1;
      if (rec.shavedLegs) totals.shavedLegDays += 1;
      if (rec.shavedChin) totals.shavedChinDays += 1;
      if (cursor < end && score.done === 0) totals.skippedDays += 1;
      dayRows.push({ iso: cursor, complete: complete });
      cursor = addDays(cursor, 1);
      guard += 1;
    }
    var currentStreak = 0;
    for (var i = dayRows.length - 1; i >= 0; i -= 1) {
      if (dayRows[i].iso === end && !dayRows[i].complete) continue;
      if (!dayRows[i].complete) break;
      currentStreak += 1;
    }
    var weeks = [];
    for (var w = 1; w <= lastWeek; w += 1) weeks.push(buckets[w]);
    return { weeks: weeks, currentStreak: currentStreak, bestStreak: best, totals: totals };
  }

  return {
    VERSION: 1,
    WEEKDAYS: WEEKDAYS,
    MONTHS: MONTHS,
    MONTHS_SHORT: MONTHS_SHORT,
    CHECK_IDS: CHECK_IDS,
    PRODUCTS: PRODUCTS,
    GUIDE: GUIDE,
    INTROS: INTROS,
    planDay: planDay,
    planForDate: planForDate,
    completion: completion,
    checksToClear: checksToClear,
    reviewAfterCheck: reviewAfterCheck,
    describeTomorrow: describeTomorrow,
    becauseOfToday: becauseOfToday,
    radiantCount: radiantCount,
    findItem: findItem,
    allItems: allItems,
    blankDay: blankDay,
    daysBetween: daysBetween,
    addDays: addDays,
    weekdayIndex: weekdayIndex,
    formatFull: formatFull,
    formatMedium: formatMedium,
    weekStart: weekStart,
    weekNumberOf: weekNumberOf,
    toCSV: toCSV,
    serialize: serialize,
    parseBackup: parseBackup,
    bhaScheduled: bhaScheduled,
    saScheduled: saScheduled,
    buildProgress: buildProgress,
    sessionScore: sessionScore
  };
});

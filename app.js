(function () {
  var R = window.RoutineData;
  var app = document.getElementById("app");
  if (!R || !app) return;

  var STORAGE_KEY = "skincare-tracker-v1";
  var state = {
    startDate: null,
    differinEnabled: false,
    days: {},
    tab: "today",
    weeksPanel: "summary",
    guideTab: "mix",
    selectedDate: null,
    previewPhase: 1,
    previewWeek: 1,
    previewWeekday: 1,
    showDenied: true,
    tutorialId: null,
    guided: null,
    banner: null,
    pendingImport: null,
    pendingStart: null,
    formError: "",
    importError: "",
    photoAreas: [],
    photoItems: [],
    photoUrls: [],
    dismissedPhotoWeeks: {},
    compare: { areaId: "", weekA: 1, weekB: 2, slider: 50 },
    photoMessage: ""
  };
  var previewDays = {};
  var liveTimers = {};
  var keepScroll = true;
  var focusSheet = false;
  var lockedScroll = 0;

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function previewKey(weekday) {
    return state.previewPhase + ":" + state.previewWeek + ":" + (weekday == null ? state.previewWeekday : weekday);
  }
  function readRecord() {
    if (!state.startDate) return previewDays[previewKey()] || R.blankDay();
    return state.days[state.selectedDate] || R.blankDay();
  }
  function writeRecord() {
    if (!state.startDate) {
      var key = previewKey();
      if (!previewDays[key]) previewDays[key] = R.blankDay();
      return previewDays[key];
    }
    if (!state.days[state.selectedDate]) state.days[state.selectedDate] = R.blankDay();
    return state.days[state.selectedDate];
  }
  function storedRecord() {
    if (!state.startDate) return previewDays[previewKey()] || null;
    return state.days[state.selectedDate] || null;
  }
  function isEmptyDay(rec) {
    return !rec.checks.length && !rec.shavedLegs && !rec.shavedChin && !rec.irritated && !rec.rtExtra && !rec.bodyExtra && !Object.keys(rec.timers || {}).length;
  }
  function save() {
    if (state.startDate) {
      Object.keys(state.days).forEach(function (iso) {
        if (isEmptyDay(state.days[iso])) delete state.days[iso];
      });
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 1,
        startDate: state.startDate,
        differinEnabled: state.differinEnabled,
        days: state.days
      }));
    } catch (err) { /* private mode can block storage */ }
  }
  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var data = JSON.parse(raw);
      var parsed = R.parseBackup({
        version: 1,
        startDate: data.startDate,
        differinEnabled: data.differinEnabled,
        days: data.days || {}
      });
      if (!parsed.ok) return;
      state.startDate = parsed.state.startDate;
      state.differinEnabled = parsed.state.differinEnabled;
      state.days = parsed.state.days;
    } catch (err) { /* ignore broken storage */ }
  }
  function ensureSelection() {
    if (!state.startDate) return;
    var today = todayISO();
    if (!state.selectedDate || state.selectedDate < state.startDate) {
      state.selectedDate = today < state.startDate ? state.startDate : today;
    }
  }
  function planFrom(rec, phase, week, weekday) {
    return R.planDay({
      phase: phase,
      weekNumber: week,
      weekday: weekday,
      checks: rec.checks,
      shavedLegs: rec.shavedLegs,
      shavedChin: rec.shavedChin,
      irritated: rec.irritated,
      differinEnabled: state.differinEnabled,
      rtExtra: rec.rtExtra,
      bodyExtra: rec.bodyExtra
    });
  }
  function current() {
    if (!state.startDate) {
      var rec = readRecord();
      return {
        mode: "preview",
        iso: null,
        rec: rec,
        plan: planFrom(rec, state.previewPhase, state.previewWeek, state.previewWeekday)
      };
    }
    ensureSelection();
    var recDated = readRecord();
    var built = R.planForDate(state.startDate, state.selectedDate, recDated, state.differinEnabled);
    if (!built || built.beforeStart || !built.plan) {
      state.selectedDate = state.startDate;
      recDated = readRecord();
      built = R.planForDate(state.startDate, state.selectedDate, recDated, state.differinEnabled);
    }
    return { mode: "dated", iso: state.selectedDate, rec: recDated, plan: built.plan, weekNumber: built.weekNumber };
  }
  function maxWeek() {
    return 2000;
  }
  function weekDates(week) {
    var start = R.weekStart(state.startDate, week);
    var dates = [];
    for (var i = 0; i < 7; i += 1) dates.push(R.addDays(start, i));
    return dates;
  }
  function planForIso(iso) {
    var rec = state.days[iso] || R.blankDay();
    return R.planForDate(state.startDate, iso, rec, state.differinEnabled).plan;
  }

  function render() {
    (state.photoUrls || []).forEach(function (url) { URL.revokeObjectURL(url); });
    state.photoUrls = [];
    var y = keepScroll ? window.scrollY : 0;
    app.innerHTML = shell();
    syncLock();
    paintClocks();
    var live = document.getElementById("live");
    if (live) {
      live.textContent = state.banner
        ? [state.banner.title, state.banner.nextText].concat(state.banner.hints || []).join(" ")
        : "";
    }
    if (keepScroll) window.scrollTo(0, y);
    else window.scrollTo(0, 0);
    keepScroll = true;
    initVideos();
    var weekChip = document.querySelector(".jump .chip.is-on");
    if (weekChip && weekChip.parentElement) weekChip.parentElement.scrollLeft = Math.max(0, weekChip.offsetLeft - 16);
    var dayScroller = document.querySelector(".days");
    var dayChip = document.querySelector(".day-chip.is-selected");
    if (dayScroller && dayChip) {
      dayScroller.scrollLeft = dayChip.offsetLeft - (dayScroller.clientWidth - dayChip.clientWidth) / 2;
    }
    if (focusSheet) {
      var target = document.querySelector(".sheet .btn-primary") || document.querySelector(".sheet [data-action='close-sheet']");
      if (target) target.focus();
      focusSheet = false;
    }
  }
  function syncLock() {
    var want = !!(state.tutorialId || state.guided);
    var has = document.body.classList.contains("sheet-open");
    if (want && !has) {
      lockedScroll = window.scrollY;
      document.body.classList.add("sheet-open");
      document.body.style.top = "-" + lockedScroll + "px";
    } else if (!want && has) {
      document.body.classList.remove("sheet-open");
      document.body.style.top = "";
      window.scrollTo(0, lockedScroll);
    }
  }

  function shell() {
    return ''
      + '<div class="shell">'
      + renderTop()
      + '<main>'
      + (state.tab === "today" ? renderToday() : "")
      + (state.tab === "weeks" ? renderWeeks() : "")
      + (state.tab === "guide" ? renderGuide() : "")
      + (state.tab === "saved" ? renderSaved() : "")
      + '<p class="device-note">Checks stay on this device, in this browser. Export a backup from Saved.</p>'
      + '<footer class="legal">General cosmetic guidance, not medical advice. If skin burns, spreads, or does not improve, see a doctor or dermatologist.</footer>'
      + '</main>'
      + renderTabs()
      + '</div>'
      + (state.tutorialId ? renderTutorial() : "")
      + (state.guided ? renderGuided() : "");
  }

  function renderTop() {
    return ''
      + '<header class="top">'
      + '<div class="brand">'
      + '<svg class="brand-mark" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#2c5c4e"/><path d="M32 14c8 8 12 14 12 22a12 12 0 0 1-24 0c0-8 4-14 12-22z" fill="#f6efe4"/></svg>'
      + '<div><h1>Skincare routine</h1><p class="lede">Face and body, added slowly.</p></div>'
      + '</div></header>';
  }

  function renderToday() {
    var cur = current();
    var html = renderWeekNav(cur) + renderDayStrip(cur);
    if (!state.startDate) {
      html += '<section class="panel stack"><h2>When will you start?</h2>'
        + '<p class="hint">No start date yet. This is the weekday plan, with no dates. Your weeks begin on the day you choose, then run seven days at a time. This preview is not saved.</p>'
        + startForm()
        + '</section>';
    } else if (todayISO() < state.startDate) {
      html += '<p class="callout">Your start date is ' + esc(R.formatFull(state.startDate)) + '. Nothing is due before then.</p>';
    } else if (cur.iso && cur.iso < todayISO()) {
      html += '<div class="callout callout-row"><p>Viewing a past day. The checks here are what was saved.</p><button type="button" class="btn btn-small" data-action="jump-today">Jump to today</button></div>';
    } else if (cur.iso && cur.iso > todayISO()) {
      html += '<div class="callout callout-row"><p>This day is still ahead.</p><button type="button" class="btn btn-small" data-action="jump-today">Jump to today</button></div>';
    }
    html += '<div class="today-head"><h2>' + esc(cur.plan.weekdayName) + (cur.iso ? ", " + esc(R.formatMedium(cur.iso)) : "") + '</h2>';
    if (cur.iso && cur.iso === todayISO()) html += '<span class="pill">Today</span>';
    html += '</div>';
    html += renderPhotoPrompt(cur);
    html += '<details class="intro-details"><summary>This week\'s pace</summary><p class="intro">' + esc(cur.plan.intro) + '</p></details>';
    if (state.differinEnabled) {
      html += '<p class="callout">Differin is on for Tuesday and Thursday from week 8. It stays hidden until then, and never shares a night with BHA.</p>';
    }
    html += renderToggles(cur.rec);
    html += renderWarnings(cur.plan);
    if (state.banner && !state.guided) html += renderBanner();
    html += renderSession(cur, "am");
    html += renderSession(cur, "pm");
    html += renderMeter(cur);
    html += renderTomorrow(cur);
    return html;
  }

  function startForm() {
    var value = state.pendingStart || state.startDate || "";
    return '<form class="stack" data-action="set-start">'
      + '<label class="field">Start date<input id="start-date" type="date" value="' + esc(value) + '" required></label>'
      + (state.formError ? '<p class="error">' + esc(state.formError) + '</p>' : '')
      + '<button class="btn btn-primary" type="submit">Set start date</button></form>';
  }

  function renderWeekNav(cur) {
    var title = "Week " + cur.plan.weekNumber;
    var range = "No dates yet";
    var selected = cur.plan.weekNumber;
    if (cur.mode === "dated") {
      var dates = weekDates(cur.weekNumber);
      range = R.formatMedium(dates[0]) + " to " + R.formatMedium(dates[6]);
    } else {
      selected = state.previewWeek;
      if (state.previewWeek > 4) range = "Same nightly plan as week 4";
    }
    var todayWeek = state.startDate ? R.weekNumberOf(state.startDate, todayISO()) : 0;
    var last = Math.max(selected, todayWeek, 4) + 1;
    if (last > maxWeek()) last = maxWeek();
    var chips = "";
    for (var week = 1; week <= last; week += 1) {
      var on = week === selected;
      if (cur.mode === "preview") chips += previewChip(Math.min(4, week), week, "Week " + week);
      else chips += '<button type="button" class="chip' + (on ? " is-on" : "") + '" data-action="go-week" data-week="' + week + '">Week ' + week + '</button>';
    }
    chips += '<button type="button" class="chip" data-action="jump-today">Jump to today</button>';
    return '<div class="weekbar"><button type="button" class="icon-btn" data-action="shift-week" data-delta="-1" aria-label="Previous week">Prev</button>'
      + '<div class="week-copy"><strong>' + esc(title) + '</strong><span>' + esc(range) + '</span></div>'
      + '<button type="button" class="icon-btn" data-action="shift-week" data-delta="1" aria-label="Next week">Next</button></div>'
      + '<div class="jump">' + chips + '</div>'
      + '<form class="week-jump" data-action="jump-week-number"><label>Go to week <input name="week" type="number" min="1" max="' + maxWeek() + '" value="' + selected + '" inputmode="numeric"></label><button class="btn btn-small" type="submit">Go</button></form>';
  }
  function previewChip(phase, week, label) {
    var on = state.previewPhase === phase && state.previewWeek === week;
    return '<button type="button" class="chip' + (on ? " is-on" : "") + '" data-action="preview-week" data-phase="' + phase + '" data-week="' + week + '">' + label + '</button>';
  }

  function renderDayStrip(cur) {
    if (cur.mode === "preview") {
      var order = [1, 2, 3, 4, 5, 6, 0];
      return '<div class="days">' + order.map(function (weekday) {
        var rec = previewDays[state.previewPhase + ":" + state.previewWeek + ":" + weekday] || R.blankDay();
        var plan = planFrom(rec, state.previewPhase, state.previewWeek, weekday);
        var score = R.completion(plan);
        var selected = weekday === state.previewWeekday ? " is-selected" : "";
        return '<button type="button" class="day-chip' + selected + '" data-action="preview-day" data-weekday="' + weekday + '">'
          + '<span class="dow">' + esc(R.WEEKDAYS[weekday]) + '</span>'
          + '<span class="frac">' + score.done + '/' + score.total + '</span></button>';
      }).join("") + '</div>';
    }
    var dates = weekDates(cur.weekNumber);
    return '<div class="days">' + dates.map(function (iso) {
      var plan = planForIso(iso);
      var score = R.completion(plan);
      var cls = "day-chip";
      if (iso === cur.iso) cls += " is-selected";
      if (iso === todayISO()) cls += " is-today";
      return '<button type="button" class="' + cls + '" data-action="open-date" data-date="' + iso + '" aria-label="' + esc(R.formatFull(iso)) + '">'
        + '<span class="dow">' + esc(R.WEEKDAYS[R.weekdayIndex(iso)]) + '</span>'
        + '<span class="when">' + esc(R.formatMedium(iso)) + '</span>'
        + '<span class="frac">' + score.done + '/' + score.total + '</span></button>';
    }).join("") + '</div>';
  }

  function renderToggles(rec) {
    return '<div class="toggle-list">'
      + toggle("shavedLegs", "Shaved legs today", rec.shavedLegs)
      + toggle("shavedChin", "Shaved chin or jawline today", rec.shavedChin)
      + toggle("irritated", "Skin irritated or stinging", rec.irritated)
      + '</div><p class="hint">These apply to this day only.</p>';
  }
  function toggle(flag, label, on) {
    return '<button type="button" class="switch" data-action="toggle-flag" data-flag="' + flag + '" aria-pressed="' + (on ? "true" : "false") + '">'
      + '<span class="knob-track" aria-hidden="true"><i></i></span><span>' + label + '</span></button>';
  }

  function renderMeter(cur) {
    if (!cur.plan.meter) return "";
    var meter = cur.plan.meter;
    var pips = "";
    for (var i = 1; i <= 4; i += 1) {
      var cls = "pip";
      if (i <= meter.total) cls += meter.total >= 4 ? " stop" : " on";
      pips += '<i class="' + cls + '"></i>';
    }
    var extra = meter.total >= 4
      ? '<button type="button" class="btn btn-small" disabled>At the limit of 4</button>'
      : '<button type="button" class="btn btn-small" data-action="extra" data-delta="1">Log an extra Radiant Tone use</button>';
    if ((cur.rec.rtExtra || 0) > 0) {
      extra += '<button type="button" class="btn btn-small btn-ghost" data-action="extra" data-delta="-1">Remove extra use</button>';
    }
    if ((cur.rec.checks || []).indexOf("am-body") !== -1) {
      extra += meter.body >= 2
        ? '<button type="button" class="btn btn-small" disabled>Body cream is at 2 uses</button>'
        : '<button type="button" class="btn btn-small" data-action="body-extra">Log a second body cream use</button>';
    }
    return '<section class="panel meter"><div class="meter-row"><strong>Radiant Tone ' + meter.total + ' of ' + meter.limit + '</strong><div class="pips" aria-hidden="true">' + pips + '</div></div>'
      + '<p class="hint">Body cream ' + meter.body + ' of ' + meter.bodyLimit + '. ' + esc(meter.note) + '</p>'
      + '<div class="stack" style="margin-top:8px">' + extra + '</div></section>';
  }

  function renderWarnings(plan) {
    if (!plan.warnings.length) return "";
    return '<div class="warnings">' + plan.warnings.map(function (warning) {
      return '<div class="warning ' + warning.level + '"><p>' + esc(warning.text) + '</p></div>';
    }).join("") + '</div>';
  }

  function renderBanner() {
    var banner = state.banner;
    var clock = banner.waitId
      ? '<p class="clock" data-clock="' + esc(banner.waitId) + '">' + esc(banner.waitNote || "") + '</p>'
      : (banner.waitNote ? '<p>' + esc(banner.waitNote) + '</p>' : '');
    var hints = (banner.hints || []).map(function (hint) { return '<li>' + esc(hint) + '</li>'; }).join("");
    return '<section class="banner" aria-live="polite"><p><strong>' + esc(banner.title) + '</strong></p>'
      + clock
      + (banner.nextText ? '<p>' + esc(banner.nextText) + '</p>' : '')
      + (hints ? '<ul>' + hints + '</ul>' : '')
      + '<button type="button" class="btn btn-small" data-action="dismiss-banner">Hide note</button></section>';
  }

  function requiredStats(items) {
    var rows = items.filter(function (item) {
      return !item.virtual && !item.optional && item.status !== "blocked" && !item.conflict;
    });
    return {
      done: rows.filter(function (item) { return item.status === "done"; }).length,
      total: rows.length
    };
  }

  function renderSession(cur, session) {
    var items = session === "am" ? cur.plan.morning : cur.plan.night;
    var stats = requiredStats(items);
    var heading = session === "am"
      ? (isLiveToday(cur) ? "Today you can use" : "Morning")
      : (isLiveToday(cur) ? "Tonight you can use" : "Night");
    var verb = stats.total === 0 ? "Review" : (stats.done === 0 ? "Start" : (stats.done < stats.total ? "Continue" : "Review"));
    var label = verb + " " + (session === "am" ? "morning" : "night") + " routine";
    var allowed = items.filter(function (item) { return item.status !== "blocked"; });
    var denied = items.filter(function (item) { return item.status === "blocked"; });
    var deniedBlock = "";
    if (denied.length) {
      deniedBlock = '<button type="button" class="btn btn-ghost deny-toggle" data-action="toggle-denied">'
        + (state.showDenied ? "Hide" : "Show") + ' not allowed today (' + denied.length + ')</button>';
      if (state.showDenied) {
        deniedBlock += '<div class="denied-list"><h3>Not allowed today</h3>' + denied.map(renderItem).join("") + '</div>';
      }
    }
    return '<section class="session"><div class="session-head"><h2>' + heading + '</h2><span class="count">' + stats.done + ' of ' + stats.total + ' done</span></div>'
      + '<button type="button" class="btn btn-primary" data-action="start-guided" data-session="' + session + '">' + label + '</button>'
      + '<div class="allowed-list">' + (allowed.length ? allowed.map(renderItem).join("") : '<p class="hint">Nothing in this part of the day is open.</p>') + '</div>'
      + deniedBlock
      + '</section>';
  }
  function isLiveToday(cur) {
    return cur.mode === "preview" || cur.iso === todayISO();
  }
  function renderItem(item) {
    var blocked = item.status === "blocked";
    var cls = "step";
    if (item.status === "done") cls += " is-done";
    if (blocked) cls += " is-blocked";
    if (item.conflict) cls += " is-conflict";
    var detail = blocked ? item.reason : item.line;
    var tag = item.tag ? '<span class="tag">' + esc(item.tag) + '</span>' : '';
    var reason = item.conflict ? '<span class="row-reason">Checked, but the guide says to skip this. ' + esc(item.reason) + '</span>' : '';
    var clock = "";
    var rec = storedRecord();
    if (!blocked && rec && rec.timers && rec.timers[item.id]) {
      clock = '<span class="clock" data-clock="' + esc(item.id) + '"></span>';
    }
    var check = blocked
      ? '<span class="check is-locked" aria-hidden="true"></span>'
      : '<button type="button" class="check" data-action="toggle-check" data-id="' + esc(item.id) + '" aria-pressed="' + (item.status === "done" ? "true" : "false") + '" aria-label="' + esc((item.status === "done" ? "Uncheck " : "Mark done ") + item.name) + '"></button>';
    return '<div class="' + cls + '">' + check
      + '<button type="button" class="step-open" data-action="open-tutorial" data-id="' + esc(item.id) + '">'
      + tag + '<span class="name">' + esc(item.name) + '</span><span class="detail">' + esc(detail) + '</span>' + reason + clock
      + '</button></div>';
  }

  function renderTomorrow(cur) {
    var plan;
    var when;
    var because;
    if (cur.mode === "dated") {
      var info = R.describeTomorrow(state.startDate, cur.iso, cur.rec, state.differinEnabled);
      if (!info || !info.built || !info.built.plan) {
        return '<section class="tomorrow"><h2>Tomorrow</h2><p>The routine has not started yet.</p></section>';
      }
      plan = info.built.plan;
      when = R.formatFull(info.iso) + " · Week " + info.built.weekNumber;
      because = info.because;
    } else {
      plan = previewTomorrowPlan();
      when = "Preview, " + plan.weekdayName;
      because = R.becauseOfToday(cur.rec);
    }
    return '<section class="tomorrow"><h2>Tomorrow</h2><p class="hint">' + esc(when) + '</p>'
      + '<h3>Planned</h3>' + groupList(plan, true)
      + '<h3>Not allowed</h3>' + groupList(plan, false)
      + (because.length ? '<h3>Because of today</h3><ul>' + because.map(function (line) { return '<li>' + esc(line) + '</li>'; }).join("") + '</ul>' : '')
      + '</section>';
  }
  function groupList(plan, allowed) {
    function lines(items, label) {
      var picked = items.filter(function (item) {
        return allowed ? item.status !== "blocked" : item.status === "blocked";
      });
      if (!picked.length) return '<p class="hint">Nothing ' + (allowed ? "planned" : "blocked") + ' for ' + label.toLowerCase() + '.</p>';
      return '<p><strong>' + label + '</strong></p><ul class="block-list">' + picked.map(function (item) {
        var text = item.name + (item.optional && allowed ? " (optional)" : "");
        if (!allowed) text += ": " + item.reason;
        return '<li>' + esc(text) + '</li>';
      }).join("") + '</ul>';
    }
    return lines(plan.morning, "Morning") + lines(plan.night, "Night");
  }
  function previewTomorrowPlan() {
    var order = [1, 2, 3, 4, 5, 6, 0];
    var idx = order.indexOf(state.previewWeekday);
    var nextDay = order[(idx + 1) % 7];
    var phase = state.previewPhase;
    var week = state.previewWeek;
    if (state.previewWeekday === 0) {
      if (week < 4) {
        week += 1;
        phase = week;
      } else if (week === 4) {
        week = 5;
        phase = 4;
      } else {
        week = 8;
        phase = 4;
      }
      nextDay = 1;
    }
    return R.planDay({
      phase: phase,
      weekNumber: week,
      weekday: nextDay,
      checks: [],
      shavedLegs: false,
      shavedChin: false,
      irritated: false,
      differinEnabled: state.differinEnabled,
      rtExtra: 0
    });
  }

  function renderWeeks() {
    var cur = current();
    var rows = "";
    if (cur.mode === "preview") {
      [1, 2, 3, 4, 5, 6, 0].forEach(function (weekday) {
        var rec = previewDays[state.previewPhase + ":" + state.previewWeek + ":" + weekday] || R.blankDay();
        var plan = planFrom(rec, state.previewPhase, state.previewWeek, weekday);
        rows += summaryButton(String(weekday), R.WEEKDAYS[weekday], "No date", R.completion(plan), "preview-day", "weekday");
      });
      var previewBody = state.weeksPanel === "photos"
        ? renderPhotos()
        : '<section class="stack"><h2>Week summary</h2><p class="hint">Preview only. Set a start date to keep a history and progress.</p>' + rows + '</section>';
      return renderWeekNav(cur) + weekPanels() + previewBody;
    }
    var dates = weekDates(cur.weekNumber);
    dates.forEach(function (iso) {
      rows += summaryButton(iso, R.WEEKDAYS[R.weekdayIndex(iso)], R.formatMedium(iso), R.completion(planForIso(iso)), "open-date", "date");
    });
    var summary = '<section class="stack"><h2>Week summary</h2><p class="hint">Tap a day to see exactly what was checked.</p>' + rows + '</section>';
    var body = state.weeksPanel === "progress" ? renderProgress() : state.weeksPanel === "photos" ? renderPhotos() : summary;
    return renderWeekNav(cur) + weekPanels() + body;
  }
  function weekPanels() {
    var panels = [["summary", "Summary"], ["progress", "Progress"], ["photos", "Photos"]];
    return '<div class="guide-switch">' + panels.map(function (panel) {
      return '<button type="button" data-action="weeks-panel" data-panel="' + panel[0] + '" class="' + (state.weeksPanel === panel[0] ? "is-on" : "") + '">' + panel[1] + '</button>';
    }).join("") + '</div>';
  }
  function percent(done, total) {
    if (!total) return 0;
    return Math.round((done / total) * 100);
  }
  function renderProgress() {
    if (!state.startDate) return '<section class="panel stack"><h2>Progress</h2><p>Set a start date to see bars for each week.</p></section>';
    var through = todayISO();
    if (through < state.startDate) through = state.startDate;
    var report = R.buildProgress(state.startDate, state.days, state.differinEnabled, through);
    var totals = report.totals;
    var rows = report.weeks.map(function (week) {
      var morning = percent(week.morningDone, week.morningTotal);
      var night = percent(week.nightDone, week.nightTotal);
      return '<div class="chart-row"><button type="button" class="chart-label" data-action="go-week" data-week="' + week.week + '">Week ' + week.week + '</button>'
        + '<div class="chart-bars"><span class="bar"><span style="width:' + morning + '%"></span></span><span class="bar night-bar"><span style="width:' + night + '%"></span></span></div>'
        + '<span class="chart-num">' + morning + '% / ' + night + '%</span></div>';
    }).join("");
    return '<section class="stack"><h2>Progress</h2>'
      + '<p>Current streak: ' + report.currentStreak + ' day' + (report.currentStreak === 1 ? "" : "s") + '. Best streak: ' + report.bestStreak + '.</p>'
      + '<p class="hint">Each row is morning, then night.</p>'
      + rows
      + '<ul class="progress-list">'
      + '<li>BHA nights used: ' + totals.bhaUsed + ' of ' + totals.bhaScheduled + '</li>'
      + '<li>SA wash nights used: ' + totals.saUsed + ' of ' + totals.saScheduled + '</li>'
      + '<li>AmLactin nights used: ' + totals.amlUsed + ' of ' + totals.amlScheduled + '</li>'
      + '<li>Irritated days: ' + totals.irritatedDays + '</li>'
      + '<li>Shaved leg days: ' + totals.shavedLegDays + '</li>'
      + '<li>Shaved chin days: ' + totals.shavedChinDays + '</li>'
      + '<li>Past days with nothing checked: ' + totals.skippedDays + '</li>'
      + '</ul></section>';
  }
  function renderPhotoPrompt(cur) {
    if (!state.startDate || cur.mode !== "dated") return "";
    var week = cur.plan.weekNumber;
    if (state.dismissedPhotoWeeks[String(week)]) return "";
    var has = state.photoItems.some(function (photo) { return photo.weekNumber === week; });
    if (has) return "";
    return '<section class="panel stack"><h2>Take your Week ' + week + ' photos</h2>'
      + '<p>Add a photo for each area you are tracking. Photos stay on this phone in this browser. They are not uploaded.</p>'
      + '<button type="button" class="btn btn-primary" data-action="open-photos">Add photos</button>'
      + '<button type="button" class="btn btn-ghost" data-action="dismiss-photo-prompt" data-week="' + week + '">Not now</button></section>';
  }
  function photoPicker(areaId, week, label, useCamera) {
    return '<label class="btn photo-choice' + (useCamera ? " btn-primary" : "") + '">' + label
      + '<input class="photo-input" type="file" accept="image/*"' + (useCamera ? ' capture="environment"' : '')
      + ' data-action="pick-photo" data-area="' + esc(areaId) + '" data-week="' + week + '" aria-label="' + esc(label) + '"></label>';
  }
  function photoObjectUrl(blob) {
    if (!blob) return "";
    var url = URL.createObjectURL(blob);
    state.photoUrls.push(url);
    return url;
  }
  function renderPhotos() {
    var week = state.startDate ? Math.max(1, R.weekNumberOf(state.startDate, state.selectedDate || todayISO()) || 1) : Math.max(1, state.previewWeek);
    var quick = ["Face", "Chin", "Legs", "Scar"].map(function (name) {
      return '<button type="button" class="btn btn-small" data-action="quick-area" data-name="' + name + '">' + name + '</button>';
    }).join("");
    var areas = state.photoAreas.map(function (area) {
      var shots = state.photoItems.filter(function (photo) { return photo.areaId === area.id; });
      var cards = shots.map(function (photo) {
        return '<figure class="photo-card"><img src="' + photoObjectUrl(photo.blob) + '" alt="' + esc(area.name) + ' week ' + photo.weekNumber + '">'
          + '<figcaption>Week ' + photo.weekNumber + '</figcaption>'
          + '<button type="button" class="btn btn-small" data-action="delete-photo" data-id="' + esc(photo.id) + '">Delete</button></figure>';
      }).join("");
      return '<section class="panel stack"><h3>' + esc(area.name) + '</h3>'
        + '<div class="photo-actions">'
        + photoPicker(area.id, week, "Take photo", true)
        + photoPicker(area.id, week, "Choose from library", false)
        + '</div>'
        + '<div class="photo-grid">' + (cards || '<p class="hint">No photos yet.</p>') + '</div></section>';
    }).join("");
    var areaOptions = state.photoAreas.map(function (area) {
      return '<option value="' + esc(area.id) + '"' + (state.compare.areaId === area.id ? " selected" : "") + '>' + esc(area.name) + '</option>';
    }).join("");
    var compare = renderCompare(week);
    return '<section class="stack"><h2>Progress photos</h2>'
      + '<p class="privacy-note">Photos stay on this phone in this browser. They are not uploaded. Clearing Safari website data deletes them. Export a photos backup regularly.</p>'
      + (state.photoMessage ? '<p class="error">' + esc(state.photoMessage) + '</p>' : '')
      + '<form class="stack" data-action="add-area"><label class="field">New area<input name="area" type="text" maxlength="40" placeholder="Face, chin, legs, scar"></label><button class="btn" type="submit">Add area</button></form>'
      + '<div class="jump">' + quick + '</div>'
      + areas
      + '<section class="panel stack"><h3>Compare two weeks</h3>'
      + '<label class="field">Area<select data-action="compare-area">' + areaOptions + '</select></label>'
      + '<div class="split"><label class="field">Week A<input data-action="compare-week" data-which="weekA" type="number" min="1" value="' + state.compare.weekA + '"></label>'
      + '<label class="field">Week B<input data-action="compare-week" data-which="weekB" type="number" min="1" value="' + state.compare.weekB + '"></label></div>'
      + compare
      + '</section>'
      + '<button type="button" class="btn" data-action="export-photos">Export photos backup</button>'
      + '<button type="button" class="btn" data-action="pick-photo-import">Import photos backup</button>'
      + '<input id="photo-import-file" type="file" accept="application/json,.json" hidden>'
      + '<p class="hint">The routine export on Saved does not include these photos.</p></section>';
  }
  function renderCompare() {
    var areaId = state.compare.areaId || (state.photoAreas[0] && state.photoAreas[0].id) || "";
    var left = state.photoItems.filter(function (photo) { return photo.areaId === areaId && photo.weekNumber === state.compare.weekA; }).slice(-1)[0];
    var right = state.photoItems.filter(function (photo) { return photo.areaId === areaId && photo.weekNumber === state.compare.weekB; }).slice(-1)[0];
    if (!left || !right) return '<p class="hint">Pick an area and two weeks that each have a photo.</p>';
    return '<div class="compare"><img class="compare-base" src="' + photoObjectUrl(left.blob) + '" alt="Week ' + state.compare.weekA + '">'
      + '<div class="compare-top" style="width:' + state.compare.slider + '%"><img src="' + photoObjectUrl(right.blob) + '" alt="Week ' + state.compare.weekB + '"></div></div>'
      + '<label class="field">Slider<input data-action="compare-slider" type="range" min="0" max="100" value="' + state.compare.slider + '"></label>'
      + '<p class="hint">Left is week ' + state.compare.weekA + '. The overlay is week ' + state.compare.weekB + '.</p>';
  }
  function summaryButton(value, name, when, score, action, attr) {
    var pct = score.total ? Math.round((score.done / score.total) * 100) : 0;
    return '<button type="button" class="summary-row" data-action="' + action + '" data-' + attr + '="' + esc(value) + '">'
      + '<strong>' + esc(name) + '</strong><span>' + esc(when) + ' · ' + score.done + '/' + score.total + '</span>'
      + '<span class="bar"><span style="width:' + pct + '%"></span></span></button>';
  }

  function renderGuide() {
    var tabs = [["mix", "Do not mix"], ["map", "Body map"], ["stop", "When to stop"]];
    var switcher = '<div class="guide-switch">' + tabs.map(function (tab) {
      return '<button type="button" data-action="guide-tab" data-tab="' + tab[0] + '" class="' + (state.guideTab === tab[0] ? "is-on" : "") + '">' + tab[1] + '</button>';
    }).join("") + '</div>';
    return switcher + (state.guideTab === "mix" ? renderMix() : state.guideTab === "map" ? renderMap() : renderStop());
  }
  function renderMix() {
    var ground = '<section class="panel stack"><h2>Ground rules</h2><ul>'
      + R.GUIDE.ground.map(function (line) { return '<li>' + esc(line) + '</li>'; }).join("") + '</ul></section>';
    var rules = R.GUIDE.mix.map(function (rule) {
      return '<article class="rule"><h3>' + esc(rule.combo) + '</h3><p>' + esc(rule.rule) + '</p><p class="why">' + esc(rule.why) + '</p></article>';
    }).join("");
    return ground + rules;
  }
  function renderMap() {
    var cards = R.GUIDE.map.map(function (area) {
      return '<article class="map-card"><h3>' + esc(area.area) + '</h3>'
        + '<p><strong>Morning.</strong> ' + esc(area.morning) + '</p>'
        + '<p><strong>Night.</strong> ' + esc(area.night) + '</p>'
        + '<p><strong>Keep away.</strong> ' + esc(area.avoid) + '</p></article>';
    }).join("");
    var tattoo = '<section class="panel stack"><h2>Tattoo arm</h2><div class="split"><div><h3>Fine on the tattoo arm</h3><ul>'
      + R.GUIDE.tattoo.fine.map(function (line) { return '<li>' + esc(line) + '</li>'; }).join("")
      + '</ul></div><div><h3>Keep off the tattoo arm</h3><ul>'
      + R.GUIDE.tattoo.off.map(function (line) { return '<li>' + esc(line) + '</li>'; }).join("")
      + '</ul></div></div><ul>'
      + R.GUIDE.tattoo.notes.map(function (line) { return '<li>' + esc(line) + '</li>'; }).join("")
      + '</ul></section>';
    var shave = '<section class="panel stack"><h2>Shaving days</h2><ul>'
      + R.GUIDE.shaving.map(function (line) { return '<li>' + esc(line) + '</li>'; }).join("") + '</ul></section>';
    return cards + tattoo + shave;
  }
  function renderStop() {
    var doc = R.GUIDE.doctor;
    return '<section class="panel stack"><h2>When to stop</h2><p>' + esc(doc.lead) + '</p><ul>'
      + doc.stops.map(function (line) { return '<li>' + esc(line) + '</li>'; }).join("")
      + '</ul><h3>See a doctor or dermatologist if</h3><ul>'
      + doc.see.map(function (line) { return '<li>' + esc(line) + '</li>'; }).join("")
      + '</ul><p>' + esc(doc.extra) + '</p></section>';
  }

  function renderSaved() {
    var dayCount = Object.keys(state.days).length;
    var html = '<section class="panel stack"><h2>Saved on this device</h2>'
      + '<p>Checks, toggles, and your start date stay in this browser on this device. They are not uploaded. If you clear the browser, switch browsers, or lose the phone, the history is gone unless you exported a backup.</p>'
      + '<p class="hint">' + dayCount + ' day' + (dayCount === 1 ? "" : "s") + ' stored here.</p>'
      + startForm();
    if (state.pendingStart) {
      html += '<div class="confirm"><p>Change the start date to ' + esc(R.formatFull(state.pendingStart)) + '? Dates on the plan will move. Checks stay on the calendar days you already logged.</p>'
        + '<button type="button" class="btn btn-primary" data-action="confirm-start">Change start date</button>'
        + '<button type="button" class="btn btn-ghost" data-action="cancel-start">Cancel</button></div>';
    }
    html += '</section>';
    html += '<section class="panel stack"><h2>Optional Differin</h2>'
      + toggleDifferin()
      + '<p class="hint">Differin stays hidden until you turn this on. Use it only after 4 weeks of the full routine (week 8 here), on Tuesday and Thursday. It replaces the night serum. Never the same night as BHA. Do not use it if you are pregnant or trying to conceive unless a doctor says it is okay.</p></section>';
    html += '<section class="panel stack"><h2>Backup</h2>'
      + '<p class="hint">Checks export does not include progress photos. Use Export photos backup for those.</p>'
      + '<button type="button" class="btn btn-primary" data-action="export-json">Export JSON</button>'
      + '<button type="button" class="btn" data-action="export-csv">Export CSV</button>'
      + '<button type="button" class="btn" data-action="pick-import">Import JSON</button>'
      + '<input id="import-file" type="file" accept="application/json,.json" hidden>'
      + (state.importError ? '<p class="error">' + esc(state.importError) + '</p>' : '');
    if (state.pendingImport) {
      var pendingDays = Object.keys(state.pendingImport.days).length;
      html += '<div class="confirm"><h2>Replace data on this device?</h2>'
        + '<p>Start date in the file: ' + esc(state.pendingImport.startDate ? R.formatFull(state.pendingImport.startDate) : "none") + '.</p>'
        + '<p>Days in the file: ' + pendingDays + '.</p>'
        + '<button type="button" class="btn btn-primary" data-action="confirm-import">Replace saved data</button>'
        + '<button type="button" class="btn btn-ghost" data-action="cancel-import">Cancel</button></div>';
    }
    html += '</section>';
    html += '<section class="panel stack"><h2>Add to iPhone Home Screen</h2><ol>'
      + '<li>Open this site in Safari.</li>'
      + '<li>Tap Share.</li>'
      + '<li>Tap Add to Home Screen, then Add.</li>'
      + '</ol><p class="hint">The icon opens full screen. After one online visit, the routine can open offline.</p></section>';
    return html;
  }
  function toggleDifferin() {
    return '<button type="button" class="switch" data-action="toggle-differin" aria-pressed="' + (state.differinEnabled ? "true" : "false") + '">'
      + '<span class="knob-track" aria-hidden="true"><i></i></span><span>Use optional Differin</span></button>';
  }

  function renderTabs() {
    var tabs = [
      ["today", "Today", icon("today")],
      ["weeks", "Weeks", icon("weeks")],
      ["guide", "Guide", icon("guide")],
      ["saved", "Saved", icon("saved")]
    ];
    return '<nav class="tabbar">' + tabs.map(function (tab) {
      return '<button type="button" class="tab' + (state.tab === tab[0] ? " is-on" : "") + '" data-action="tab" data-tab="' + tab[0] + '">'
        + tab[2] + '<span>' + tab[1] + '</span></button>';
    }).join("") + '</nav>';
  }
  function icon(name) {
    var paths = {
      today: '<circle cx="12" cy="12" r="7"/>',
      weeks: '<path d="M4 19V6M10 19V10M16 19V13M22 19V8"/>',
      guide: '<path d="M6 4h9a3 3 0 0 1 3 3v13H8a2 2 0 0 0-2 2z"/>',
      saved: '<path d="M6 4h12v16H6zM9 4v5h6V4"/>'
    };
    return '<svg class="tab-icon" viewBox="0 0 24 24" aria-hidden="true">' + paths[name] + '</svg>';
  }

  function findOpenItem(id) {
    var cur = current();
    return R.findItem(cur.plan, id);
  }

  function renderTutorial() {
    var item = findOpenItem(state.tutorialId);
    if (!item) return "";
    var product = R.PRODUCTS[item.productId];
    var timerSpec = item.wait || product.inStepTimer || null;
    var timerId = item.wait ? item.id : (item.id + ":step");
    var persist = item.wait ? "1" : "0";
    var canCheck = item.status === "ready";
    var timerButton = timerSpec
      ? '<button type="button" class="btn" data-action="start-timer" data-id="' + esc(timerId) + '" data-persist="' + persist + '" data-min="' + timerSpec.minSec + '" data-max="' + timerSpec.maxSec + '" data-label="' + esc(timerSpec.label) + '" data-until="' + esc(timerSpec.until || "") + '">Start ' + esc(timerSpec.label) + ' timer</button><p class="clock" data-clock="' + esc(timerId) + '"></p>'
      : "";
    return sheet("How to apply", ''
      + '<p class="kicker">How to apply</p>'
      + '<h2 id="sheet-title">' + esc(product.name) + '</h2>'
      + (product.formerly ? '<p class="hint">' + esc(product.formerly) + '</p>' : '')
      + '<span class="finish-pill">' + esc(product.finish) + '</span>'
      + '<p>' + esc(item.line || product.amountLabel) + '</p>'
      + videoHTML(item.productId)
      + timerButton
      + '<p><strong>' + esc(product.motionLabel) + '</strong></p>'
      + '<div class="where"><div><h3>Where it goes</h3><ul>' + list(product.use) + '</ul></div>'
      + '<div><h3>Keep it off</h3><ul>' + list(product.avoidText) + '</ul></div></div>'
      + '<h3>Steps</h3><ol class="steps">' + list(product.steps) + '</ol>'
      + '<h3>Cautions</h3><ul>' + list(product.cautions) + '</ul>',
      (canCheck ? '<button type="button" class="btn btn-primary" data-action="tutorial-done" data-id="' + esc(item.id) + '">Mark done</button>' : '')
      + '<button type="button" class="btn btn-ghost" data-action="close-sheet">Close</button>');
  }
  function list(items) {
    return (items || []).map(function (line) { return '<li>' + esc(line) + '</li>'; }).join("");
  }

  function renderGuided() {
    var cur = current();
    var session = state.guided.session;
    var steps = guidedSteps(cur.plan, session);
    if (!steps.length) return "";
    if (state.guided.done) {
      return sheet("Routine step", ''
        + (state.banner ? renderBanner() : '')
        + '<h2 id="sheet-title">' + (session === "am" ? "Morning" : "Night") + ' walk-through finished</h2>'
        + '<p>You can close this and check anything still open on the list.</p>',
        '<button type="button" class="btn btn-primary" data-action="close-sheet">Close</button>');
    }
    var item = null;
    steps.forEach(function (candidate) {
      if (candidate.id === state.guided.itemId) item = candidate;
    });
    if (!item) item = steps[0];
    var index = 0;
    steps.forEach(function (candidate, i) { if (candidate.id === item.id) index = i; });
    var product = R.PRODUCTS[item.productId];
    var skipped = (session === "am" ? cur.plan.morning : cur.plan.night).filter(function (candidate) {
      return candidate.status === "blocked";
    }).slice(0, 4);
    var skipHTML = "";
    if (index === 0 && skipped.length) {
      skipHTML = '<div class="warning info"><p><strong>Skipping these today</strong></p><ul>'
        + skipped.map(function (candidate) {
          return '<li>' + esc(candidate.name) + ': ' + esc(candidate.reason) + '</li>';
        }).join("") + '</ul></div>';
    }
    var actions = '<button type="button" class="btn btn-ghost" data-action="guided-back">Back</button>';
    if (item.status === "ready") {
      actions += '<button type="button" class="btn btn-primary" data-action="guided-done" data-id="' + esc(item.id) + '">Mark done</button>';
    } else {
      actions += '<button type="button" class="btn btn-primary" data-action="guided-next">Next</button>';
    }
    if (item.optional) actions += '<button type="button" class="btn btn-ghost" data-action="guided-next">Skip</button>';
    actions += '<button type="button" class="btn btn-ghost" data-action="close-sheet">Close</button>';
    return sheet("Routine step", ''
      + (state.banner ? renderBanner() : '')
      + skipHTML
      + '<p class="kicker">Step ' + (index + 1) + ' of ' + steps.length + '</p>'
      + '<h2 id="sheet-title">' + esc(item.name) + '</h2>'
      + (item.tag ? '<span class="tag">' + esc(item.tag) + '</span>' : '')
      + '<p>' + esc(item.line) + '</p>'
      + videoHTML(item.productId)
      + '<p>' + esc(product.motionLabel) + '</p>'
      + '<button type="button" class="btn" data-action="open-tutorial" data-id="' + esc(item.id) + '">Full how-to</button>',
      actions);
  }
  function guidedSteps(plan, session) {
    return (session === "am" ? plan.morning : plan.night).filter(function (item) {
      return !item.virtual && item.status !== "blocked";
    });
  }
  function sheet(label, body, actions) {
    return '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(label) + '"><div class="sheet-card">'
      + '<div class="sheet-body">' + body + '</div><div class="sheet-actions">' + actions + '</div></div></div>';
  }

  function videoHTML(productId) {
    if (!R.PRODUCTS[productId]) return "";
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var playLabel = reduce ? "Play" : "Pause";
    return '<div class="player"><video class="tutorial-video" poster="assets/videos/' + productId + '.jpg" aria-label="' + esc(R.PRODUCTS[productId].name) + ' tutorial" playsinline webkit-playsinline muted preload="metadata"' + (reduce ? "" : " autoplay loop") + '>'
      + '<source src="assets/videos/' + productId + '.mp4" type="video/mp4"></video>'
      + '<div class="player-controls">'
      + '<button type="button" class="btn btn-small btn-sound" data-action="video-unmute">Tap for sound</button>'
      + '<button type="button" class="btn btn-small" data-action="video-toggle">' + playLabel + '</button>'
      + '<button type="button" class="btn btn-small" data-action="video-replay" hidden>Replay</button>'
      + '</div></div>';
  }
  function initVideos() {
    document.querySelectorAll("video.tutorial-video").forEach(function (video) {
      video.addEventListener("ended", function () {
        var player = video.closest(".player");
        var toggle = player && player.querySelector("[data-action='video-toggle']");
        var replay = player && player.querySelector("[data-action='video-replay']");
        if (toggle) toggle.textContent = "Play";
        if (replay) replay.hidden = false;
      });
    });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.querySelectorAll("video.tutorial-video").forEach(function (video) {
      var pending = video.play();
      if (pending && pending.catch) pending.catch(function () {});
    });
  }
  function stageHTML(product, override) {
    var hot = override && override.hot ? override.hot : product.hot;
    var avoid = override && override.avoid ? override.avoid : product.avoid;
    return '<div class="stage">' + diagramSVG(product.diagram, hot, avoid, product.motion)
      + '<div class="amount-wrap"><p class="amount-caption">Amount</p>' + amountHTML(product.amountKey)
      + '<p class="amount-caption">' + esc(product.amountLabel) + '</p></div></div>'
      + '<p class="hint">Shaded areas are the target. Darker red areas stay clear. The arrows show the motion.</p>';
  }
  function amountHTML(key) {
    var known = { coin: 1, pump: 1, almond: 1, fingers: 1, thin: 1, layer: 1, round: 1, cherry: 1, tsp: 1, pea: 1, bead: 1 };
    if (!known[key]) key = "thin";
    if (key === "fingers") return '<div class="amount-demo amount-fingers" aria-hidden="true"><span></span><span></span></div>';
    return '<div class="amount-demo amount-' + key + '" aria-hidden="true"><span></span></div>';
  }
  function zoneClass(name, hot, avoid) {
    var cls = "zone";
    if (name === "jaw") cls += " jaw-line";
    if (name === "scars") cls += " scar-mark";
    if (hot.indexOf(name) !== -1) cls += " hot";
    else if (avoid.indexOf(name) !== -1) cls += " avoid";
    return cls;
  }
  function diagramSVG(kind, hot, avoid, motion) {
    if (kind === "lips") return lipsSVG(hot, avoid, motion);
    if (kind === "body") return bodySVG(hot, avoid, motion);
    return faceSVG(hot, avoid, motion);
  }
  function faceSVG(hot, avoid, motion) {
    function z(name, shape) { return shape.replace(/CLASS/g, zoneClass(name, hot, avoid)); }
    var lowerHot = hot.indexOf("chin") !== -1 || hot.indexOf("jaw") !== -1;
    var lowerAvoid = !lowerHot && (avoid.indexOf("chin") !== -1 || avoid.indexOf("jaw") !== -1);
    var lowerClass = "zone lower-face" + (lowerHot ? " hot" : lowerAvoid ? " avoid" : "");
    return '<svg class="diagram" viewBox="0 0 240 320" role="img" aria-label="Face diagram showing where to apply the product">'
      + '<ellipse cx="46" cy="146" rx="14" ry="22" class="skin"/>'
      + '<ellipse cx="194" cy="146" rx="14" ry="22" class="skin"/>'
      + '<path d="M98 198 h44 v40 a22 22 0 0 1-44 0z" class="skin"/>'
      + '<ellipse cx="120" cy="124" rx="72" ry="86" class="skin"/>'
      + z("ears", '<ellipse class="CLASS" cx="46" cy="146" rx="10" ry="16"/><ellipse class="CLASS" cx="194" cy="146" rx="10" ry="16"/>')
      + z("neck", '<ellipse class="CLASS" cx="120" cy="224" rx="18" ry="22"/>')
      + z("forehead", '<ellipse class="CLASS" cx="120" cy="78" rx="40" ry="22"/>')
      + z("cheeks", '<ellipse class="CLASS" cx="82" cy="132" rx="18" ry="14"/><ellipse class="CLASS" cx="158" cy="132" rx="18" ry="14"/>')
      + z("nose", '<ellipse class="CLASS" cx="120" cy="128" rx="8" ry="14"/>')
      + '<rect class="' + lowerClass + '" x="90" y="168" width="60" height="36" rx="16"/>'
      + z("eyes", '<circle class="CLASS" cx="96" cy="112" r="7"/><circle class="CLASS" cx="144" cy="112" r="7"/>')
      + z("lips", '<ellipse class="CLASS" cx="120" cy="156" rx="12" ry="5"/>')
      + arrows(motion, "face")
      + '</svg>';
  }
  function lipsSVG(hot, avoid) {
    return '<svg class="diagram" viewBox="0 0 240 180" role="img" aria-label="Lips diagram">'
      + '<ellipse cx="120" cy="90" rx="78" ry="46" class="skin"/>'
      + '<path class="' + zoneClass("lips", hot, avoid) + '" d="M68 92 Q120 58 172 92 Q120 124 68 92 Z"/>'
      + '<path class="arrow-path" d="M78 96 H158"/><path class="arrow-head" d="M150 88 L166 96 L150 104"/>'
      + '</svg>';
  }
  function bodySVG(hot, avoid, motion) {
    function z(name, shape) { return shape.replace(/CLASS/g, zoneClass(name, hot, avoid)); }
    return '<svg class="diagram" viewBox="0 0 260 460" role="img" aria-label="Body diagram showing where to apply the product">'
      + '<ellipse cx="130" cy="36" rx="22" ry="24" class="skin"/>'
      + '<rect x="34" y="78" width="40" height="130" rx="18" class="skin"/>'
      + '<rect x="186" y="78" width="40" height="130" rx="18" class="skin"/>'
      + '<rect x="78" y="68" width="104" height="160" rx="28" class="skin"/>'
      + '<rect x="82" y="220" width="42" height="100" rx="16" class="skin"/>'
      + '<rect x="136" y="220" width="42" height="100" rx="16" class="skin"/>'
      + '<rect x="86" y="318" width="34" height="110" rx="16" class="skin"/>'
      + '<rect x="140" y="318" width="34" height="110" rx="16" class="skin"/>'
      + z("tattoo", '<rect class="CLASS" x="38" y="84" width="32" height="112" rx="14"/>')
      + z("chest", '<rect class="CLASS" x="96" y="84" width="68" height="42" rx="12"/>')
      + z("breasts", '<circle class="CLASS" cx="112" cy="108" r="12"/><circle class="CLASS" cx="148" cy="108" r="12"/>')
      + z("abdomen", '<rect class="CLASS" x="98" y="140" width="64" height="62" rx="12"/>')
      + z("scars", '<path class="CLASS" d="M112 156 h16 M124 170 h18 M116 186 h14"/>')
      + z("thighs", '<rect class="CLASS" x="86" y="228" width="34" height="84" rx="12"/><rect class="CLASS" x="140" y="228" width="34" height="84" rx="12"/>')
      + z("shins", '<rect class="CLASS" x="90" y="326" width="26" height="90" rx="12"/><rect class="CLASS" x="144" y="326" width="26" height="90" rx="12"/>')
      + '<text x="18" y="224" fill="#4d5c55" font-size="11" font-family="sans-serif">tattoo arm</text>'
      + arrows(motion, "body")
      + '</svg>';
  }
  function arrows(motion, kind) {
    if (kind === "body") {
      if (motion === "lather") return '<path class="arrow-path" d="M108 104 a12 12 0 1 0 0.1 0"/><path class="arrow-path" d="M103 270 a14 14 0 1 0 0.1 0"/>';
      if (motion === "coat") return '<circle cx="130" cy="168" r="7" class="arrow-head"/>';
      return '<path class="arrow-path" d="M103 236 V300"/><path class="arrow-path" d="M157 236 V300"/><path class="arrow-head" d="M95 290 L103 306 L111 290"/><path class="arrow-head" d="M149 290 L157 306 L165 290"/>';
    }
    if (motion === "swipe") return '<path class="arrow-path" d="M96 186 H148"/><path class="arrow-head" d="M140 178 L156 186 L140 194"/>';
    if (motion === "smooth") return '<path class="arrow-path" d="M90 70 C92 120 96 150 108 190"/><path class="arrow-path" d="M150 70 C148 120 144 150 132 190"/>';
    if (motion === "pat") return '<path class="arrow-path" d="M78 132 V168"/><path class="arrow-path" d="M162 132 V168"/><path class="arrow-head" d="M70 158 L78 174 L86 158"/><path class="arrow-head" d="M154 158 L162 174 L170 158"/>';
    if (motion === "massage") return '<path class="arrow-path" d="M70 140 C70 118 100 118 100 140 C100 162 70 162 70 140"/>';
    if (motion === "glide") return "";
    return '<path class="arrow-path" d="M120 90 V190"/><path class="arrow-head" d="M112 180 L120 196 L128 180"/>';
  }

  function timerFor(id) {
    if (liveTimers[id]) return liveTimers[id];
    var rec = storedRecord();
    if (rec && rec.timers && rec.timers[id]) return rec.timers[id];
    return null;
  }
  function formatClock(seconds) {
    var sec = Math.ceil(seconds);
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }
  function clockText(timer) {
    var elapsed = (Date.now() - timer.startedAt) / 1000;
    var maxLeft = Math.max(0, timer.maxSec - elapsed);
    var minLeft = Math.max(0, timer.minSec - elapsed);
    var until = timer.until ? " before " + timer.until : "";
    if (maxLeft <= 0) return "Wait finished" + until + ".";
    if (minLeft <= 0) return "Minimum wait reached" + until + ". " + formatClock(maxLeft) + " left if you want the full " + timer.label + ".";
    return "Wait " + timer.label + until + ". " + formatClock(maxLeft) + " left. You can move on after " + formatClock(minLeft) + ".";
  }
  function paintClocks() {
    document.querySelectorAll("[data-clock]").forEach(function (node) {
      var timer = timerFor(node.getAttribute("data-clock"));
      if (!timer) return;
      node.textContent = clockText(timer);
    });
  }
  setInterval(paintClocks, 1000);

  function setBannerFromReview(review, cleared) {
    if (!review) {
      state.banner = null;
      return;
    }
    if (cleared) {
      state.banner = { title: review.name + " unchecked.", waitId: "", waitNote: "", nextText: "", hints: [] };
      return;
    }
    var nextText = review.nextName
      ? "Next you can do: " + review.nextName + "."
      : "That is the last open step for now.";
    state.banner = {
      title: review.name + " saved.",
      waitId: review.wait ? state.lastCheckedId : "",
      waitNote: review.wait ? "Wait " + review.wait.label + " before " + review.wait.until + "." : "",
      nextText: nextText,
      hints: review.hints
    };
  }

  function toggleCheck(id) {
    var cur = current();
    var item = R.findItem(cur.plan, id);
    if (!item || item.virtual || item.status === "blocked") return;
    var rec = writeRecord();
    var had = rec.checks.indexOf(id) !== -1;
    if (had) rec.checks = rec.checks.filter(function (existing) { return existing !== id; });
    else rec.checks.push(id);
    if (had && id === "am-body") rec.bodyExtra = 0;
    if (!had && item.wait) {
      rec.timers[id] = {
        startedAt: Date.now(),
        minSec: item.wait.minSec,
        maxSec: item.wait.maxSec,
        label: item.wait.label,
        until: item.wait.until || ""
      };
    }
    state.lastCheckedId = id;
    var nextPlan = planFrom(rec, cur.plan.phase, cur.plan.weekNumber, cur.plan.weekday);
    if (cur.mode === "dated") {
      nextPlan = R.planForDate(state.startDate, cur.iso, rec, state.differinEnabled).plan;
    }
    setBannerFromReview(R.reviewAfterCheck(id, nextPlan), had);
    if (state.guided && state.guided.session) advanceGuided(nextPlan, id, had);
    save();
    keepScroll = true;
    render();
  }
  function advanceGuided(plan, id, had) {
    if (had) return;
    var steps = guidedSteps(plan, state.guided.session);
    var index = -1;
    steps.forEach(function (item, i) { if (item.id === id) index = i; });
    var next = null;
    steps.slice(index + 1).forEach(function (item) {
      if (!next && item.status === "ready") next = item;
    });
    if (next) state.guided = { session: state.guided.session, itemId: next.id };
    else state.guided = { session: state.guided.session, done: true };
  }

  function setFlag(flag, on) {
    var rec = writeRecord();
    rec[flag] = on;
    var names = [];
    if (on) {
      var cur = current();
      var ids = R.checksToClear(cur.plan, flag);
      var drop = {};
      ids.forEach(function (id) { drop[id] = true; });
      R.allItems(cur.plan).forEach(function (item) {
        if (drop[item.id]) names.push(item.name);
      });
      if (ids.length) rec.checks = rec.checks.filter(function (id) { return !drop[id]; });
    }
    if (names.length) {
      state.banner = {
        title: "Unchecked while the toggle is on",
        waitId: "",
        waitNote: "",
        nextText: names.join(", "),
        hints: ["Add products back one at a time when skin is calm."]
      };
    } else if (on && flag === "irritated") {
      state.banner = { title: "Gentle basics only", waitId: "", waitNote: "", nextText: "Acids and serum are paused until you turn this off.", hints: [] };
    }
    save();
    keepScroll = true;
    render();
  }

  function applyStart(iso) {
    state.startDate = iso;
    state.pendingStart = null;
    state.formError = "";
    var today = todayISO();
    state.selectedDate = today < iso ? iso : today;
    state.tab = "today";
    previewDays = {};
    save();
    keepScroll = false;
    render();
  }
  function commitStart(iso) {
    if (!iso || R.addDays(iso, 0) !== iso) {
      state.formError = "Choose a valid start date.";
      keepScroll = true;
      render();
      return;
    }
    state.formError = "";
    if (state.startDate && state.startDate !== iso) {
      state.pendingStart = iso;
      keepScroll = true;
      render();
      return;
    }
    applyStart(iso);
  }
  function goWeek(week) {
    if (!state.startDate) return;
    if (week < 1) week = 1;
    if (week > maxWeek()) week = maxWeek();
    var dates = weekDates(week);
    var today = todayISO();
    state.selectedDate = dates.indexOf(today) !== -1 ? today : dates[0];
    state.banner = null;
    keepScroll = false;
    render();
  }
  function shiftPreview(delta) {
    var week = state.previewWeek + delta;
    if (week < 1) week = 1;
    if (week > maxWeek()) week = maxWeek();
    state.previewWeek = week;
    state.previewPhase = Math.min(4, week);
    state.banner = null;
    keepScroll = false;
    render();
  }
  function download(filename, text, type) {
    var blob = new Blob([text], { type: type });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }
  function startGuided(session) {
    var cur = current();
    var steps = guidedSteps(cur.plan, session);
    if (!steps.length) return;
    var stats = requiredStats(session === "am" ? cur.plan.morning : cur.plan.night);
    var pick = steps[0];
    if (stats.done < stats.total) {
      steps.forEach(function (item) {
        if (pick.status !== "ready" && item.status === "ready") pick = item;
      });
    }
    state.guided = { session: session, itemId: pick.id };
    state.banner = null;
    focusSheet = true;
    keepScroll = true;
    render();
  }

  function showPhotoError(err) {
    state.photoMessage = (err && err.message) ? err.message : "Could not save that photo.";
    keepScroll = true;
    render();
  }
  function refreshPhotos() {
    return window.PhotoStore.loadAll().then(function (data) {
      state.photoAreas = data.areas;
      state.photoItems = data.photos;
      if (!state.compare.areaId && data.areas[0]) state.compare.areaId = data.areas[0].id;
      state.photoMessage = "";
      keepScroll = true;
      render();
    });
  }
  function addPhotoArea(name) {
    var clean = window.PhotoStore.cleanAreaName(name);
    if (!clean) {
      state.photoMessage = "Give the area a short name.";
      keepScroll = true;
      render();
      return;
    }
    var exists = state.photoAreas.some(function (area) { return area.name.toLowerCase() === clean.toLowerCase(); });
    if (exists) {
      state.photoMessage = "That area is already here.";
      keepScroll = true;
      render();
      return;
    }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    window.PhotoStore.saveArea({ id: "area-" + Date.now(), name: clean }).then(refreshPhotos).catch(showPhotoError);
  }
  function paintPhoto(source, width, height, resolve, reject) {
    var maxSide = 1600;
    var scale = Math.min(1, maxSide / Math.max(width || 1, height || 1));
    var canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round((width || 1) * scale));
    canvas.height = Math.max(1, Math.round((height || 1) * scale));
    var ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("Could not save that photo. Try a smaller image."));
      return;
    }
    try {
      ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    } catch (err) {
      reject(new Error("Could not save that photo. Try a smaller image."));
      return;
    }
    canvas.toBlob(function (blob) {
      if (!blob) reject(new Error("Could not save that photo. Try a smaller image."));
      else resolve(blob);
    }, "image/jpeg", 0.85);
  }
  function fileToJpeg(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        paintPhoto(img, img.width, img.height, resolve, reject);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        if (typeof createImageBitmap !== "function") {
          reject(new Error("Could not read that photo. Try Choose from library, or take a new photo."));
          return;
        }
        createImageBitmap(file).then(function (bitmap) {
          paintPhoto(bitmap, bitmap.width, bitmap.height, resolve, reject);
          bitmap.close && bitmap.close();
        }).catch(function () {
          reject(new Error("Could not read that photo. Try Choose from library, or take a new photo."));
        });
      };
      img.src = url;
    });
  }
  function savePhotoFile(file, areaId, week) {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    fileToJpeg(file).then(function (blob) {
      return window.PhotoStore.savePhoto({
        id: "photo-" + Date.now(),
        areaId: areaId,
        weekNumber: week,
        createdAt: new Date().toISOString(),
        blob: blob
      });
    }).then(refreshPhotos).catch(showPhotoError);
  }
  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        var text = String(reader.result || "");
        var split = text.indexOf(",");
        resolve(split >= 0 ? text.slice(split + 1) : text);
      };
      reader.onerror = function () { reject(reader.error); };
      reader.readAsDataURL(blob);
    });
  }
  function exportPhotoBackup() {
    Promise.all(state.photoItems.map(function (photo) {
      return blobToBase64(photo.blob).then(function (dataBase64) {
        return { id: photo.id, areaId: photo.areaId, weekNumber: photo.weekNumber, createdAt: photo.createdAt, dataBase64: dataBase64 };
      });
    })).then(function (photos) {
      download("skincare-photos-backup.json", JSON.stringify(window.PhotoStore.buildPhotoBackup(state.photoAreas, photos)), "application/json");
    }).catch(showPhotoError);
  }
  function importPhotoFile(file) {
    var reader = new FileReader();
    reader.onload = function () {
      var data;
      try { data = JSON.parse(String(reader.result || "")); }
      catch (err) { showPhotoError(new Error("That file is not valid JSON.")); return; }
      var parsed = window.PhotoStore.parsePhotoBackup(data);
      if (!parsed.ok) { showPhotoError(new Error(parsed.error)); return; }
      var photos = parsed.photos.map(function (photo) {
        return {
          id: photo.id,
          areaId: photo.areaId,
          weekNumber: photo.weekNumber,
          createdAt: photo.createdAt,
          blob: window.PhotoStore.base64ToBlob(photo.dataBase64, photo.mime)
        };
      });
      window.PhotoStore.replaceAll(parsed.areas, photos).then(refreshPhotos).catch(showPhotoError);
    };
    reader.readAsText(file);
  }

  document.addEventListener("click", function (event) {
    if (event.target && event.target.tagName === "INPUT" && event.target.type === "file") return;
    var node = event.target.closest("[data-action]");
    if (!node) return;
    var action = node.getAttribute("data-action");
    if (action === "video-toggle" || action === "video-replay" || action === "video-unmute") {
      var player = node.closest(".player");
      var video = player && player.querySelector("video");
      if (!video) return;
      var toggleBtn = player.querySelector("[data-action='video-toggle']");
      var replayBtn = player.querySelector("[data-action='video-replay']");
      function startPlayback() {
        var pending = video.play();
        if (pending && pending.catch) pending.catch(function () {});
        if (toggleBtn) toggleBtn.textContent = "Pause";
      }
      if (action === "video-unmute") {
        video.muted = false;
        video.loop = false;
        video.removeAttribute("loop");
        node.hidden = true;
        if (replayBtn) replayBtn.hidden = false;
        startPlayback();
      } else if (action === "video-replay") {
        video.currentTime = 0;
        if (!video.muted) video.loop = false;
        startPlayback();
      } else if (video.paused) {
        startPlayback();
      } else {
        video.pause();
        if (toggleBtn) toggleBtn.textContent = "Play";
      }
      return;
    }
    if (action === "toggle-check") toggleCheck(node.getAttribute("data-id"));
    else if (action === "open-tutorial") {
      state.tutorialId = node.getAttribute("data-id");
      focusSheet = true;
      keepScroll = true;
      render();
    } else if (action === "close-sheet") {
      state.tutorialId = null;
      state.guided = null;
      keepScroll = true;
      render();
    } else if (action === "toggle-flag") setFlag(node.getAttribute("data-flag"), node.getAttribute("aria-pressed") !== "true");
    else if (action === "toggle-differin") {
      state.differinEnabled = !state.differinEnabled;
      save();
      keepScroll = true;
      render();
    } else if (action === "tab") {
      state.tab = node.getAttribute("data-tab");
      state.tutorialId = null;
      state.guided = null;
      keepScroll = false;
      render();
    } else if (action === "guide-tab") {
      state.guideTab = node.getAttribute("data-tab");
      keepScroll = true;
      render();
    } else if (action === "toggle-denied") {
      state.showDenied = !state.showDenied;
      keepScroll = true;
      render();
    } else if (action === "dismiss-banner") {
      state.banner = null;
      keepScroll = true;
      render();
    } else if (action === "start-guided") startGuided(node.getAttribute("data-session"));
    else if (action === "guided-done") toggleCheck(node.getAttribute("data-id"));
    else if (action === "guided-next" || action === "guided-back") {
      var cur = current();
      var steps = guidedSteps(cur.plan, state.guided.session);
      var index = 0;
      steps.forEach(function (item, i) { if (item.id === state.guided.itemId) index = i; });
      if (action === "guided-back") {
        index = Math.max(0, index - 1);
        state.guided.itemId = steps[index].id;
        state.guided.done = false;
      } else if (index >= steps.length - 1) {
        state.guided.done = true;
      } else {
        state.guided.itemId = steps[index + 1].id;
        state.guided.done = false;
      }
      keepScroll = true;
      render();
    } else if (action === "tutorial-done") {
      var id = node.getAttribute("data-id");
      state.tutorialId = null;
      toggleCheck(id);
    } else if (action === "open-date") {
      state.tab = "today";
      state.selectedDate = node.getAttribute("data-date");
      state.banner = null;
      keepScroll = false;
      render();
    } else if (action === "preview-day") {
      state.tab = "today";
      state.previewWeekday = Number(node.getAttribute("data-weekday"));
      state.banner = null;
      keepScroll = false;
      render();
    } else if (action === "preview-week") {
      state.previewPhase = Number(node.getAttribute("data-phase"));
      state.previewWeek = Number(node.getAttribute("data-week"));
      state.banner = null;
      keepScroll = false;
      render();
    } else if (action === "go-week") goWeek(Number(node.getAttribute("data-week")));
    else if (action === "shift-week") {
      if (!state.startDate) shiftPreview(Number(node.getAttribute("data-delta")));
      else goWeek(current().weekNumber + Number(node.getAttribute("data-delta")));
    } else if (action === "jump-today") {
      state.tab = "today";
      if (!state.startDate) {
        state.previewWeekday = new Date().getDay();
      } else {
        var today = todayISO();
        state.selectedDate = today < state.startDate ? state.startDate : today;
      }
      state.banner = null;
      keepScroll = false;
      render();
    } else if (action === "weeks-panel") {
      state.weeksPanel = node.getAttribute("data-panel") || "summary";
      keepScroll = false;
      render();
    } else if (action === "open-photos") {
      state.tab = "weeks";
      state.weeksPanel = "photos";
      keepScroll = false;
      render();
    } else if (action === "dismiss-photo-prompt") {
      state.dismissedPhotoWeeks[String(node.getAttribute("data-week"))] = true;
      try { localStorage.setItem("skincare-photo-prompts", JSON.stringify(state.dismissedPhotoWeeks)); } catch (err) {}
      keepScroll = true;
      render();
    } else if (action === "quick-area") {
      addPhotoArea(node.getAttribute("data-name"));
    } else if (action === "delete-photo") {
      window.PhotoStore.deletePhoto(node.getAttribute("data-id")).then(refreshPhotos).catch(showPhotoError);
    } else if (action === "export-photos") {
      exportPhotoBackup();
    } else if (action === "pick-photo-import") {
      var photoInput = document.getElementById("photo-import-file");
      if (photoInput) photoInput.click();
    } else if (action === "body-extra") {
      var bodyRec = writeRecord();
      if (bodyRec.checks.indexOf("am-body") === -1) return;
      bodyRec.bodyExtra = 1;
      var bodyView = current();
      state.banner = {
        title: "Body cream is now " + (bodyView.plan.meter ? bodyView.plan.meter.body : 2) + " of 2.",
        waitId: "",
        waitNote: "",
        nextText: bodyView.plan.meter ? bodyView.plan.meter.note : "",
        hints: ["Do not apply Eucerin body cream again today."]
      };
      save();
      keepScroll = true;
      render();
    } else if (action === "extra") {
      var rec = writeRecord();
      rec.rtExtra = Math.max(0, Math.min(6, (rec.rtExtra || 0) + Number(node.getAttribute("data-delta"))));
      var view = current();
      state.banner = {
        title: "Radiant Tone uses updated.",
        waitId: "",
        waitNote: "",
        nextText: view.plan.meter ? view.plan.meter.note : "",
        hints: []
      };
      save();
      keepScroll = true;
      render();
    } else if (action === "export-json") {
      download("skincare-routine-backup.json", JSON.stringify(R.serialize({
        startDate: state.startDate,
        differinEnabled: state.differinEnabled,
        days: state.days
      }), null, 2), "application/json");
    } else if (action === "export-csv") {
      download("skincare-routine-history.csv", "\uFEFF" + R.toCSV({
        startDate: state.startDate,
        differinEnabled: state.differinEnabled,
        days: state.days
      }, todayISO()), "text/csv");
    } else if (action === "pick-import") {
      var input = document.getElementById("import-file");
      if (input) input.click();
    } else if (action === "confirm-import" && state.pendingImport) {
      state.startDate = state.pendingImport.startDate;
      state.differinEnabled = state.pendingImport.differinEnabled;
      state.days = state.pendingImport.days;
      state.pendingImport = null;
      state.selectedDate = null;
      ensureSelection();
      state.tab = "today";
      save();
      keepScroll = false;
      render();
    } else if (action === "cancel-import") {
      state.pendingImport = null;
      keepScroll = true;
      render();
    } else if (action === "confirm-start" && state.pendingStart) applyStart(state.pendingStart);
    else if (action === "cancel-start") {
      state.pendingStart = null;
      keepScroll = true;
      render();
    } else if (action === "start-timer") {
      var spec = {
        minSec: Number(node.getAttribute("data-min")),
        maxSec: Number(node.getAttribute("data-max")),
        label: node.getAttribute("data-label") || "",
        until: node.getAttribute("data-until") || ""
      };
      var timer = {
        startedAt: Date.now(),
        minSec: spec.minSec,
        maxSec: spec.maxSec,
        label: spec.label,
        until: spec.until
      };
      var timerKey = node.getAttribute("data-id");
      if (node.getAttribute("data-persist") === "1") {
        writeRecord().timers[timerKey] = timer;
        save();
      } else liveTimers[timerKey] = timer;
      keepScroll = true;
      render();
    }
  });

  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (!form || !form.getAttribute) return;
    var formAction = form.getAttribute("data-action");
    if (formAction === "set-start") {
      event.preventDefault();
      var input = form.querySelector("input[type='date']");
      commitStart(input ? input.value : "");
    } else if (formAction === "jump-week-number") {
      event.preventDefault();
      var week = Number(new FormData(form).get("week"));
      if (!state.startDate) {
        if (week < 1) week = 1;
        if (week > maxWeek()) week = maxWeek();
        state.previewWeek = week;
        state.previewPhase = Math.min(4, week);
        keepScroll = false;
        render();
      } else goWeek(week);
    } else if (formAction === "add-area") {
      event.preventDefault();
      addPhotoArea(new FormData(form).get("area"));
    }
  });
  document.addEventListener("input", function (event) {
    if (event.target.getAttribute("data-action") !== "compare-slider") return;
    state.compare.slider = Number(event.target.value);
    var top = document.querySelector(".compare-top");
    if (top) top.style.width = state.compare.slider + "%";
  });
  document.addEventListener("change", function (event) {
    var changeAction = event.target.getAttribute("data-action");
    if (changeAction === "compare-area") {
      state.compare.areaId = event.target.value;
      keepScroll = true;
      render();
      return;
    }
    if (changeAction === "compare-week") {
      state.compare[event.target.getAttribute("data-which")] = Math.max(1, Number(event.target.value) || 1);
      keepScroll = true;
      render();
      return;
    }
    if (changeAction === "pick-photo") {
      var shot = event.target.files && event.target.files[0];
      var areaId = event.target.getAttribute("data-area");
      var shotWeek = Number(event.target.getAttribute("data-week")) || 1;
      event.target.value = "";
      if (shot) savePhotoFile(shot, areaId, shotWeek);
      return;
    }
    if (event.target.id === "photo-import-file") {
      var photoFile = event.target.files && event.target.files[0];
      event.target.value = "";
      if (photoFile) importPhotoFile(photoFile);
      return;
    }
    if (event.target.id !== "import-file") return;
    var file = event.target.files && event.target.files[0];
    event.target.value = "";
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var data;
      try { data = JSON.parse(String(reader.result || "")); }
      catch (err) {
        state.importError = "That file is not valid JSON.";
        keepScroll = true;
        render();
        return;
      }
      var parsed = R.parseBackup(data);
      if (!parsed.ok) {
        state.importError = parsed.error;
        state.pendingImport = null;
      } else {
        state.importError = "";
        state.pendingImport = parsed.state;
      }
      keepScroll = true;
      render();
    };
    reader.readAsText(file);
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && (state.tutorialId || state.guided)) {
      state.tutorialId = null;
      state.guided = null;
      render();
    }
  });

  load();
  ensureSelection();
  try { state.dismissedPhotoWeeks = JSON.parse(localStorage.getItem("skincare-photo-prompts") || "{}") || {}; } catch (err) { state.dismissedPhotoWeeks = {}; }
  render();
  if (window.PhotoStore) {
    window.PhotoStore.loadAll().then(refreshPhotos).catch(function () {});
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    navigator.serviceWorker.register("./sw.js").catch(function () {});
  }
})();

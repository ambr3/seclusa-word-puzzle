/*
 * Seclusa Word Puzzle — offline word games, one dictionary, no network.
 *
 * Hub = game list. Fixed white + orange look. Settings sheet for Sounds.
 * Each mode has a short start menu (Play first; How collapsed).
 */

(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };

  var MODES = [
    {
      id: "puzzle",
      name: "Puzzle",
      mark: "P",
      tag: "Signature",
      blurb: "Drag letters on a grid. Classic, Rush, Zen, or Challenge."
    },
    {
      id: "scrabble",
      name: "Scrabble",
      mark: "S",
      tag: "Tiles",
      blurb: "Play high-scoring words from a seven-tile rack."
    },
    {
      id: "blanks",
      name: "Blanks",
      mark: "B",
      tag: "Letters",
      blurb: "Fill the blanks before you run out of misses."
    },
    {
      id: "crossword",
      name: "Crossword",
      mark: "C",
      tag: "Clues",
      blurb: "Solve the clues and fill the grid. Hints and answers are one press away."
    }
  ];

  /** Full how-to steps for each start menu — simple English. */
  var HOW = {
    scrabble: [
      "You get 7 letter tiles. The small number on each tile is how many points that letter is worth.",
      "Tap tiles (or type those letters) to build a word in the space above the rack.",
      "Press Play word. If it is a real word, you score the points on those tiles.",
      "If you use all 7 tiles in one word, you get 50 extra bonus points.",
      "Used tiles leave. New tiles come from the bag until the bag is empty.",
      "Keep making words until your score reaches the target. Then you win!",
      "Clear removes the word you are building. Shuffle mixes your rack (only when no word is started)."
    ],
    blanks: [
      "There is a secret word shown as empty spaces — one space for each letter.",
      "Guess one letter at a time.",
      "If that letter is in the word, it appears in every place it belongs.",
      "If that letter is wrong, you get one miss.",
      "Reveal the whole word before you use up all your misses.",
      "Easy gives you more misses. Hard gives you a longer word and fewer misses.",
      "On a phone or tablet, tap the on-screen keys. On a computer, type on your keyboard."
    ],
    crossword: [
      "Tap a square. The clue for that word shows above the grid.",
      "Type the answer. On a phone, use the on-screen keys. Tap the same square again to switch between across and down.",
      "The numbers in the list match the small numbers in the grid.",
      "HINT shows the letter in the square you picked.",
      "CHECK marks the letters that are wrong.",
      "SHOW WORD: press it three times to fill in the whole word.",
      "SHOW ALL: press it three times to see every answer. The round ends and does not count as a win.",
      "Fill every square correctly to win."
    ]
  };

  var DIFF_HINT = {
    scrabble: {
      easy: "Target 30 pts · 7-tile rack",
      medium: "Target 55 pts · 7-tile rack",
      hard: "Target 85 pts · 7-tile rack"
    },
    blanks: {
      easy: "Shorter words · 8 misses",
      medium: "Medium words · 6 misses",
      hard: "Longer words · 4 misses"
    }
  };

  /** On-screen A–Z only when the primary pointer is coarse (phones/tablets). */
  function wantsOnScreenKeyboard() {
    try {
      if (window.matchMedia("(pointer: coarse)").matches) return true;
      if (window.matchMedia("(hover: none)").matches && (navigator.maxTouchPoints || 0) > 0) return true;
    } catch (err) { /* ignore */ }
    return false;
  }

  var DIFFS = ["easy", "medium", "hard"];

  var ACHIEVEMENTS = [
    { id: "first_clear", name: "First clear", blurb: "Win any round", mark: "1" },
    { id: "combo_5", name: "Combo 5", blurb: "Puzzle streak of 5", mark: "5" },
    { id: "bingo", name: "Bingo", blurb: "7-letter Scrabble word", mark: "B" },
    { id: "daily", name: "Daily done", blurb: "Finish today’s Daily", mark: "D" },
    { id: "perfect", name: "Perfect blanks", blurb: "Blanks with no misses", mark: "P" },
    { id: "crossword", name: "Crossword", blurb: "Finish a crossword", mark: "C" },
    { id: "clean_cross", name: "No help", blurb: "Crossword with no hints or answers", mark: "N" }
  ];

  /* Hub cups row — matches plan/hub.jpg trophy strip */
  var HUB_CUPS = [
    { id: "words_50", name: "50 Word Novice", lines: "50<br>WORD<br>NOVICE", need: 50, tone: "hot" },
    { id: "words_100", name: "100 Word Explorer", lines: "100<br>WORD<br>EXPLORER", need: 100, tone: "ink" },
    { id: "words_250", name: "250 Word Master", lines: "250<br>WORD<br>MASTER", need: 250, tone: "ink" },
    { id: "words_500", name: "500 Word Legend", lines: "500<br>WORD<br>LEGEND", need: 500, tone: "hot", crown: true }
  ];

  var state = {
    mode: null,
    phase: "hub", // hub | menu | play
    session: null,
    howOpen: false,
    seedSalt: 0,
    dailyLaunch: false
  };

  function todayKey() {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
  }

  function ensureMeta(data) {
    if (!data.achievements || typeof data.achievements !== "object") data.achievements = {};
    if (!data.daily || typeof data.daily !== "object") data.daily = {};
    if (!data.scrabble || typeof data.scrabble !== "object") data.scrabble = { scores: { easy: [], medium: [], hard: [] } };
    if (!data.scrabble.scores) data.scrabble.scores = { easy: [], medium: [], hard: [] };
    if (!data.blanks || typeof data.blanks !== "object") data.blanks = { streak: 0, bestStreak: 0 };
    return data;
  }

  function unlockAchievement(id) {
    var data = ensureMeta(loadData());
    if (data.achievements[id]) return false;
    data.achievements[id] = { at: Date.now() };
    saveData(data);
    toast("Trophy · " + (ACHIEVEMENTS.filter(function (a) { return a.id === id; })[0] || { name: id }).name);
    if (window.Fx) window.Fx.sfx.win();
    return true;
  }

  function markDailyDone(score) {
    var data = ensureMeta(loadData());
    var key = todayKey();
    data.daily[key] = { done: true, score: score || 0 };
    saveData(data);
    unlockAchievement("daily");
  }

  function dailyDoneToday() {
    var data = ensureMeta(loadData());
    var row = data.daily[todayKey()];
    return !!(row && row.done);
  }

  function toast(message) {
    var node = $("toast");
    if (!node) return;
    node.textContent = message;
    node.hidden = false;
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(function () { node.hidden = true; }, 2400);
  }

  function setStatus(id, message, kind) {
    var el = $(id);
    if (!el) return;
    el.textContent = message || "";
    el.classList.remove("warn", "bad");
    if (kind) el.classList.add(kind);
  }

  function loadData() {
    var data = window.Store.getData();
    if (!data || typeof data !== "object") data = {};
    if (!data.stats || typeof data.stats !== "object") data.stats = {};
    if (!data.modes || typeof data.modes !== "object") data.modes = {};
    return data;
  }

  function saveData(data) {
    window.Store.setData(data);
  }

  function modePrefs(modeId) {
    var data = loadData();
    if (!data.modes[modeId] || typeof data.modes[modeId] !== "object") {
      data.modes[modeId] = { difficulty: "medium" };
      saveData(data);
    }
    var pref = data.modes[modeId];
    if (DIFFS.indexOf(pref.difficulty) === -1) pref.difficulty = "medium";
    return pref;
  }

  function setModeDifficulty(modeId, difficulty) {
    var data = loadData();
    if (!data.modes[modeId]) data.modes[modeId] = {};
    data.modes[modeId].difficulty = DIFFS.indexOf(difficulty) === -1 ? "medium" : difficulty;
    saveData(data);
  }

  function bumpStat(modeId, field) {
    var data = loadData();
    if (!data.stats[modeId]) data.stats[modeId] = { played: 0, won: 0 };
    data.stats[modeId][field] = (data.stats[modeId][field] || 0) + 1;
    saveData(data);
  }

  function randomFor(modeId) {
    state.seedSalt = (state.seedSalt + 1) | 0;
    return window.Dict.rng(window.Dict.daySeed(modeId.charCodeAt(0) * 97 + state.seedSalt));
  }

  /* ---------------------------------------------------------------- settings sheet */

  var sheetOpen = false;

  function showSettingsSheet() {
    var sheet = $("sheet-settings");
    var scrim = $("scrim");
    if (!sheet) return;
    paintSoundsChrome();
    sheet.inert = false;
    sheet.classList.add("open");
    sheet.setAttribute("aria-hidden", "false");
    sheet.setAttribute("aria-modal", "true");
    if (scrim) {
      scrim.hidden = false;
      scrim.classList.add("open");
    }
    sheetOpen = true;
    var focus = $("btn-sounds");
    if (focus) focus.focus();
  }

  function hideSettingsSheet() {
    var sheet = $("sheet-settings");
    var scrim = $("scrim");
    if (!sheet) return;
    sheet.classList.remove("open");
    sheet.inert = true;
    sheet.setAttribute("aria-hidden", "true");
    sheet.setAttribute("aria-modal", "false");
    if (scrim && !trophiesOpen && !gamesSheetOpen) {
      scrim.classList.remove("open");
      scrim.hidden = true;
    }
    sheetOpen = false;
    var btn = $("btn-settings");
    if (btn) btn.focus();
  }

  var trophiesOpen = false;

  function paintSoundsChrome() {
    var btn = $("btn-sounds");
    if (!btn || !window.Store) return;
    var on = window.Store.getSettings().sounds !== false;
    btn.textContent = on ? "On" : "Off";
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.classList.toggle("active", on);
  }

  function showTrophiesSheet() {
    var sheet = $("sheet-trophies");
    var scrim = $("scrim");
    if (!sheet) return;
    paintTrophyList();
    sheet.inert = false;
    sheet.classList.add("open");
    sheet.setAttribute("aria-hidden", "false");
    sheet.setAttribute("aria-modal", "true");
    if (scrim) {
      scrim.hidden = false;
      scrim.classList.add("open");
    }
    trophiesOpen = true;
  }

  function hideTrophiesSheet() {
    var sheet = $("sheet-trophies");
    var scrim = $("scrim");
    if (!sheet) return;
    sheet.classList.remove("open");
    sheet.inert = true;
    sheet.setAttribute("aria-hidden", "true");
    sheet.setAttribute("aria-modal", "false");
    if (scrim && !sheetOpen && !gamesSheetOpen) {
      scrim.classList.remove("open");
      scrim.hidden = true;
    }
    trophiesOpen = false;
    if (state.phase === "hub") {
      document.querySelectorAll(".exact-dock-btn").forEach(function (b) {
        b.classList.toggle("is-on", b.getAttribute("data-dock") === "hub");
      });
    }
  }

  function totalWordsFound(data) {
    var n = 0;
    Object.keys(data.stats || {}).forEach(function (k) {
      n += (data.stats[k] && data.stats[k].played) || 0;
    });
    return n;
  }

  function paintTrophyList() {
    var data = ensureMeta(loadData());
    var words = totalWordsFound(data);
    var list = $("trophy-list");
    var row = $("hub-trophy-row");
    if (row) {
      row.innerHTML = "";
      HUB_CUPS.forEach(function (c) {
        var on = words >= c.need || !!data.achievements[c.id];
        if (on && !data.achievements[c.id]) {
          data.achievements[c.id] = { at: Date.now() };
          saveData(data);
        }
        var chip = document.createElement("div");
        chip.className = "exact-cup" + (on ? " is-on" : "");
        chip.setAttribute("role", "listitem");
        chip.innerHTML =
          '<span class="exact-cup-ico" aria-hidden="true"></span>' +
          '<span class="exact-cup-label"></span>';
        chip.querySelector(".exact-cup-ico").innerHTML = c.crown
          ? '<svg viewBox="0 0 48 48" width="34" height="34"><use href="#i-crown"/></svg>'
          : '<svg viewBox="0 0 48 48" width="34" height="34"><use href="#i-trophy"/></svg>';
        chip.querySelector(".exact-cup-ico").classList.toggle("is-hot", c.tone === "hot");
        chip.querySelector(".exact-cup-label").innerHTML = c.lines;
        row.appendChild(chip);
      });
    }
    if (list) {
      list.innerHTML = "";
      ACHIEVEMENTS.concat(HUB_CUPS.map(function (c) {
        return { id: c.id, name: c.name, blurb: c.need + "+ rounds played", mark: c.crown ? "♛" : "🏆" };
      })).forEach(function (a) {
        var on = !!data.achievements[a.id] || (a.need && words >= a.need);
        var item = document.createElement("div");
        item.className = "trophy-item" + (on ? " is-on" : "");
        item.innerHTML =
          '<span class="trophy-item-icon" aria-hidden="true"></span>' +
          '<span><span class="trophy-item-name"></span><span class="trophy-item-blurb"></span></span>' +
          '<span class="trophy-item-mark"></span>';
        var markEl = item.querySelector(".trophy-item-icon");
        if (a.mark === "\uD83C\uDFC6" || a.mark === "\u265B") {
          markEl.innerHTML = '<svg viewBox="0 0 48 48" width="30" height="30"><use href="#' + (a.mark === "\u265B" ? "i-crown" : "i-trophy") + '"/></svg>';
        } else {
          markEl.textContent = a.mark;
        }
        item.querySelector(".trophy-item-name").textContent = a.name;
        item.querySelector(".trophy-item-blurb").textContent = a.blurb;
        item.querySelector(".trophy-item-mark").textContent = on ? "Done" : "—";
        list.appendChild(item);
      });
    }
  }

  function paintDailyBanner() {
    var btn = $("btn-daily");
    if (!btn) return;
    var done = dailyDoneToday();
    btn.classList.toggle("is-done", done);
    var copy = btn.querySelector(".exact-daily-copy");
    if (copy) copy.textContent = done ? "DAILY CLEARED · AGAIN" : "DAILY PLAY TODAY";
  }

  function paintLook() {
    var look = "orange";
    try {
      if (window.Store && window.Store.getSettings().look === "white") look = "white";
    } catch (err) { /* keep orange */ }
    document.documentElement.setAttribute("data-look", look);
    var btn = $("btn-look");
    if (btn) {
      btn.textContent = look === "white" ? "Orange on white" : "White on orange";
      btn.setAttribute("aria-pressed", look === "white" ? "true" : "false");
    }
  }

  function lockLook() {
    try {
      document.documentElement.setAttribute("data-theme", "light");
      document.documentElement.setAttribute("data-bg", "white");
      document.documentElement.style.colorScheme = "light";
      paintLook();
    } catch (err) { /* ignore */ }
  }

  function wireSettings() {
    lockLook();
    paintSoundsChrome();
    var settingsBtn = $("btn-settings");
    if (settingsBtn) {
      settingsBtn.addEventListener("click", function () {
        if (trophiesOpen) hideTrophiesSheet();
        if (gamesSheetOpen) hideGamesSheet();
        if (sheetOpen) hideSettingsSheet();
        else showSettingsSheet();
      });
    }
    var scrim = $("scrim");
    if (scrim) {
      scrim.addEventListener("click", function () {
        if (sheetOpen) hideSettingsSheet();
        if (trophiesOpen) hideTrophiesSheet();
        if (gamesSheetOpen) hideGamesSheet();
      });
    }
    var lookBtn = $("btn-look");
    if (lookBtn) {
      lookBtn.addEventListener("click", function () {
        var cur = window.Store.getSettings().look === "white" ? "white" : "orange";
        window.Store.setSettings({ look: cur === "white" ? "orange" : "white" });
        paintLook();
      });
    }
    var soundsBtn = $("btn-sounds");
    if (soundsBtn) {
      soundsBtn.addEventListener("click", function () {
        var cur = window.Store.getSettings().sounds !== false;
        window.Store.setSettings({ sounds: !cur });
        paintSoundsChrome();
        toast("Sounds: " + (!cur ? "on" : "off"));
        if (!cur && window.Fx) window.Fx.sfx.tap();
      });
    }
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (sheetOpen) {
        e.preventDefault();
        hideSettingsSheet();
      } else if (trophiesOpen) {
        e.preventDefault();
        hideTrophiesSheet();
      } else if (gamesSheetOpen) {
        e.preventDefault();
        hideGamesSheet();
      }
    });
  }

  /* ---------------------------------------------------------------- navigation */

  function cleanupSession() {
    if (state.session && state.session._cleanup) {
      try { state.session._cleanup(); } catch (err) { /* ignore */ }
    }
    state.session = null;
  }

  function clearModeTheme() {
    var play = $("play-screen");
    if (!play) return;
    play.classList.remove("mode-theme");
    MODES.forEach(function (m) { play.classList.remove("mode-" + m.id); });
  }

  function applyModeTheme(modeId) {
    var play = $("play-screen");
    if (!play) return;
    clearModeTheme();
    play.classList.add("mode-theme", "mode-" + modeId);
  }

  function setPlayRootPhase(phase) {
    var root = $("play-root");
    if (!root) return;
    var cls = "mode-play-root";
    if (phase === "play") cls += " is-playing";
    else if (phase === "result") cls += " is-result";
    else cls += " is-menu";
    root.className = cls;
  }

  /**
   * Crossword is a landscape game. On a touch phone held upright the whole
   * screen is turned a quarter turn (html.cw-rot); cw-land picks the wide layout.
   */
  function syncLayout() {
    var root = document.documentElement;
    var inCw = !!(state.mode && state.mode.id === "crossword" && state.phase !== "hub");
    var w = window.innerWidth, h = window.innerHeight;
    var coarse = false;
    try { coarse = window.matchMedia("(pointer: coarse)").matches; } catch (err) { /* ignore */ }
    var rot = inCw && coarse && h > w;
    var ew = rot ? h : w;
    var eh = rot ? w : h;
    root.classList.toggle("cw-rot", rot);
    root.classList.toggle("cw-land", inCw && ew / eh >= 1.15);
    window.dispatchEvent(new Event("cw-layout"));
    if (window.Fit) window.Fit.run();
  }

  function showHub() {
    cleanupSession();
    state.mode = null;
    state.phase = "hub";
    state.howOpen = false;
    if (sheetOpen) hideSettingsSheet();
    if (gamesSheetOpen) hideGamesSheet();
    if (trophiesOpen) hideTrophiesSheet();
    clearModeTheme();
    document.body.classList.remove("in-game");
    $("hub-screen").classList.remove("hidden");
    $("play-screen").classList.add("hidden");
    $("btn-back").classList.add("hidden");
    $("brand").textContent = "Seclusa Word Puzzle";
    $("play-actions").innerHTML = "";
    syncLayout();

    renderHub();
  }

  function openMode(modeId) {
    var mode = MODES.filter(function (m) { return m.id === modeId; })[0];
    if (!mode) return;
    if (sheetOpen) hideSettingsSheet();
    cleanupSession();
    state.mode = mode;
    state.phase = "menu";
    state.howOpen = false;
    document.body.classList.add("in-game");
    $("hub-screen").classList.add("hidden");
    $("play-screen").classList.remove("hidden");
    $("btn-back").classList.remove("hidden");
    $("brand").textContent = mode.name;
    $("play-title").textContent = mode.name;
    applyModeTheme(mode.id);
    setStatus("play-status", "");
    syncLayout();
    renderModeShell();
  }

  function goBack() {
    if (state.mode && state.mode.id === "puzzle" && state.session && state.session.puzzleBack) {
      if (state.session.puzzleBack()) return;
      showHub();
      return;
    }
    if (state.phase === "play" || state.phase === "result") {
      showHub();
      return;
    }
    showHub();
  }

  function renderModeShell() {
    var actions = $("play-actions");
    actions.innerHTML = "";
    var toolbar = document.querySelector("#play-screen .play-toolbar");
    if (toolbar) {
      toolbar.hidden = state.phase === "menu";
    }
    var root = $("play-root");
    setPlayRootPhase(state.phase === "play" || state.phase === "result" ? state.phase : "menu");
    root.innerHTML = "";

    if (state.mode.id === "puzzle") {
      state.phase = "play";
      setPlayRootPhase("play");
      if (toolbar) toolbar.hidden = false;
      mountPuzzle(root);
      return;
    }

    state.phase = "play";
    setPlayRootPhase("play");
    if (toolbar) toolbar.hidden = false;
    startRound();
  }

  function mountPuzzle(root) {
    if (!window.WordPuzzleMode) {
      setStatus("play-status", "Puzzle mode failed to load.", "bad");
      return;
    }
    var mountPoint = document.createElement("div");
    mountPoint.id = "puzzle-mount";
    root.appendChild(mountPoint);
    var daily = !!state.dailyLaunch;
    state.dailyLaunch = false;
    var handle = window.WordPuzzleMode.mount({
      root: mountPoint,
      toast: toast,
      setStatus: function (msg, kind) { setStatus("play-status", msg, kind); },
      daily: daily,
      onCombo: function (streak) {
        if (streak >= 5) unlockAchievement("combo_5");
      },
      onPlayed: function () {
        bumpStat("puzzle", "played");
        state.phase = "play";
        setPlayRootPhase("play");
        var toolbar = document.querySelector("#play-screen .play-toolbar");
        if (toolbar) toolbar.hidden = false;
      },
      onRoundEnd: function (info) {
        state.phase = "result";
        setPlayRootPhase("result");
        var toolbar = document.querySelector("#play-screen .play-toolbar");
        if (toolbar) toolbar.hidden = false;
        if (info && info.won) markWon();
        if (info && info.daily && ((info.score || 0) > 0 || info.won)) markDailyDone(info.score || 0);
        if (window.Fx && info && (info.won || (info.score && info.score > 0))) {
          window.Fx.confetti(info.won ? 36 : 18);
          if (info.won) window.Fx.sfx.win();
        }
        paintDailyBanner();
        paintTrophyList();
      }
    });
    state.session = {
      won: false,
      _cleanup: handle.cleanup,
      puzzleBack: function () {
        var stayed = handle.back();
        if (!stayed) return false;
        var toolbar = document.querySelector("#play-screen .play-toolbar");
        if (handle.getPhase() === "result") {
          state.phase = "result";
          setPlayRootPhase("result");
          if (toolbar) toolbar.hidden = false;
          return true;
        }
        state.phase = "menu";
        setPlayRootPhase("menu");
        if (toolbar) toolbar.hidden = true;
        return true;
      }
    };
    state.phase = handle.getPhase() === "play" ? "play" : "menu";
    setPlayRootPhase(state.phase);
    if (state.phase === "play") {
      var liveToolbar = document.querySelector("#play-screen .play-toolbar");
      if (liveToolbar) liveToolbar.hidden = false;
    }
  }

  /* ---------------------------------------------------------------- hub */

  var PUZZLE_DIFF_LEVEL = { easy: 12, medium: 40, hard: 75 };
  var hubPickGame = null;
  var hubPickDiff = "medium";
  var gamesSheetOpen = false;

  var HUB_GAMES = [
    { id: "puzzle", name: "PUZZLE", line: "Drag a word" },
    { id: "scrabble", name: "SCRABBLE", line: "7 tiles" },
    { id: "blanks", name: "BLANKS", line: "Fill blanks" },
    { id: "crossword", name: "CROSSWORD", line: "Solve clues" }
  ];

  var DIFF_LINES = {
    puzzle: {
      easy: "Small board · short words",
      medium: "Medium board · more words",
      hard: "Big board · hard pool"
    },
    scrabble: {
      easy: "Easy rack · shorter targets",
      medium: "Normal rack",
      hard: "Hard rack · longer targets"
    },
    blanks: {
      easy: "4–5 letters · 8 misses",
      medium: "5–6 letters · 6 misses",
      hard: "7–8 letters · 4 misses"
    },
    crossword: {
      easy: "Small grid · 7 clues",
      medium: "Medium grid · 11 clues",
      hard: "Big grid · 15 clues"
    }
  };

  function applyHubDifficulty(diff) {
    hubPickDiff = DIFFS.indexOf(diff) === -1 ? "medium" : diff;
    setModeDifficulty("scrabble", hubPickDiff);
    setModeDifficulty("blanks", hubPickDiff);
    setModeDifficulty("crossword", hubPickDiff);
    var pdata = ensureMeta(loadData());
    if (!pdata.puzzle || typeof pdata.puzzle !== "object") pdata.puzzle = {};
    pdata.puzzle.difficulty = PUZZLE_DIFF_LEVEL[hubPickDiff] || 40;
    saveData(pdata);
  }

  function posterArt(modeId) {
    var art = document.createElement("img");
    art.className = "poster-art poster-art-" + modeId;
    art.src = "static/img/poster-" + modeId + ".svg";
    art.alt = "";
    art.width = 120;
    art.height = 76;
    art.decoding = "async";
    art.setAttribute("aria-hidden", "true");
    return art;
  }

  /** Difficulty sheet after a game is chosen. Pass null to pick a game first. */
  function showGamesSheet(modeId) {
    if (sheetOpen) hideSettingsSheet();
    if (trophiesOpen) hideTrophiesSheet();
    var sheet = $("sheet-games");
    var scrim = $("scrim");
    var title = $("sheet-games-title");
    var diffEl = $("sheet-games-diff");
    var pick = $("game-pick");
    if (!sheet || !pick) return;

    pick.innerHTML = "";

    if (!modeId) {
      hubPickGame = null;
      if (title) title.textContent = "Games";
      if (diffEl) diffEl.textContent = "Pick a game";
      sheet.setAttribute("aria-label", "Pick a game");
      HUB_GAMES.forEach(function (g) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "game-pick-btn";
        btn.innerHTML = "<strong></strong><span></span>";
        btn.querySelector("strong").textContent = g.name;
        btn.querySelector("span").textContent = g.line;
        btn.addEventListener("click", function () {
          hideGamesSheet();
          showGamesSheet(g.id);
        });
        pick.appendChild(btn);
      });
    } else {
      hubPickGame = modeId;
      var game = HUB_GAMES.filter(function (g) { return g.id === modeId; })[0];
      var hints = DIFF_LINES[modeId] || {};
      if (title) title.textContent = "Difficulty";
      if (diffEl) diffEl.textContent = (game && game.name) || modeId;
      sheet.setAttribute("aria-label", "Pick difficulty");
      DIFFS.forEach(function (d) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "game-pick-btn";
        btn.innerHTML = "<strong></strong><span></span>";
        btn.querySelector("strong").textContent = d.toUpperCase();
        btn.querySelector("span").textContent = hints[d] || "";
        btn.addEventListener("click", function () {
          applyHubDifficulty(d);
          hideGamesSheet();
          openMode(modeId);
        });
        pick.appendChild(btn);
      });
    }

    sheet.removeAttribute("inert");
    sheet.setAttribute("aria-hidden", "false");
    sheet.setAttribute("aria-modal", "true");
    sheet.classList.add("open");
    if (scrim) {
      scrim.hidden = false;
      scrim.classList.add("open");
    }
    gamesSheetOpen = true;
    document.querySelectorAll(".exact-dock-btn").forEach(function (b) {
      b.classList.toggle("is-on", b.getAttribute("data-dock") === "games");
    });
  }

  function hideGamesSheet() {
    var sheet = $("sheet-games");
    var scrim = $("scrim");
    if (sheet) {
      sheet.classList.remove("open");
      sheet.setAttribute("aria-hidden", "true");
      sheet.setAttribute("inert", "");
    }
    if (scrim && !sheetOpen && !trophiesOpen) {
      scrim.classList.remove("open");
      scrim.hidden = true;
    }
    gamesSheetOpen = false;
    if (state.phase === "hub") {
      document.querySelectorAll(".exact-dock-btn").forEach(function (b) {
        b.classList.toggle("is-on", b.getAttribute("data-dock") === "hub");
      });
    }
  }

  function renderHub() {
    paintDailyBanner();
    paintTrophyList();
    var grid = $("mode-grid");
    grid.innerHTML = "";
    HUB_GAMES.forEach(function (game) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "exact-poster";
      btn.setAttribute("aria-label", game.name + ". " + game.line);
      btn.innerHTML =
        '<span class="exact-poster-head"></span>' +
        '<span class="exact-poster-art"></span>' +
        '<span class="exact-poster-line"></span>';
      btn.querySelector(".exact-poster-head").textContent = game.name;
      btn.querySelector(".exact-poster-art").appendChild(posterArt(game.id));
      btn.querySelector(".exact-poster-line").textContent = game.line;
      btn.addEventListener("click", function () { showGamesSheet(game.id); });
      grid.appendChild(btn);
    });

    var sizes = window.Dict && window.Dict.sizes ? window.Dict.sizes : { common: 0, all: 0 };
    var commonEl = $("dict-common");
    var allEl = $("dict-all");
    if (commonEl) commonEl.textContent = sizes.common.toLocaleString();
    if (allEl) allEl.textContent = sizes.all.toLocaleString();
    var dictStats = $("dict-stats");
    if (dictStats) {
      dictStats.textContent =
        sizes.common.toLocaleString() + " common · " +
        sizes.all.toLocaleString() + " accepted · on this device.";
    }

    setStatus(
      "hub-status",
      window.Store.isPersistent()
        ? ""
        : "Storage is blocked — this session will not be remembered.",
      window.Store.isPersistent() ? null : "warn"
    );
  }

  /* ---------------------------------------------------------------- play rounds */

  function startRound() {
    cleanupSession();
    setStatus("play-status", "");
    var diff = modePrefs(state.mode.id).difficulty;
    var random = randomFor(state.mode.id);
    var opts = { difficulty: diff };
    var puzzle = null;
    if (state.mode.id === "scrabble") puzzle = window.Dict.makeScrabble(random, opts);
    else if (state.mode.id === "blanks") puzzle = window.Dict.makeBlanks(random, opts);
    else if (state.mode.id === "crossword" && window.Crossword) puzzle = window.Crossword.make(random, opts);

    var root = $("play-root");
    root.innerHTML = "";

    if (!puzzle) {
      setStatus("play-status", "Could not build a round. Try another difficulty.", "bad");
      var back = document.createElement("button");
      back.type = "button";
      back.className = "btn mt12";
      back.textContent = "Back to hub";
      back.addEventListener("click", function () {
        showHub();
      });
      root.appendChild(back);
      return;
    }

    bumpStat(state.mode.id, "played");
    state.session = { puzzle: puzzle, won: false };
    var id = state.mode.id;
    if (id === "scrabble") renderScrabble(root);
    else if (id === "blanks") renderBlanks(root);
    else if (id === "crossword") renderCrossword(root);
  }

  function markWon() {
    if (!state.session || state.session.won) return;
    state.session.won = true;
    bumpStat(state.mode.id, "won");
    unlockAchievement("first_clear");
  }

  function pushHighScore(bucket, score) {
    if (!(score > 0)) return;
    var data = ensureMeta(loadData());
    if (!data.scrabble.scores[bucket]) data.scrabble.scores[bucket] = [];
    var list = data.scrabble.scores[bucket];
    list.push({ score: score, at: Date.now() });
    list.sort(function (a, b) { return (b.score || 0) - (a.score || 0); });
    data.scrabble.scores[bucket] = list.slice(0, 10);
    saveData(data);
  }


  function showRoundEnd(root, opts) {
    var card = document.createElement("div");
    card.className = "play-block round-end" + (opts.won ? "" : " lost");
    card.setAttribute("role", "status");
    var h = document.createElement("h2");
    h.textContent = opts.title;
    var score = document.createElement("p");
    score.className = "round-end-score";
    score.textContent = opts.scoreText;
    var meta = document.createElement("p");
    meta.className = "round-end-meta";
    meta.textContent = opts.meta || "";
    var actions = document.createElement("div");
    actions.className = "buttonrow center";
    var again = document.createElement("button");
    again.type = "button";
    again.className = "btn primary";
    again.textContent = "Play again";
    again.addEventListener("click", function () {
      state.phase = "play";
      renderModeShell();
    });
    var menu = document.createElement("button");
    menu.type = "button";
    menu.className = "btn";
    menu.textContent = "Hub";
    menu.addEventListener("click", function () {
      showHub();
    });
    actions.appendChild(again);
    actions.appendChild(menu);
    card.appendChild(h);
    card.appendChild(score);
    if (opts.meta) card.appendChild(meta);
    card.appendChild(actions);
    root.appendChild(card);
  }

  /* ---------------------------------------------------------------- mode UIs */

  function renderScrabble(root) {
    var p = state.session.puzzle;
    var bag = p.bag.slice();
    var rack = p.rack.slice();
    var picked = []; // indices into rack
    var score = 0;
    var done = false;
    var played = [];
    var wordStreak = 0;
    var bagStart = bag.length + rack.length;

    var stage = document.createElement("div");
    stage.className = "play-stage plan-face";
    stage.style.position = "relative";
    root.appendChild(stage);

    var badge = document.createElement("h2");
    badge.className = "plan-badge";
    badge.textContent = "SCRABBLE";
    stage.appendChild(badge);

    var scoreCard = document.createElement("div");
    scoreCard.className = "sb-burst";
    scoreCard.id = "sb-burst";
    scoreCard.innerHTML =
      '<p class="sb-burst-num" id="sb-score">+0</p>' +
      '<p class="sb-burst-label" id="sb-meta">SCORE</p>';
    stage.appendChild(scoreCard);

    var tray = document.createElement("div");
    tray.className = "sb-tray";
    var wordRow = document.createElement("div");
    wordRow.className = "letter-row scrabble-word";
    tray.appendChild(wordRow);
    stage.appendChild(tray);

    var rackCard = document.createElement("div");
    rackCard.className = "sb-rack-card";
    var rackRow = document.createElement("div");
    rackRow.className = "letter-row scrabble-rack";
    rackCard.appendChild(rackRow);
    stage.appendChild(rackCard);

    var bagCard = document.createElement("div");
    bagCard.className = "sb-bag-card";
    bagCard.innerHTML =
      '<div class="sb-bag" id="sb-bag">' +
        '<div class="sb-bag-draw" aria-hidden="true"></div>' +
        '<div class="sb-bag-copy">' +
          '<div class="sb-bag-label"><span>TILES LEFT</span></div>' +
          '<div class="sb-bag-track"><div class="sb-bag-fill" id="sb-bag-fill"></div></div>' +
          '<div class="sb-bag-count" id="sb-bag-count"></div>' +
        '</div>' +
        '<button type="button" class="sb-bag-go" id="sb-play" aria-label="Play word"></button>' +
      '</div>';
    stage.appendChild(bagCard);

    var actions = document.createElement("div");
    actions.className = "plan-keep";
    actions.innerHTML =
      '<button type="button" id="sb-clear">Clear</button>' +
      '<button type="button" id="sb-shuffle">Shuffle</button>';
    stage.appendChild(actions);

    var list = document.createElement("div");
    list.className = "found-list plan-keep";
    stage.appendChild(list);

    var endHost = document.createElement("div");
    endHost.id = "sb-end-host";
    stage.appendChild(endHost);

    function tileValue(ch) {
      return window.Dict.tileValue(ch);
    }

    function makeTile(ch, opts) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "letter-tile scrabble-tile" + (opts && opts.used ? " used" : "") + (opts && opts.on ? " selected" : "");
      btn.innerHTML = '<span class="sb-letter"></span><span class="sb-val"></span>';
      btn.querySelector(".sb-letter").textContent = ch;
      btn.querySelector(".sb-val").textContent = String(tileValue(ch));
      return btn;
    }

    function currentWord() {
      return picked.map(function (i) { return rack[i]; }).join("");
    }

    function finishRound(won, statusMsg, statusKind) {
      done = true;
      if (won) markWon();
      pushHighScore(p.difficulty || "medium", score);
      setStatus("play-status", statusMsg, statusKind || null);
      if (won) toast("Target reached");
      if (window.Fx) {
        if (won) { window.Fx.confetti(36); window.Fx.sfx.win(); }
      }
      setPlayRootPhase("result");
      state.phase = "result";
      stage.querySelectorAll("#sb-play, #sb-clear, #sb-shuffle").forEach(function (b) { b.disabled = true; });
      endHost.innerHTML = "";
      showRoundEnd(endHost, {
        won: won,
        title: won ? "Target reached" : "Tiles gone",
        scoreText: score + " pts",
        meta: "Target " + p.target + " · " + played.length + " word" + (played.length === 1 ? "" : "s") +
          (wordStreak > 1 ? " · streak ×" + wordStreak : "")
      });
      paint();
    }

    function paintBag() {
      var left = bag.length + (rack.length - picked.length);
      var fill = stage.querySelector("#sb-bag-fill");
      var count = stage.querySelector("#sb-bag-count");
      var bagEl = stage.querySelector("#sb-bag");
      var pct = bagStart ? Math.max(0, Math.min(100, Math.round((left / bagStart) * 100))) : 0;
      if (fill) fill.style.width = pct + "%";
      if (count) count.textContent = left + " / " + bagStart;
      if (bagEl) bagEl.classList.toggle("is-low", pct <= 25);
    }

    function paint() {
      var burst = stage.querySelector("#sb-burst");
      if (!burst || !burst.classList.contains("is-bingo")) {
        scoreCard.querySelector("#sb-score").textContent = "+" + score;
        scoreCard.querySelector("#sb-meta").textContent = "SCORE";
      }
      paintBag();
      wordRow.innerHTML = "";
      rackRow.innerHTML = "";
      function addRackTile(parent, ch, i) {
        var tile = makeTile(ch, {});
        tile.disabled = done;
        tile.classList.add("fx-deal");
        tile.style.animationDelay = (i * 0.04) + "s";
        tile.addEventListener("click", function () {
          if (done) return;
          if (window.Fx) window.Fx.sfx.tap();
          picked.push(i);
          paint();
        });
        parent.appendChild(tile);
      }
      if (!picked.length) {
        rackCard.hidden = true;
        rack.forEach(function (ch, i) { addRackTile(wordRow, ch, i); });
      } else {
        rackCard.hidden = false;
        picked.forEach(function (idx) {
          var tile = makeTile(rack[idx], { on: true });
          tile.addEventListener("click", function () {
            if (done) return;
            picked = picked.filter(function (n) { return n !== idx; });
            paint();
          });
          wordRow.appendChild(tile);
        });
        rack.forEach(function (ch, i) {
          if (picked.indexOf(i) !== -1) return;
          addRackTile(rackRow, ch, i);
        });
      }
      list.innerHTML = "";
      if (!played.length) {
        var none = document.createElement("span");
        none.className = "meta-line";
        none.textContent = "No words yet";
        list.appendChild(none);
      } else {
        played.forEach(function (item) {
          var chip = document.createElement("span");
          chip.className = "found-chip";
          chip.textContent = item.word + " +" + item.pts;
          list.appendChild(chip);
        });
      }
    }

    function clearWord() {
      if (done) return;
      picked = [];
      paint();
    }

    function shuffleRack() {
      if (done) return;
      if (picked.length) { toast("Clear the word first"); return; }
      rack = window.Dict.shuffle(rack, Math.random);
      paint();
    }

    function refill() {
      while (rack.length < 7 && bag.length) rack.push(bag.pop());
    }

    function playWord() {
      if (done) return;
      var word = currentWord();
      if (word.length < 2) { toast("Need 2+ letters"); return; }
      if (!window.Dict.isWord(word)) {
        wordStreak = 0;
        if (window.Fx) window.Fx.sfx.invalid();
        toast("Not in word list");
        return;
      }
      var pts = 0;
      for (var i = 0; i < word.length; i++) pts += tileValue(word[i]);
      var bingo = word.length === 7;
      if (bingo) {
        pts += 50;
        unlockAchievement("bingo");
        if (window.Fx) window.Fx.burst(stage, "+50 BINGO");
        var burst = stage.querySelector("#sb-burst");
        if (burst) {
          burst.classList.add("is-bingo");
          scoreCard.querySelector("#sb-score").textContent = "+50";
          scoreCard.querySelector("#sb-meta").textContent = "BINGO";
          setTimeout(function () {
            burst.classList.remove("is-bingo");
            paint();
          }, 1200);
        }
      }
      wordStreak++;
      var streakPts = wordStreak >= 3 ? Math.min(15, (wordStreak - 2) * 3) : 0;
      pts += streakPts;
      score += pts;
      played.push({ word: word, pts: pts });
      if (window.Fx) {
        window.Fx.sfx.valid();
        window.Fx.floatScore(scoreCard, "+" + pts);
      }
      var keep = [];
      for (var r = 0; r < rack.length; r++) {
        if (picked.indexOf(r) === -1) keep.push(rack[r]);
      }
      rack = keep;
      picked = [];
      refill();
      setStatus(
        "play-status",
        word.toUpperCase() + " +" + pts + (streakPts ? " · streak +" + streakPts : ""),
        null
      );
      if (score >= p.target) {
        finishRound(true, "Target reached — " + score + " pts.", null);
        return;
      }
      if (!rack.length && !bag.length) {
        finishRound(false, "Tiles gone — scored " + score + " / " + p.target + ".", "warn");
        return;
      }
      paint();
    }

    function typeLetter(ch) {
      if (done) return;
      for (var i = 0; i < rack.length; i++) {
        if (rack[i] === ch && picked.indexOf(i) === -1) {
          picked.push(i);
          paint();
          return;
        }
      }
    }

    function backspace() {
      if (done || !picked.length) return;
      picked.pop();
      paint();
    }

    $("sb-play").addEventListener("click", playWord);
    $("sb-clear").addEventListener("click", clearWord);
    $("sb-shuffle").addEventListener("click", shuffleRack);

    function onKey(e) {
      if (state.mode.id !== "scrabble" || (state.phase !== "play" && state.phase !== "result")) return;
      if (done) return;
      if (e.key === "Enter") { e.preventDefault(); playWord(); }
      else if (e.key === "Backspace") { e.preventDefault(); backspace(); }
      else if (e.key === "Escape") { e.preventDefault(); clearWord(); }
      else if (/^[a-zA-Z]$/.test(e.key)) { e.preventDefault(); typeLetter(e.key.toLowerCase()); }
    }
    document.addEventListener("keydown", onKey);
    state.session._cleanup = function () {
      document.removeEventListener("keydown", onKey);
    };

    paint();
  }

  function renderBlanks(root) {
    var p = state.session.puzzle;
    var revealed = Object.create(null);
    var misses = 0;
    var done = false;
    var showOsk = wantsOnScreenKeyboard();
    var dataBl = ensureMeta(loadData()).blanks || { streak: 0, bestStreak: 0 };

    var stage = document.createElement("div");
    stage.className = "play-stage plan-face";
    root.appendChild(stage);

    var badge = document.createElement("h2");
    badge.className = "plan-badge";
    badge.textContent = "BLANKS";
    stage.appendChild(badge);

    var wordCard = document.createElement("div");
    wordCard.className = "bl-word-card";
    var wordEl = document.createElement("div");
    wordEl.className = "blanks-word";
    wordCard.appendChild(wordEl);
    stage.appendChild(wordCard);

    var legend = document.createElement("div");
    legend.className = "bl-legend";
    legend.innerHTML =
      '<div class="bl-legend-item"><span class="bl-sample is-wrong">K</span><span>WRONG LETTER</span></div>' +
      '<div class="bl-legend-item"><span class="bl-sample is-flip">L</span><span>FLIP LETTER</span></div>' +
      '<div class="bl-legend-item"><span class="bl-sample is-hit">A</span><span>CORRECT LETTER</span></div>';
    stage.appendChild(legend);

    var metaCard = document.createElement("div");
    metaCard.className = "bl-cards";
    metaCard.innerHTML =
      '<div class="bl-card">' +
        '<span class="bl-card-ico bl-ico-streak" aria-hidden="true"></span>' +
        '<span class="bl-card-copy"><strong>WIN STREAK</strong><span id="bl-streak-line">KEEP GOING</span></span>' +
      '</div>' +
      '<div class="bl-card bl-card-meter" id="bl-miss-meter">' +
        '<span class="bl-card-ico bl-ico-sad" aria-hidden="true"></span>' +
        '<span class="bl-card-copy"><strong>MISS METER</strong><span id="bl-miss-line">TOO MANY MISSES!</span></span>' +
        '<span class="plan-keep"><span id="bl-misses">0</span><span id="bl-miss-meta"></span><span id="bl-streak"></span></span>' +
        '<span class="bl-miss-fill" id="bl-miss-fill"></span>' +
      '</div>' +
      '<div class="bl-card" id="bl-moves-card">' +
        '<span class="bl-card-ico bl-ico-bat" aria-hidden="true"></span>' +
        '<span class="bl-card-copy"><strong>LOW ON MOVES</strong><span id="bl-moves">CHOOSE WISELY!</span></span>' +
      '</div>';
    stage.appendChild(metaCard);

    var kbCard = document.createElement("div");
    kbCard.className = "bl-kb-card";
    var kb = document.createElement("div");
    kb.className = "kb";
    kbCard.appendChild(kb);
    stage.appendChild(kbCard);

    var endHost = document.createElement("div");
    endHost.id = "bl-end-host";
    stage.appendChild(endHost);

    function paintMissMeter() {
      var meter = metaCard.querySelector("#bl-miss-meter");
      var fill = metaCard.querySelector("#bl-miss-fill");
      var pct = p.maxMisses ? Math.min(100, Math.round((misses / p.maxMisses) * 100)) : 0;
      if (fill) fill.style.width = pct + "%";
      if (meter) {
        meter.classList.toggle("is-warn", pct >= 50 && pct < 75);
        meter.classList.toggle("is-danger", pct >= 75);
      }
      var streakEl = metaCard.querySelector("#bl-streak");
      if (streakEl) streakEl.textContent = dataBl.streak ? ("Win streak " + dataBl.streak) : "";
      var streakLine = stage.querySelector("#bl-streak-line");
      if (streakLine) streakLine.textContent = dataBl.streak ? (dataBl.streak + " IN A ROW") : "KEEP GOING";
      var left = Math.max(0, p.maxMisses - misses);
      var moves = stage.querySelector("#bl-moves");
      var movesCard = stage.querySelector("#bl-moves-card");
      var line = stage.querySelector("#bl-miss-line");
      if (moves) moves.textContent = left <= 2 ? "CHOOSE WISELY!" : (left + " LEFT");
      if (movesCard) movesCard.classList.toggle("is-hot", left <= 2);
      if (line) line.textContent = misses === 0 ? "NO MISSES YET" : (misses + " / " + p.maxMisses);
      if (meter) meter.classList.toggle("is-hot", pct >= 50);
    }

    function paintWord(revealAll) {
      metaCard.querySelector("#bl-misses").textContent = String(misses);
      metaCard.querySelector("#bl-miss-meta").textContent = "/ " + p.maxMisses;
      paintMissMeter();
      wordEl.innerHTML = "";
      var complete = true;
      for (var i = 0; i < p.word.length; i++) {
        var slot = document.createElement("span");
        slot.className = "blank-slot";
        if (revealed[p.word[i]]) {
          slot.textContent = p.word[i];
          slot.classList.add("hit");
        } else {
          complete = false;
          if (revealAll) {
            slot.textContent = p.word[i];
            slot.classList.add("reveal");
          } else {
            slot.textContent = "";
            slot.classList.add("empty");
          }
        }
        wordEl.appendChild(slot);
      }
      return complete;
    }

    function finishRound(won) {
      if (done) return;
      done = true;
      var data = ensureMeta(loadData());
      if (won) {
        markWon();
        data.blanks.streak = (data.blanks.streak || 0) + 1;
        if (data.blanks.streak > (data.blanks.bestStreak || 0)) {
          data.blanks.bestStreak = data.blanks.streak;
        }
        saveData(data);
        dataBl = data.blanks;
        setStatus("play-status", "Word revealed — " + p.word.toUpperCase() + ".", null);
        toast("Word revealed");
        wordEl.classList.add("is-win");
        if (misses === 0) unlockAchievement("perfect");
        if (window.Fx) { window.Fx.confetti(32); window.Fx.sfx.win(); }
        if (p.daily) markDailyDone(0);
      } else {
        data.blanks.streak = 0;
        saveData(data);
        dataBl = data.blanks;
        setStatus("play-status", "It was " + p.word.toUpperCase() + ".", "warn");
        if (window.Fx) window.Fx.sfx.invalid();
      }
      setPlayRootPhase("result");
      state.phase = "result";
      paintWord(!won);
      paintKb();
      paintMissMeter();
      endHost.innerHTML = "";
      showRoundEnd(endHost, {
        won: won,
        title: won ? "Word revealed" : "Out of misses",
        scoreText: p.word.toUpperCase(),
        meta: "Misses " + misses + " / " + p.maxMisses
      });
      paintTrophyList();
    }

    function refresh() {
      var complete = paintWord(false);
      if (!done && complete) finishRound(true);
      else if (!done && misses >= p.maxMisses) finishRound(false);
    }

    function guess(ch) {
      if (done || revealed[ch] || revealed["_" + ch]) return;
      if (p.word.indexOf(ch) !== -1) {
        revealed[ch] = 1;
        if (window.Fx) { window.Fx.sfx.valid(); window.Fx.pop(wordEl); }
      } else {
        revealed["_" + ch] = 1;
        misses++;
        if (window.Fx) window.Fx.sfx.invalid();
      }
      paintKb();
      refresh();
    }

    function paintKb() {
      if (!showOsk) return;
      kb.innerHTML = "";
      ["qwertyuiop", "asdfghjkl", "zxcvbnm"].forEach(function (letters, rowIndex) {
        var row = document.createElement("div");
        row.className = "kb-row";
        if (rowIndex === 2) {
          var shift = document.createElement("button");
          shift.type = "button";
          shift.className = "kb-key kb-fn";
          shift.textContent = "SHIFT";
          shift.disabled = true;
          row.appendChild(shift);
        }
        for (var i = 0; i < letters.length; i++) {
          var ch = letters[i];
          var key = document.createElement("button");
          key.type = "button";
          key.className = "kb-key";
          key.textContent = ch;
          if (revealed[ch]) {
            key.classList.add("hit");
            key.disabled = true;
          }
          if (revealed["_" + ch]) {
            key.classList.add("miss");
            key.disabled = true;
          }
          if (done) key.disabled = true;
          key.addEventListener("click", function (letter) {
            return function () { guess(letter); };
          }(ch));
          row.appendChild(key);
        }
        if (rowIndex === 2) {
          var back = document.createElement("button");
          back.type = "button";
          back.className = "kb-key kb-fn";
          back.textContent = "⌫";
          back.setAttribute("aria-label", "Backspace");
          back.disabled = true;
          row.appendChild(back);
        }
        kb.appendChild(row);
      });
    }

    function blanksKey(e) {
      if (state.mode.id !== "blanks" || state.phase !== "play") return;
      if (!/^[a-zA-Z]$/.test(e.key)) return;
      e.preventDefault();
      guess(e.key.toLowerCase());
    }
    document.addEventListener("keydown", blanksKey);
    state.session._cleanup = function () {
      document.removeEventListener("keydown", blanksKey);
    };

    paintKb();
    refresh();
  }

  function renderCrossword(root) {
    if (!window.CrosswordMode) {
      setStatus("play-status", "Crossword failed to load.", "bad");
      return;
    }
    var handle = window.CrosswordMode.mount({
      root: root,
      puzzle: state.session.puzzle,
      osk: wantsOnScreenKeyboard(),
      toast: toast,
      setStatus: function (msg, kind) { setStatus("play-status", msg, kind); },
      onRoundEnd: function (info) {
        state.phase = "result";
        setPlayRootPhase("result");
        if (info.won) {
          markWon();
          unlockAchievement("crossword");
          if (!info.hints && !info.shownWords) unlockAchievement("clean_cross");
        }
        var help = info.hints + info.shownWords;
        showRoundEnd(info.endHost, {
          won: info.won,
          title: info.won ? "Crossword complete" : "Answers shown",
          scoreText: info.words + " words",
          meta: info.won
            ? (help ? "Help used " + help + " time" + (help === 1 ? "" : "s") : "No help used")
            : "Try a fresh grid"
        });
        paintTrophyList();
      }
    });
    state.session._cleanup = handle.cleanup;
  }

  /* ---------------------------------------------------------------- boot */

  /** Start-up screen: stays at least ~1.8s from page start so the animation can play. */
  function hideBoot() {
    var el = $("boot");
    if (!el) return;
    var reduce = false;
    try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (err) { /* ignore */ }
    function remove() { if (el.parentNode) el.parentNode.removeChild(el); }
    if (reduce) { remove(); return; }
    var wait = Math.max(0, 1800 - (window.performance && performance.now ? performance.now() : 0));
    window.setTimeout(function () {
      el.classList.add("leaving");
      window.setTimeout(remove, 520);
    }, wait);
  }

  function boot() {
    wireSettings();

    if (!window.Dict || !window.Dict.sizes.all) {
      setStatus("hub-status", "Dictionary failed to load.", "bad");
    }

    $("btn-back").addEventListener("click", goBack);
    window.addEventListener("resize", syncLayout);
    window.addEventListener("orientationchange", syncLayout);
    if (window.Fit) {
      window.Fit.watch(document.querySelector(".hub-exact-wrap"));
      window.Fit.watch($("play-root"));
    }

    var dailyBtn = $("btn-daily");
    if (dailyBtn) {
      dailyBtn.addEventListener("click", function () {
        state.dailyLaunch = true;
        openMode("puzzle");
      });
    }
    var trophiesBtn = $("btn-trophies");
    if (trophiesBtn) {
      trophiesBtn.addEventListener("click", function () {
        if (trophiesOpen) hideTrophiesSheet();
        else {
          if (sheetOpen) hideSettingsSheet();
          showTrophiesSheet();
        }
      });
    }
    function setDock(id) {
      document.querySelectorAll(".exact-dock-btn, .hub-dock-btn").forEach(function (b) {
        b.classList.toggle("is-on", b.getAttribute("data-dock") === id);
      });
    }
    var dockHub = $("dock-hub");
    if (dockHub) {
      dockHub.addEventListener("click", function () {
        setDock("hub");
        showHub();
        window.scrollTo(0, 0);
      });
    }
    var dockGames = $("dock-games");
    if (dockGames) {
      dockGames.addEventListener("click", function () {
        if (sheetOpen) hideSettingsSheet();
        if (trophiesOpen) hideTrophiesSheet();
        showHub();
        showGamesSheet(null);
      });
    }
    var dockStats = $("dock-stats");
    if (dockStats) {
      dockStats.addEventListener("click", function () {
        setDock("stats");
        if (sheetOpen) hideSettingsSheet();
        if (gamesSheetOpen) hideGamesSheet();
        showTrophiesSheet();
      });
    }

    $("btn-clear").addEventListener("click", function () {
      var button = $("btn-clear");
      if (button.getAttribute("data-armed") === "yes") {
        window.Store.clearAll();
        lockLook();
        button.removeAttribute("data-armed");
        button.textContent = "Erase data";
        renderHub();
        toast("Saved data erased.");
        return;
      }
      button.setAttribute("data-armed", "yes");
      button.textContent = "Tap again to erase";
      window.setTimeout(function () {
        button.removeAttribute("data-armed");
        button.textContent = "Erase data";
      }, 4000);
    });

    var howHost = $("settings-how");
    if (howHost) {
      howHost.innerHTML = "";
      MODES.forEach(function (mode) {
        var block = document.createElement("div");
        block.className = "settings-how-block";
        var h = document.createElement("p");
        h.className = "settings-how-title";
        h.textContent = mode.name;
        block.appendChild(h);
        var ol = document.createElement("ol");
        ol.className = "how-steps";
        (HOW[mode.id] || [mode.blurb]).forEach(function (line) {
          var li = document.createElement("li");
          li.textContent = line;
          ol.appendChild(li);
        });
        block.appendChild(ol);
        howHost.appendChild(block);
      });
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).catch(function () {});
    }

    showHub();
    hideBoot();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

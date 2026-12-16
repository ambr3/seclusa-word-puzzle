/*
 * Crossword logic: reads the clue bank, builds a connected grid, numbers it.
 * No DOM. Loaded as (function (global) {...})(window) so tests can run it too.
 */
(function (global) {
  "use strict";

  var LEVELS = {
    easy:   { size: 9,  words: 7,  minLen: 3, maxLen: 6 },
    medium: { size: 11, words: 11, minLen: 3, maxLen: 8 },
    hard:   { size: 13, words: 15, minLen: 4, maxLen: 10 }
  };

  var CAT_NAMES = {
    animals: "Animals", birds: "Birds", creatures: "Creatures", plants: "Plants",
    fruit: "Fruit", vegetables: "Vegetables", food: "Food", drinks: "Drinks",
    body: "Body", countries: "Countries", capitals: "Capitals", geography: "Geography",
    space: "Space", weather: "Weather", science: "Science", maths: "Maths",
    home: "Home", clothes: "Clothes", transport: "Transport", music: "Music",
    arts: "Arts", sport: "Sport & games", tech: "Technology", words: "Words",
    time: "Time", colours: "Colours", places: "Places", jobs: "Jobs"
  };

  var bankCache = null;

  /** ClueBank is a flat list: category, text, category, text, ... */
  function parseBank(raw) {
    var list = [];
    var seen = Object.create(null);
    for (var i = 0; i + 1 < raw.length; i += 2) {
      var cat = String(raw[i]);
      var lines = String(raw[i + 1]).split("\n");
      for (var j = 0; j < lines.length; j++) {
        var line = lines[j];
        var bar = line.indexOf("|");
        if (bar < 2) continue;
        var answer = line.slice(0, bar).trim().toUpperCase();
        var clue = line.slice(bar + 1).trim();
        if (!/^[A-Z]{3,12}$/.test(answer) || !clue) continue;
        if (seen[answer]) continue;
        seen[answer] = 1;
        list.push({ answer: answer, clue: clue, cat: cat, catName: CAT_NAMES[cat] || cat });
      }
    }
    return list;
  }

  function getBank() {
    if (!bankCache) bankCache = parseBank(global.ClueBank || []);
    return bankCache;
  }

  function shuffle(list, rnd) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function newGrid(n) {
    var g = [];
    for (var r = 0; r < n; r++) {
      var row = [];
      for (var c = 0; c < n; c++) row.push({ ch: "", across: false, down: false });
      g.push(row);
    }
    return g;
  }

  /** Score a placement, or return -1 if it is not allowed. */
  function tryPlace(g, n, word, r, c, dir, first) {
    var dr = dir === "down" ? 1 : 0;
    var dc = dir === "across" ? 1 : 0;
    var len = word.length;
    var er = r + dr * (len - 1);
    var ec = c + dc * (len - 1);
    if (r < 0 || c < 0 || er >= n || ec >= n) return -1;
    var br = r - dr, bc = c - dc;
    var ar = er + dr, ac = ec + dc;
    if (br >= 0 && bc >= 0 && g[br][bc].ch) return -1;
    if (ar < n && ac < n && g[ar][ac].ch) return -1;
    var cross = 0;
    for (var i = 0; i < len; i++) {
      var rr = r + dr * i, cc = c + dc * i;
      var cell = g[rr][cc];
      if (cell.ch) {
        if (cell.ch !== word[i]) return -1;
        if (dir === "across" ? cell.across : cell.down) return -1;
        cross++;
      } else {
        var s1r = rr + dc, s1c = cc + dr;
        var s2r = rr - dc, s2c = cc - dr;
        if (s1r < n && s1c < n && g[s1r][s1c].ch) return -1;
        if (s2r >= 0 && s2c >= 0 && g[s2r][s2c].ch) return -1;
      }
    }
    if (!first && cross === 0) return -1;
    if (cross === len) return -1;
    return cross;
  }

  function commit(g, word, r, c, dir) {
    var dr = dir === "down" ? 1 : 0;
    var dc = dir === "across" ? 1 : 0;
    for (var i = 0; i < word.length; i++) {
      var cell = g[r + dr * i][c + dc * i];
      cell.ch = word[i];
      if (dir === "across") cell.across = true; else cell.down = true;
    }
  }

  function attempt(pool, n, target, rnd) {
    var g = newGrid(n);
    var placed = [];
    var queue = shuffle(pool, rnd);
    var seed = null;
    var qi;
    for (qi = 0; qi < queue.length; qi++) {
      if (queue[qi].answer.length >= Math.min(6, n - 2)) { seed = queue.splice(qi, 1)[0]; break; }
    }
    if (!seed) seed = queue.shift();
    var sdir = rnd() < 0.5 ? "across" : "down";
    var mid = Math.floor(n / 2);
    var sr = sdir === "across" ? mid : Math.max(0, Math.floor((n - seed.answer.length) / 2));
    var sc = sdir === "across" ? Math.max(0, Math.floor((n - seed.answer.length) / 2)) : mid;
    if (tryPlace(g, n, seed.answer, sr, sc, sdir, true) < 0) return placed;
    commit(g, seed.answer, sr, sc, sdir);
    placed.push({ entry: seed, row: sr, col: sc, dir: sdir });

    for (var pass = 0; pass < 3 && placed.length < target; pass++) {
      for (qi = 0; qi < queue.length && placed.length < target; qi++) {
        var e = queue[qi];
        if (!e) continue;
        var best = [];
        var bestScore = 0;
        var dirs = ["across", "down"];
        for (var d = 0; d < 2; d++) {
          var dir = dirs[d];
          for (var r = 0; r < n; r++) {
            for (var c = 0; c < n; c++) {
              var s = tryPlace(g, n, e.answer, r, c, dir, false);
              if (s < 1) continue;
              if (s > bestScore) { bestScore = s; best = [[r, c, dir]]; }
              else if (s === bestScore) best.push([r, c, dir]);
            }
          }
        }
        if (best.length) {
          var pick = best[Math.floor(rnd() * best.length)];
          commit(g, e.answer, pick[0], pick[1], pick[2]);
          placed.push({ entry: e, row: pick[0], col: pick[1], dir: pick[2] });
          queue[qi] = null;
        }
      }
    }
    return placed;
  }

  /** Crop to the used area and number the clues. */
  function finish(placed) {
    var minR = 99, minC = 99, maxR = -1, maxC = -1;
    placed.forEach(function (p) {
      var len = p.entry.answer.length;
      var er = p.row + (p.dir === "down" ? len - 1 : 0);
      var ec = p.col + (p.dir === "across" ? len - 1 : 0);
      if (p.row < minR) minR = p.row;
      if (p.col < minC) minC = p.col;
      if (er > maxR) maxR = er;
      if (ec > maxC) maxC = ec;
    });
    var h = maxR - minR + 1;
    var w = maxC - minC + 1;
    var cells = [];
    for (var r = 0; r < h; r++) {
      var row = [];
      for (var c = 0; c < w; c++) row.push({ ch: "", num: 0 });
      cells.push(row);
    }
    var words = placed.map(function (p) {
      return {
        answer: p.entry.answer,
        clue: p.entry.clue,
        cat: p.entry.catName,
        row: p.row - minR,
        col: p.col - minC,
        dir: p.dir,
        num: 0
      };
    });
    words.forEach(function (wd) {
      for (var i = 0; i < wd.answer.length; i++) {
        var rr = wd.row + (wd.dir === "down" ? i : 0);
        var cc = wd.col + (wd.dir === "across" ? i : 0);
        cells[rr][cc].ch = wd.answer[i];
      }
    });
    var num = 0;
    for (var r2 = 0; r2 < h; r2++) {
      for (var c2 = 0; c2 < w; c2++) {
        var starts = words.filter(function (wd) { return wd.row === r2 && wd.col === c2; });
        if (!starts.length) continue;
        num++;
        cells[r2][c2].num = num;
        starts.forEach(function (wd) { wd.num = num; });
      }
    }
    words.sort(function (a, b) { return a.num - b.num || (a.dir === "across" ? -1 : 1); });
    return { w: w, h: h, cells: cells, words: words };
  }

  /** rnd: () => [0,1). Returns { w, h, cells, words, difficulty } or null. */
  function make(rnd, opts) {
    var diff = opts && LEVELS[opts.difficulty] ? opts.difficulty : "medium";
    var lv = LEVELS[diff];
    var bank = (opts && opts.bank) || getBank();
    var pool = bank.filter(function (e) {
      return e.answer.length >= lv.minLen && e.answer.length <= lv.maxLen;
    });
    if (pool.length < lv.words) return null;
    var best = null;
    for (var t = 0; t < 40; t++) {
      var placed = attempt(pool, lv.size, lv.words, rnd);
      if (!best || placed.length > best.length) best = placed;
      if (best.length >= lv.words) break;
    }
    if (!best || best.length < 4) return null;
    var out = finish(best);
    out.difficulty = diff;
    return out;
  }

  /** Every maximal run of 2+ letters must be exactly one listed word. */
  function validate(puz) {
    var errors = [];
    var listed = Object.create(null);
    puz.words.forEach(function (wd) { listed[wd.dir + ":" + wd.row + ":" + wd.col] = wd.answer; });
    function scan(dir) {
      var outer = dir === "across" ? puz.h : puz.w;
      var inner = dir === "across" ? puz.w : puz.h;
      for (var a = 0; a < outer; a++) {
        var run = "", sr = 0, sc = 0;
        for (var b = 0; b <= inner; b++) {
          var r = dir === "across" ? a : b;
          var c = dir === "across" ? b : a;
          var ch = b < inner ? puz.cells[r][c].ch : "";
          if (ch) {
            if (!run) { sr = r; sc = c; }
            run += ch;
          } else {
            if (run.length > 1 && listed[dir + ":" + sr + ":" + sc] !== run) {
              errors.push("stray " + dir + " run " + run);
            }
            run = "";
          }
        }
      }
    }
    scan("across");
    scan("down");
    return errors;
  }

  global.Crossword = {
    LEVELS: LEVELS,
    parseBank: parseBank,
    getBank: getBank,
    make: make,
    validate: validate
  };
})(window);

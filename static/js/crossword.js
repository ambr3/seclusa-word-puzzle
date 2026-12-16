/*
 * Crossword mode UI. Pure DOM, no network. Needs window.Crossword (crossword-logic.js).
 *
 *   var handle = window.CrosswordMode.mount({
 *     root, puzzle, osk, toast, setStatus, onRoundEnd
 *   });
 *   handle.cleanup();
 *
 * Help:
 *   LETTER  — fills the selected square.
 *   CHECK   — marks wrong letters.
 *   WORD    — press three times to fill the whole current word.
 *   ALL     — press three times to show every answer (round ends, no win).
 */
(function (global) {
  "use strict";

  var ARM_MS = 3200;

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function mount(opts) {
    var puz = opts.puzzle;
    var root = opts.root;
    var toast = opts.toast || function () {};
    var setStatus = opts.setStatus || function () {};
    var fx = global.Fx || null;
    var W = puz.w, H = puz.h;

    var fill = [], locked = [], bad = [];
    var wordAt = [];
    var r, c;
    for (r = 0; r < H; r++) {
      fill.push([]); locked.push([]); bad.push([]); wordAt.push([]);
      for (c = 0; c < W; c++) {
        fill[r].push(""); locked[r].push(false); bad[r].push(false);
        wordAt[r].push({ across: -1, down: -1 });
      }
    }
    puz.words.forEach(function (wd, i) {
      wd.idx = i;
      for (var k = 0; k < wd.answer.length; k++) {
        var rr = wd.row + (wd.dir === "down" ? k : 0);
        var cc = wd.col + (wd.dir === "across" ? k : 0);
        wordAt[rr][cc][wd.dir] = i;
      }
    });

    var totalLetters = 0;
    for (r = 0; r < H; r++) for (c = 0; c < W; c++) if (puz.cells[r][c].ch) totalLetters++;

    var sel = { r: puz.words[0].row, c: puz.words[0].col, dir: puz.words[0].dir };
    var done = false;
    var hints = 0;
    var shownWords = 0;
    var timers = [];
    var cellEls = [];
    var clueBtns = [];

    /* ---- DOM ---- */
    var stage = el("div", "play-stage plan-face cw-stage" + (opts.osk ? " cw-has-osk" : ""));
    root.appendChild(stage);
    stage.appendChild(el("h2", "plan-badge", "CROSSWORD"));

    var pills = el("div", "cw-pills");
    var pillWords = el("span", "cw-pill");
    var pillLetters = el("span", "cw-pill");
    var pillHints = el("span", "cw-pill");
    pills.appendChild(pillWords);
    pills.appendChild(pillLetters);
    pills.appendChild(pillHints);
    stage.appendChild(pills);

    var clueBar = el("div", "cw-clue");
    var prevBtn = el("button", "cw-nav", "\u2039");
    prevBtn.type = "button";
    prevBtn.setAttribute("aria-label", "Previous clue");
    var nextBtn = el("button", "cw-nav", "\u203A");
    nextBtn.type = "button";
    nextBtn.setAttribute("aria-label", "Next clue");
    var clueCopy = el("div", "cw-clue-copy");
    var clueHead = el("span", "cw-clue-head");
    var clueText = el("span", "cw-clue-text");
    var clueTopic = el("span", "cw-clue-topic");
    clueCopy.appendChild(clueHead);
    clueCopy.appendChild(clueText);
    clueCopy.appendChild(clueTopic);
    clueBar.appendChild(prevBtn);
    clueBar.appendChild(clueCopy);
    clueBar.appendChild(nextBtn);
    stage.appendChild(clueBar);

    var board = el("div", "cw-board");
    board.style.setProperty("--cols", String(W));
    board.style.setProperty("--rows", String(H));
    var grid = el("div", "cw-grid");
    grid.setAttribute("role", "grid");
    grid.setAttribute("aria-label", "Crossword grid");
    grid.style.gridTemplateColumns = "repeat(" + W + ", minmax(0, 1fr))";
    grid.style.gridTemplateRows = "repeat(" + H + ", minmax(0, auto))";
    board.appendChild(grid);
    stage.appendChild(board);

    for (r = 0; r < H; r++) {
      cellEls.push([]);
      for (c = 0; c < W; c++) {
        var cell = puz.cells[r][c];
        if (!cell.ch) {
          var gap = el("span", "cw-gap");
          gap.setAttribute("aria-hidden", "true");
          grid.appendChild(gap);
          cellEls[r].push(null);
          continue;
        }
        var btn = el("button", "cw-cell");
        btn.type = "button";
        if (cell.num) btn.appendChild(el("span", "cw-num", String(cell.num)));
        btn.appendChild(el("span", "cw-ch"));
        btn.addEventListener("click", (function (rr, cc) {
          return function () { onCellClick(rr, cc); };
        })(r, c));
        grid.appendChild(btn);
        cellEls[r].push(btn);
      }
    }

    var tools = el("div", "cw-tools");
    var hintBtn = el("button", "cw-tool", "HINT");
    hintBtn.type = "button";
    hintBtn.setAttribute("aria-label", "Hint: show the letter in the selected square");
    var checkBtn = el("button", "cw-tool", "CHECK");
    checkBtn.type = "button";
    checkBtn.setAttribute("aria-label", "Check: mark wrong letters");
    var wordBtn = el("button", "cw-tool cw-triple", "SHOW WORD");
    wordBtn.type = "button";
    var allBtn = el("button", "cw-tool cw-triple cw-all", "SHOW ALL");
    allBtn.type = "button";
    tools.appendChild(hintBtn);
    tools.appendChild(checkBtn);
    tools.appendChild(wordBtn);
    tools.appendChild(allBtn);
    var listBtn = el("button", "cw-tool cw-list-btn", "CLUES");
    listBtn.type = "button";
    listBtn.setAttribute("aria-label", "Show the list of clues");
    tools.appendChild(listBtn);
    stage.appendChild(tools);
    var toolNote = el("p", "cw-note", "WORD and ALL: press three times");
    stage.appendChild(toolNote);

    var kbHost = null;
    if (opts.osk) {
      kbHost = el("div", "cw-kb kb");
      stage.appendChild(kbHost);
    }

    var endHost = el("div", "cw-end");
    stage.appendChild(endHost);

    var lists = el("div", "cw-lists");
    var listAcross = el("div", "cw-list");
    var listDown = el("div", "cw-list");
    listAcross.appendChild(el("h3", "cw-list-head", "ACROSS"));
    listDown.appendChild(el("h3", "cw-list-head", "DOWN"));
    lists.appendChild(listAcross);
    lists.appendChild(listDown);
    stage.appendChild(lists);

    puz.words.forEach(function (wd) {
      var item = el("button", "cw-item");
      item.type = "button";
      item.appendChild(el("span", "cw-item-num", String(wd.num)));
      item.appendChild(el("span", "cw-item-text", wd.clue + " (" + wd.answer.length + ")"));
      item.addEventListener("click", function () {
        selectWord(wd.idx);
        if (stage.classList.contains("cw-show-lists") && listBtn) listBtn.click();
      });
      (wd.dir === "across" ? listAcross : listDown).appendChild(item);
      clueBtns[wd.idx] = item;
    });

    /* ---- helpers ---- */
    function wordIndexAt(rr, cc, dir) {
      return wordAt[rr][cc][dir];
    }

    function activeWord() {
      var i = wordIndexAt(sel.r, sel.c, sel.dir);
      if (i < 0) {
        sel.dir = sel.dir === "across" ? "down" : "across";
        i = wordIndexAt(sel.r, sel.c, sel.dir);
      }
      return i < 0 ? null : puz.words[i];
    }

    function wordCells(wd) {
      var out = [];
      for (var k = 0; k < wd.answer.length; k++) {
        out.push([wd.row + (wd.dir === "down" ? k : 0), wd.col + (wd.dir === "across" ? k : 0)]);
      }
      return out;
    }

    function wordSolved(wd) {
      var cells = wordCells(wd);
      for (var k = 0; k < cells.length; k++) {
        if (fill[cells[k][0]][cells[k][1]] !== wd.answer[k]) return false;
      }
      return true;
    }

    function counts() {
      var filled = 0, solvedWords = 0;
      for (var rr = 0; rr < H; rr++) {
        for (var cc = 0; cc < W; cc++) if (fill[rr][cc]) filled++;
      }
      puz.words.forEach(function (wd) { if (wordSolved(wd)) solvedWords++; });
      return { filled: filled, solved: solvedWords };
    }

    function later(fn, ms) {
      var id = window.setTimeout(fn, ms);
      timers.push(id);
      return id;
    }

    /* ---- paint ---- */
    function paint() {
      var wd = activeWord();
      var inWord = Object.create(null);
      if (wd) wordCells(wd).forEach(function (p) { inWord[p[0] + "," + p[1]] = true; });
      for (var rr = 0; rr < H; rr++) {
        for (var cc = 0; cc < W; cc++) {
          var b = cellEls[rr][cc];
          if (!b) continue;
          b.querySelector(".cw-ch").textContent = fill[rr][cc];
          b.classList.toggle("sel", !done && rr === sel.r && cc === sel.c);
          b.classList.toggle("in-word", !done && !!inWord[rr + "," + cc] && !(rr === sel.r && cc === sel.c));
          b.classList.toggle("locked", locked[rr][cc]);
          b.classList.toggle("bad", bad[rr][cc]);
          b.disabled = done;
          var label = "Row " + (rr + 1) + ", column " + (cc + 1) + (fill[rr][cc] ? ", " + fill[rr][cc] : ", empty");
          b.setAttribute("aria-label", label);
        }
      }
      if (wd) {
        clueHead.textContent = wd.num + " " + wd.dir.toUpperCase() + " \u00B7 " + wd.answer.length + " LETTERS";
        clueText.textContent = wd.clue;
        clueTopic.textContent = "Topic: " + wd.cat;
      }
      puz.words.forEach(function (w) {
        var btn = clueBtns[w.idx];
        btn.classList.toggle("is-active", !!wd && wd.idx === w.idx);
        btn.classList.toggle("is-done", wordSolved(w));
        btn.disabled = done;
      });
      var n = counts();
      pillWords.textContent = "WORDS " + n.solved + "/" + puz.words.length;
      pillLetters.textContent = "LETTERS " + n.filled + "/" + totalLetters;
      pillHints.textContent = "HELP " + (hints + shownWords);
      [hintBtn, checkBtn, wordBtn, allBtn, listBtn, prevBtn, nextBtn].forEach(function (b) { b.disabled = done; });
      if (kbHost) {
        var keys = kbHost.querySelectorAll(".kb-key");
        for (var k = 0; k < keys.length; k++) keys[k].disabled = done;
      }
    }

    /* ---- selection ---- */
    function selectCell(rr, cc) {
      if (!puz.cells[rr] || !puz.cells[rr][cc] || !puz.cells[rr][cc].ch) return;
      sel.r = rr;
      sel.c = cc;
      if (wordIndexAt(rr, cc, sel.dir) < 0) sel.dir = sel.dir === "across" ? "down" : "across";
    }

    function onCellClick(rr, cc) {
      if (done) return;
      if (fx) fx.sfx.tap();
      if (sel.r === rr && sel.c === cc) {
        var other = sel.dir === "across" ? "down" : "across";
        if (wordIndexAt(rr, cc, other) >= 0) sel.dir = other;
      } else {
        selectCell(rr, cc);
      }
      paint();
    }

    function firstOpen(wd) {
      var cells = wordCells(wd);
      for (var k = 0; k < cells.length; k++) {
        if (fill[cells[k][0]][cells[k][1]] !== wd.answer[k]) return cells[k];
      }
      return cells[0];
    }

    function selectWord(idx) {
      if (done) return;
      var wd = puz.words[idx];
      if (!wd) return;
      var p = firstOpen(wd);
      sel.r = p[0];
      sel.c = p[1];
      sel.dir = wd.dir;
      paint();
    }

    function stepWord(delta) {
      var wd = activeWord();
      var i = wd ? wd.idx : 0;
      var n = puz.words.length;
      selectWord((i + delta + n) % n);
    }

    function moveBy(dr, dc) {
      var rr = sel.r + dr, cc = sel.c + dc;
      while (rr >= 0 && cc >= 0 && rr < H && cc < W) {
        if (puz.cells[rr][cc].ch) {
          sel.r = rr;
          sel.c = cc;
          if (wordIndexAt(rr, cc, sel.dir) < 0) sel.dir = sel.dir === "across" ? "down" : "across";
          return;
        }
        rr += dr;
        cc += dc;
      }
    }

    function stepInWord(delta) {
      var wd = activeWord();
      if (!wd) return false;
      var cells = wordCells(wd);
      for (var k = 0; k < cells.length; k++) {
        if (cells[k][0] === sel.r && cells[k][1] === sel.c) {
          var n = cells[k + delta];
          if (!n) return false;
          sel.r = n[0];
          sel.c = n[1];
          return true;
        }
      }
      return false;
    }

    /* ---- entry ---- */
    function typeLetter(ch) {
      if (done) return;
      if (!locked[sel.r][sel.c]) {
        fill[sel.r][sel.c] = ch;
        bad[sel.r][sel.c] = false;
        if (fx) fx.sfx.tap();
      }
      stepInWord(1);
      paint();
      checkComplete();
    }

    function backspace() {
      if (done) return;
      if (fill[sel.r][sel.c] && !locked[sel.r][sel.c]) {
        fill[sel.r][sel.c] = "";
        bad[sel.r][sel.c] = false;
      } else if (stepInWord(-1)) {
        if (!locked[sel.r][sel.c]) {
          fill[sel.r][sel.c] = "";
          bad[sel.r][sel.c] = false;
        }
      }
      paint();
    }

    function checkComplete() {
      var n = counts();
      if (n.filled < totalLetters) {
        setStatus(n.filled + " of " + totalLetters + " letters.", null);
        return;
      }
      if (n.solved === puz.words.length) {
        finishRound(true, false);
      } else {
        var wrong = 0;
        for (var rr = 0; rr < H; rr++) {
          for (var cc = 0; cc < W; cc++) {
            if (puz.cells[rr][cc].ch && fill[rr][cc] !== puz.cells[rr][cc].ch) wrong++;
          }
        }
        setStatus("All filled, but " + wrong + " letter" + (wrong === 1 ? " is" : "s are") + " wrong. Try CHECK.", "warn");
        if (fx) fx.sfx.invalid();
      }
    }

    /* ---- help ---- */
    function giveHint() {
      if (done) return;
      var ans = puz.cells[sel.r][sel.c].ch;
      if (fill[sel.r][sel.c] === ans) {
        // already right: hint the next open square, this word first, then the next unsolved word
        var wd = activeWord();
        var open = wd && firstOpen(wd);
        if (!open || fill[open[0]][open[1]] === puz.cells[open[0]][open[1]].ch) {
          open = null;
          for (var s = 1; s <= puz.words.length && !open; s++) {
            var cand = puz.words[((wd ? wd.idx : 0) + s) % puz.words.length];
            if (!wordSolved(cand)) {
              open = firstOpen(cand);
              sel.dir = cand.dir;
            }
          }
          if (!open) {
            toast("Everything is right");
            return;
          }
        }
        sel.r = open[0];
        sel.c = open[1];
        ans = puz.cells[sel.r][sel.c].ch;
      }
      fill[sel.r][sel.c] = ans;
      locked[sel.r][sel.c] = true;
      bad[sel.r][sel.c] = false;
      hints++;
      if (fx) fx.sfx.valid();
      stepInWord(1);
      paint();
      checkComplete();
    }

    function runCheck() {
      if (done) return;
      var wrong = 0, any = 0;
      for (var rr = 0; rr < H; rr++) {
        for (var cc = 0; cc < W; cc++) {
          bad[rr][cc] = false;
          if (!puz.cells[rr][cc].ch || !fill[rr][cc]) continue;
          any++;
          if (fill[rr][cc] !== puz.cells[rr][cc].ch) { bad[rr][cc] = true; wrong++; }
        }
      }
      paint();
      if (!any) toast("Nothing to check yet");
      else if (!wrong) { toast("All correct so far"); if (fx) fx.sfx.valid(); }
      else {
        toast(wrong + " wrong letter" + (wrong === 1 ? "" : "s") + " marked");
        if (fx) fx.sfx.invalid();
      }
    }

    function showWord() {
      var wd = activeWord();
      if (!wd || done) return;
      wordCells(wd).forEach(function (p, k) {
        fill[p[0]][p[1]] = wd.answer[k];
        locked[p[0]][p[1]] = true;
        bad[p[0]][p[1]] = false;
      });
      shownWords++;
      if (fx) fx.sfx.valid();
      toast(wd.answer);
      paint();
      checkComplete();
    }

    function showAll() {
      if (done) return;
      for (var rr = 0; rr < H; rr++) {
        for (var cc = 0; cc < W; cc++) {
          if (!puz.cells[rr][cc].ch) continue;
          fill[rr][cc] = puz.cells[rr][cc].ch;
          locked[rr][cc] = true;
          bad[rr][cc] = false;
        }
      }
      finishRound(false, true);
    }

    /** Press three times; resets if you stop. */
    function triple(btn, label, action) {
      var presses = 0;
      var timer = 0;
      function reset() {
        presses = 0;
        btn.classList.remove("armed");
        btn.textContent = label;
      }
      btn.addEventListener("click", function () {
        if (done) return;
        presses++;
        window.clearTimeout(timer);
        if (presses >= 3) {
          reset();
          action();
          return;
        }
        btn.classList.add("armed");
        btn.textContent = (3 - presses) + " MORE";
        if (fx) fx.sfx.tap();
        timer = later(reset, ARM_MS);
      });
      return reset;
    }

    /* ---- end ---- */
    function finishRound(won, revealedAll) {
      if (done) return;
      done = true;
      stage.classList.add("cw-done");
      if (won) {
        setStatus("Crossword complete.", null);
        if (fx) { fx.confetti(40); fx.sfx.win(); }
      } else {
        setStatus("Answers shown.", "warn");
      }
      paint();
      if (opts.onRoundEnd) {
        opts.onRoundEnd({
          won: won,
          revealedAll: !!revealedAll,
          hints: hints,
          shownWords: shownWords,
          words: puz.words.length,
          endHost: endHost
        });
      }
      try { endHost.scrollIntoView({ block: "nearest" }); } catch (err) { /* ignore */ }
    }

    /* ---- wiring ---- */
    listBtn.addEventListener("click", function () {
      var on = stage.classList.toggle("cw-show-lists");
      listBtn.textContent = on ? "KEYS" : "CLUES";
      listBtn.setAttribute("aria-label", on ? "Show the keyboard" : "Show the list of clues");
      if (global.Fit) global.Fit.run();
    });
    hintBtn.addEventListener("click", giveHint);
    checkBtn.addEventListener("click", runCheck);
    prevBtn.addEventListener("click", function () { stepWord(-1); });
    nextBtn.addEventListener("click", function () { stepWord(1); });
    triple(wordBtn, "SHOW WORD", showWord);
    triple(allBtn, "SHOW ALL", showAll);

    if (kbHost) {
      ["qwertyuiop", "asdfghjkl", "zxcvbnm"].forEach(function (letters, rowIndex) {
        var row = el("div", "kb-row");
        for (var i = 0; i < letters.length; i++) {
          var key = el("button", "kb-key", letters[i]);
          key.type = "button";
          key.addEventListener("click", (function (ch) {
            return function () { typeLetter(ch.toUpperCase()); };
          })(letters[i]));
          row.appendChild(key);
        }
        if (rowIndex === 2) {
          var back = el("button", "kb-key kb-fn", "\u232B");
          back.type = "button";
          back.setAttribute("aria-label", "Backspace");
          back.addEventListener("click", backspace);
          row.appendChild(back);
        }
        kbHost.appendChild(row);
      });
    }

    function onKey(e) {
      if (done || !document.body.contains(root)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector(".sheet.open")) return;
      var k = e.key;
      if (/^[a-zA-Z]$/.test(k)) { e.preventDefault(); typeLetter(k.toUpperCase()); }
      else if (k === "Backspace") { e.preventDefault(); backspace(); }
      else if (k === "ArrowLeft") { e.preventDefault(); sel.dir = "across"; moveBy(0, -1); paint(); }
      else if (k === "ArrowRight") { e.preventDefault(); sel.dir = "across"; moveBy(0, 1); paint(); }
      else if (k === "ArrowUp") { e.preventDefault(); sel.dir = "down"; moveBy(-1, 0); paint(); }
      else if (k === "ArrowDown") { e.preventDefault(); sel.dir = "down"; moveBy(1, 0); paint(); }
    }
    document.addEventListener("keydown", onKey);

    /* Landscape: the board gets every pixel of height it can. */
    function sizeBoard() {
      if (!document.documentElement.classList.contains("cw-land")) {
        board.style.removeProperty("--cell");
        return;
      }
      var gap = 3, pad = 16;
      // Fit may be zooming the root; size from the real room so the two never chase each other.
      var zoom = parseFloat(root.style.zoom) || 1;
      var availH = stage.clientHeight * zoom;
      var availW = stage.clientWidth * zoom * 0.58;
      if (availH < 80 || availW < 80) return;
      var cell = Math.floor(Math.min(
        (availH - pad - (H - 1) * gap) / H,
        (availW - pad - (W - 1) * gap) / W,
        60
      ));
      if (cell < 12) cell = 12;
      board.style.setProperty("--cell", cell + "px");
    }
    var sizeQueued = false;
    function queueSize() {
      if (sizeQueued) return;
      sizeQueued = true;
      window.requestAnimationFrame(function () { sizeQueued = false; sizeBoard(); });
    }
    var sizeRO = global.ResizeObserver ? new global.ResizeObserver(queueSize) : null;
    if (sizeRO) sizeRO.observe(stage);
    window.addEventListener("resize", queueSize);
    window.addEventListener("cw-layout", queueSize);
    if (global.Fit) global.Fit.watch(lists, { min: 0.72 });
    queueSize();

    paint();
    setStatus("0 of " + totalLetters + " letters.", null);

    return {
      cleanup: function () {
        window.removeEventListener("resize", queueSize);
        window.removeEventListener("cw-layout", queueSize);
        if (sizeRO) sizeRO.disconnect();
        if (global.Fit) global.Fit.unwatch(lists);
        document.removeEventListener("keydown", onKey);
        timers.forEach(function (id) { window.clearTimeout(id); });
        timers = [];
      }
    };
  }

  global.CrosswordMode = { mount: mount };
})(window);

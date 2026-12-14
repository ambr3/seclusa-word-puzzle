/*
 * Juicy feedback — floaters, shake, pop, confetti, soft Web Audio.
 * Offline only. Honours prefers-reduced-motion and Store sounds setting.
 */

(function () {
  "use strict";

  var audioCtx = null;
  var layer = null;

  function reducedMotion() {
    try {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (err) {
      return false;
    }
  }

  function soundsOn() {
    try {
      var s = window.Store && window.Store.getSettings ? window.Store.getSettings() : null;
      if (s && s.sounds === false) return false;
    } catch (err) { /* ignore */ }
    return true;
  }

  function ensureLayer() {
    if (layer && layer.parentNode) return layer;
    layer = document.createElement("div");
    layer.className = "fx-layer";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
    return layer;
  }

  function ctx() {
    if (!soundsOn()) return null;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") {
        var resumed = audioCtx.resume();
        if (resumed && typeof resumed.catch === "function") resumed.catch(function () {});
      }
      return audioCtx;
    } catch (err) {
      return null;
    }
  }

  function beep(freq, dur, type, gain) {
    var c = ctx();
    if (!c) return;
    try {
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = type || "sine";
      o.frequency.value = freq;
      g.gain.value = gain == null ? 0.04 : gain;
      o.connect(g);
      g.connect(c.destination);
      var now = c.currentTime;
      g.gain.setValueAtTime(g.gain.value, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      o.start(now);
      o.stop(now + dur + 0.02);
    } catch (err) { /* ignore */ }
  }

  var SFX = {
    tap: function () { beep(520, 0.05, "triangle", 0.03); },
    valid: function () {
      beep(660, 0.07, "sine", 0.045);
      setTimeout(function () { beep(880, 0.09, "sine", 0.04); }, 50);
    },
    invalid: function () { beep(180, 0.12, "sawtooth", 0.03); },
    win: function () {
      beep(523, 0.08, "sine", 0.05);
      setTimeout(function () { beep(659, 0.08, "sine", 0.05); }, 70);
      setTimeout(function () { beep(784, 0.14, "sine", 0.055); }, 140);
    },
    bingo: function () {
      beep(440, 0.08, "square", 0.035);
      setTimeout(function () { beep(660, 0.1, "square", 0.04); }, 60);
      setTimeout(function () { beep(880, 0.16, "sine", 0.05); }, 130);
    }
  };

  function floatScore(anchor, text, kind) {
    var host = ensureLayer();
    var el = document.createElement("span");
    el.className = "fx-float" + (kind ? " fx-float-" + kind : "");
    el.textContent = text;
    var x = window.innerWidth / 2;
    var y = window.innerHeight * 0.38;
    if (anchor && anchor.getBoundingClientRect) {
      var r = anchor.getBoundingClientRect();
      x = r.left + r.width / 2;
      y = r.top + r.height * 0.2;
    }
    el.style.left = Math.round(x) + "px";
    el.style.top = Math.round(y) + "px";
    host.appendChild(el);
    if (reducedMotion()) {
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 80);
      return;
    }
    requestAnimationFrame(function () { el.classList.add("go"); });
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 900);
  }

  function pop(el) {
    if (!el || reducedMotion()) return;
    el.classList.remove("fx-pop");
    void el.offsetWidth;
    el.classList.add("fx-pop");
    setTimeout(function () { el.classList.remove("fx-pop"); }, 220);
  }

  function confetti(count) {
    if (reducedMotion()) return;
    var host = ensureLayer();
    var n = Math.min(48, count || 28);
    var colors = ["#c45e12", "#ffb070", "#1a1a1a", "#fff", "#2f6b4f", "#3b5bdb"];
    for (var i = 0; i < n; i++) {
      var bit = document.createElement("span");
      bit.className = "fx-confetti";
      bit.style.left = (20 + Math.random() * 60) + "vw";
      bit.style.background = colors[i % colors.length];
      bit.style.setProperty("--fx-dx", (Math.random() * 120 - 60) + "px");
      bit.style.setProperty("--fx-rot", (Math.random() * 720 - 360) + "deg");
      bit.style.animationDelay = (Math.random() * 0.15) + "s";
      host.appendChild(bit);
      (function (node) {
        setTimeout(function () {
          if (node.parentNode) node.parentNode.removeChild(node);
        }, 1200);
      })(bit);
    }
  }

  function burst(anchor, label) {
    floatScore(anchor, label || "BINGO", "bingo");
    confetti(36);
    SFX.bingo();
  }

  window.Fx = {
    reducedMotion: reducedMotion,
    soundsOn: soundsOn,
    sfx: SFX,
    floatScore: floatScore,
    pop: pop,
    confetti: confetti,
    burst: burst
  };
})();

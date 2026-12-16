/*
 * Fit: nothing in the app scrolls. If a screen is taller than the room it has,
 * shrink it (CSS zoom) until it fits. Layouts do the real work; this is the net.
 *
 *   Fit.watch(el, { min: 0.4 })   keep el inside its box
 *   Fit.run()                     re-measure now (next frame)
 */
(function (global) {
  "use strict";

  var items = [];
  var queued = false;

  function fitOne(item) {
    var el = item.el;
    if (!el.isConnected) return;
    el.style.zoom = "";
    var room = el.offsetHeight; // layout height: unaffected by a rotated body
    if (room < 4) return;
    if (el.scrollHeight <= el.clientHeight + 1) return;
    var z = Math.max(item.min, room / el.scrollHeight);
    el.style.zoom = String(z);
    for (var i = 0; i < 8 && z > item.min && el.scrollHeight > el.clientHeight + 1; i++) {
      z = Math.max(item.min, z * 0.97);
      el.style.zoom = String(z);
    }
    if (z >= 0.999) el.style.zoom = "";
  }

  function runNow() {
    queued = false;
    items.forEach(fitOne);
  }

  function run() {
    if (queued) return;
    queued = true;
    global.requestAnimationFrame(runNow);
  }

  function watch(el, opts) {
    if (!el) return;
    var item = { el: el, min: (opts && opts.min) || 0.4, ro: null, mo: null };
    items.push(item);
    if (global.ResizeObserver) { item.ro = new global.ResizeObserver(run); item.ro.observe(el); }
    if (global.MutationObserver) {
      item.mo = new global.MutationObserver(run);
      item.mo.observe(el, { childList: true, subtree: true, characterData: true });
    }
    run();
  }

  function unwatch(el) {
    items = items.filter(function (item) {
      if (item.el !== el) return true;
      if (item.ro) item.ro.disconnect();
      if (item.mo) item.mo.disconnect();
      el.style.zoom = "";
      return false;
    });
  }

  global.addEventListener("resize", run);
  global.addEventListener("orientationchange", run);

  global.Fit = { watch: watch, unwatch: unwatch, run: run };
})(window);

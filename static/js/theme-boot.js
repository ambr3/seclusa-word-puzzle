/*
 * Word Puzzle look — fixed white + orange. No user theme.
 * Does not read or write shared ssc.pref_key_* keys (sibling apps keep theirs).
 */
(function () {
  try {
    var root = document.documentElement;
    root.setAttribute("data-theme", "light");
    root.setAttribute("data-bg", "white");
    root.style.colorScheme = "light";
  } catch (err) { /* never throw */ }
})();

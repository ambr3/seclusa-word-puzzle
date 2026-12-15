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
    var look = "orange";
    try {
      var raw = window.localStorage.getItem("wordplay.settings");
      var saved = raw ? JSON.parse(raw) : null;
      if (saved && saved.look === "white") look = "white";
    } catch (e) { /* keep orange */ }
    root.setAttribute("data-look", look);
  } catch (err) { /* never throw */ }
})();

(function () {
  try {
    var t = localStorage.getItem("bawdesk_theme_v1");
    if (t === "light") {
      document.documentElement.setAttribute("data-theme", "light");
      var m = document.getElementById("metaThemeColor");
      if (m) m.setAttribute("content", "#eef2f7");
    }
  } catch (e) {}
})();

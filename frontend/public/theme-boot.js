// Applies the saved colour theme before the first paint, so dark-mode users never see a light
// flash. Loaded synchronously from <head> (a same-origin file keeps the CSP free of inline
// script exceptions). It shares the "converge-theme" localStorage key and the data-theme
// attribute with src/context/ThemeContext.tsx.
(function () {
  try {
    var stored = localStorage.getItem("converge-theme");
    if (stored === "light" || stored === "dark") {
      document.documentElement.setAttribute("data-theme", stored);
    }
  } catch (e) {
    // localStorage can throw in some privacy modes; fall back to the system theme.
  }
})();

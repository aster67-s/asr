/* ASTER theme preference. Load as a normal script in <head> before styles
   to restore saved preference before first paint. No service calls. */
(() => {
  "use strict";
  const root = document.documentElement;
  const key = "aster.theme.v1";
  let light = false;
  try { light = localStorage.getItem(key) === "light"; } catch (_) {}
  root.dataset.theme = light ? "light" : "dark";

  function initialize() {
    const button = document.getElementById("asterThemeToggle");
    if (!button) return;
    function refresh() {
      const label = light ? "التبديل إلى الوضع الليلي" : "التبديل إلى الوضع النهاري";
      button.setAttribute("aria-pressed", String(light));
      button.title = label;
    }
    refresh();
    button.addEventListener("click", () => {
      light = !light;
      root.dataset.theme = light ? "light" : "dark";
      try { localStorage.setItem(key, root.dataset.theme); } catch (_) {}
      refresh();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize, { once: true });
  else initialize();
})();

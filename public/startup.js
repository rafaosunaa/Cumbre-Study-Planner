(() => {
  // This guard must also run when the application module cannot load.
  function startupHelp() {
    const panel = document.getElementById("startup");
    if (!panel) return;
    panel.setAttribute("role", "alert");
    panel.querySelector(".loading-track").remove();
    panel.querySelector("p").textContent =
      panel.dataset.step === "storage"
        ? "El navegador tarda en abrir la agenda local. Cierra las demás pestañas de Cumbre y comprueba que este sitio pueda guardar datos."
        : "No se pudo iniciar Cumbre. Comprueba tu conexión y vuelve a abrir la versión actual.";
    panel.removeAttribute("id");
    panel.querySelector("a").hidden = false;
  }
  setTimeout(startupHelp, 12000);
  window.addEventListener("cumbre:blocked", startupHelp);
  function entryFailure(event) {
    const entry = document.querySelector('script[type="module"][src]');
    if (!entry) return;
    const source = event.filename || event.reason?.stack || "";
    if (event.target !== entry && !source.includes(entry.src)) return;
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", startupHelp, {
        once: true,
      });
    else startupHelp();
  }
  window.addEventListener("error", entryFailure, true);
  window.addEventListener("unhandledrejection", entryFailure);
  document.addEventListener("click", (event) => {
    if (
      event.target instanceof HTMLAnchorElement &&
      event.target.matches(".welcome a")
    )
      event.target.href = "./?recuperar=" + Date.now();
  });

  // Apply the last preference before the main bundle or IndexedDB is ready.
  let appearance;
  try {
    appearance = localStorage.getItem("study-planner:theme");
  } catch {}
  document.documentElement.dataset.mode =
    appearance === "Oscuro" ||
    (appearance !== "Claro" &&
      matchMedia("(prefers-color-scheme: dark)").matches)
      ? "dark"
      : "light";
})();

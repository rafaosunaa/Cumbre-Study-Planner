export function warn(message: string) {
  const dialogs = document.querySelectorAll("dialog[open]");
  const host = (
    dialogs[dialogs.length - 1] ?? document.querySelector("main")
  )?.querySelector<HTMLElement>("[data-feedback]");
  if (!host) return;
  host.classList.add("feedback");
  host.textContent = message;
  host.hidden = false;
  host.scrollIntoView({ block: "nearest" });
}
export function ask(text: string) {
  return new Promise<boolean>((resolve) => {
    const dialog = document.createElement("dialog");
    const previous = document.activeElement;
    const p = document.createElement("p");
    p.textContent = text;
    dialog.append(p);
    for (const name of ["Cancelar", "Confirmar"]) {
      const b = document.createElement("button");
      b.type = "button";
      b.autofocus = name === "Cancelar";
      b.textContent = name;
      b.onclick = () => dialog.close(name);
      dialog.append(b);
    }
    dialog.onclose = () => {
      resolve(dialog.returnValue === "Confirmar");
      dialog.remove();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus();
    };
    document.body.append(dialog);
    dialog.className = document
      .querySelector(".app")
      ?.classList.contains("dark")
      ? "confirmation dark"
      : "confirmation";
    dialog.showModal();
  });
}

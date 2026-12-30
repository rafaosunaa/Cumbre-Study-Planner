import { SyncIssue } from "../data/transfer.ts";
interface Builder {
  setDeveloperKey(key: string): Builder;
  setAppId(id: string): Builder;
  setOAuthToken(key: string): Builder;
  addView(view: string): Builder;
  enableFeature(feature: string): Builder;
  setTitle(title: string): Builder;
  setLocale(locale: string): Builder;
  setCallback(
    cb: (d: { action: string; docs?: { id: string }[] }) => void,
  ): Builder;
  build(): { setVisible(show: boolean): void; dispose(): void };
}
type GoogleWindow = Window & {
  gapi?: {
    load: (
      name: string,
      config: { callback: () => void; onerror: () => void },
    ) => void;
  };
  google?: {
    picker: {
      PickerBuilder: new () => Builder;
      ViewId: { DOCS: string };
      Feature: { MULTISELECT_ENABLED: string };
    };
  };
};
const w = window as GoogleWindow;
let loading: Promise<void> | undefined;
function load() {
  return (loading ??= initialize().finally(() => {
    loading = undefined;
  }));
}
async function initialize() {
  if (w.google?.picker) return;
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    const timer = setTimeout(() => fail(), 18000);
    function fail() {
      clearTimeout(timer);
      script.remove();
      reject(
        new SyncIssue(
          "Google no pudo abrir el selector. Revisa la conexión y los permisos del navegador.",
        ),
      );
    }
    const start = () =>
      w.gapi?.load("picker", {
        callback: () => {
          clearTimeout(timer);
          resolve();
        },
        onerror: fail,
      });
    if (w.gapi) start();
    else {
      script.src = "https://apis.google.com/js/api.js";
      script.onload = start;
      script.onerror = fail;
      document.head.append(script);
    }
  });
}
export async function chooseFiles(token: string, projectNumber: string) {
  const key = import.meta.env.VITE_GOOGLE_PICKER_KEY;
  if (!key) throw new SyncIssue("El selector de Google no está configurado.");
  await load();
  const picker = w.google!.picker;
  return new Promise<string[]>((resolve, reject) => {
    const ui = new picker.PickerBuilder()
      .setAppId(projectNumber)
      .setDeveloperKey(key)
      .setOAuthToken(token)
      .setLocale("es")
      .setTitle("Añadir documentos a Cumbre")
      .addView(picker.ViewId.DOCS)
      .enableFeature(picker.Feature.MULTISELECT_ENABLED)
      .setCallback((d) => {
        if (d.action === "picked" || d.action === "cancel") {
          resolve(d.docs?.map((x) => x.id) ?? []);
          ui.dispose();
        }
        if (d.action === "error") {
          reject(new SyncIssue("Google no pudo seleccionar los documentos."));
          ui.dispose();
        }
      })
      .build();
    ui.setVisible(true);
  });
}

import { initializeApp } from "firebase/app";
import {
  getAuth,
  setPersistence,
  browserSessionPersistence,
  indexedDBLocalPersistence,
  connectAuthEmulator,
  GoogleAuthProvider,
  reauthenticateWithPopup,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  getDocFromServer,
  runTransaction,
  serverTimestamp,
  onSnapshot,
} from "firebase/firestore";
import { initial, today, type State } from "./model.ts";
import {
  profileInfo,
  profile,
  activate,
  checkpoint,
  saveRecovery,
} from "./storage.ts";
import { direction, pack, unpack, SyncIssue, priorPaths } from "./transfer.ts";
import { library } from "./drive.ts";
import { ask } from "./messages.ts";

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  authDomain: import.meta.env.VITE_FIREBASE_PROJECT_ID + ".firebaseapp.com",
});
const auth = getAuth(app);
auth.languageCode = "es";
const db = getFirestore(app);
if (
  import.meta.env.DEV &&
  app.options.projectId === "demo-cumbre" &&
  location.hostname === "127.0.0.1"
) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8088);
}
let token = "",
  expires = 0,
  owner = "";
export const connected = () =>
  !!token && expires > Date.now() && owner === auth.currentUser?.uid;
export const drive = library(() => (connected() ? token : ""));
export async function pickFiles() {
  if (!connected()) throw new SyncIssue("Vuelve a conectar Drive.");
  const { chooseFiles } = await import("./picker.ts");
  return chooseFiles(token, app.options.appId!.split(":")[1]);
}
export const links = async () =>
  (await profileInfo(identity().uid))?.mark.links ?? {};
export async function daily(s: State) {
  const key = "cumbre-backup-" + identity().uid;
  if (
    !connected() ||
    localStorage.getItem(key) === "off" ||
    !localStorage.getItem(key) ||
    localStorage.getItem(key) === today()
  )
    return;
  const day = today();
  await drive.backup(JSON.stringify(s));
  localStorage.setItem(key, day);
}
export function automatic(value?: boolean) {
  const key = "cumbre-backup-" + identity().uid;
  if (value !== undefined) localStorage.setItem(key, value ? "on" : "off");
  return !!localStorage.getItem(key) && localStorage.getItem(key) !== "off";
}
export const ready = () => auth.authStateReady();
export const user = () => auth.currentUser;
function identity() {
  const who = user();
  if (!who) throw new SyncIssue("Vuelve a iniciar sesión.");
  return who;
}
function ref(uid: string) {
  return doc(db, "agendas", uid);
}
export async function resume() {
  await auth.authStateReady();
  const uid = user()?.uid;
  if (!uid) return;
  const existing = await profile(uid);
  if (!existing) return;
  activate(uid);
  onAuthStateChanged(auth, (u) => {
    if (u?.uid !== uid) location.reload();
  });
  return existing.state;
}
export async function login(remember: boolean, hasGuestData: boolean) {
  await setPersistence(
    auth,
    remember ? indexedDBLocalPersistence : browserSessionPersistence,
  );
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const { user: u } = await signInWithPopup(auth, provider);
  try {
    localStorage.removeItem("cumbre:guest");
  } catch {
    /* Optional preference */
  }
  if (await profileInfo(u.uid)) {
    location.reload();
    return;
  }
  await join(undefined, hasGuestData);
}
export async function logout() {
  token = "";
  history.replaceState(
    null,
    "",
    location.pathname + location.search + "#acceso",
  );
  await signOut(auth);
  location.reload();
}
export async function authorize() {
  const provider = new GoogleAuthProvider();
  provider.addScope("https://www.googleapis.com/auth/drive.file");
  const u = identity();
  provider.setCustomParameters({ login_hint: u.email || "" });
  const result = await reauthenticateWithPopup(u, provider);
  token = GoogleAuthProvider.credentialFromResult(result)?.accessToken || "";
  if (!token) throw new SyncIssue("Drive no conectado.");
  owner = u.uid;
  expires = Date.now() + 55 * 60 * 1000;
  drive.clear();
}
export function backup(s: State) {
  identity();
  return drive.backup(JSON.stringify(s));
}
export function watch(change: (version: number) => void, error: () => void) {
  return onSnapshot(
    ref(identity().uid),
    (snap) => {
      if (!snap.metadata.fromCache && !snap.metadata.hasPendingWrites)
        change(snap.data()?.version ?? 0);
    },
    error,
  );
}
export const collision =
  "Hay cambios en ambos dispositivos. Elige qué versión conservar.";
async function push(uid: string, base: number, payload: string) {
  await runTransaction(db, async (tx) => {
    const d = ref(uid);
    const remote = await tx.get(d);
    if ((remote.data()?.version ?? 0) !== base) throw new SyncIssue(collision);
    tx.set(d, { payload, version: base + 1, updated: serverTimestamp() });
  });
}
export async function join(guest?: State, offerImport = false) {
  const { uid } = identity();
  if (await profileInfo(uid))
    throw new SyncIssue(
      "Ya existe una agenda para esta cuenta. Recarga la página.",
    );
  const remote = (await getDocFromServer(ref(uid))).data();
  if (remote) {
    if (guest)
      throw new SyncIssue(
        "Ya tienes una agenda en la nube. Ábrela para evitar sobrescribirla. La agenda invitada seguirá en este navegador.",
      );
    const { state, links } = await unpack(remote.payload, initial(), drive);
    await checkpoint(
      uid,
      -1,
      { base: remote.version, ack: 0, links, when: Date.now() },
      state,
    );
  } else {
    if (offerImport) return;
    const data = guest ?? initial();
    const { payload, links } = await pack(data, {}, drive);
    await push(uid, 0, payload);
    await checkpoint(
      uid,
      -1,
      { base: 1, ack: 0, links, when: Date.now() },
      data,
    );
  }
  location.reload();
}
export type Choice = "local" | "remote" | "refresh";
export async function exchange(s: State, choice?: Choice, safe = () => false) {
  const { uid } = identity();
  const here = await profileInfo(uid);
  if (!here || here.rev !== s.rev)
    throw new SyncIssue(
      "Otra pestaña ha cambiado la agenda. Recarga para continuar.",
    );
  const remote = (await getDocFromServer(ref(uid))).data();
  if (!remote)
    throw new SyncIssue(
      "La agenda de la nube no está disponible. Conserva tu copia local.",
    );
  const action = direction(here.mark, s.rev, remote.version);
  if (action === "equal") return { version: remote.version };
  if (action === "conflict" && choice !== "local" && choice !== "remote")
    throw new SyncIssue(collision);
  if (action === "receive" && !choice && !safe())
    throw new SyncIssue(
      "Hay una versión nueva. Pulsa Actualizar desde la nube.",
    );
  let safeguard: State | undefined;
  if (action === "conflict") {
    const other = (await unpack(remote.payload, s, drive)).state;
    const summary = (v: State) =>
      v.goals.length + " objetivos y " + v.log.length + " registros";
    if (
      !(await ask(
        "Este equipo tiene " +
          summary(s) +
          ". La nube tiene " +
          summary(other) +
          ". ¿Conservar " +
          (choice === "local" ? "este equipo" : "la nube") +
          " y guardar en este navegador una copia de la versión reemplazada?",
      ))
    )
      throw new SyncIssue(collision);
    safeguard = choice === "local" ? other : s;
  }
  if (action === "receive" || (action === "conflict" && choice === "remote")) {
    const { state, links } = await unpack(remote.payload, s, drive);
    if (!choice && !safe())
      throw new SyncIssue(
        "Hay una versión nueva. Actualiza la agenda al terminar de editar.",
      );
    const next = await checkpoint(
      uid,
      s.rev,
      { base: remote.version, ack: 0, links, when: Date.now() },
      state,
      safeguard,
    );
    return { version: remote.version, next };
  }
  const { payload, links } = await pack(
    s,
    priorPaths(remote.payload, here.mark.links),
    drive,
  );
  if (safeguard) await saveRecovery(uid, safeguard);
  await push(uid, remote.version, payload);
  await checkpoint(uid, s.rev, {
    base: remote.version + 1,
    ack: s.rev,
    links,
    when: Date.now(),
  });
  return { version: remote.version + 1 };
}

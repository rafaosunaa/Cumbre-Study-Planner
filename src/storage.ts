import { openDB } from "idb";
import { initial, validate, type State } from "./model.ts";
import type { Links } from "./transfer.ts";
function connect() {
  return openDB("study-planner", 1, {
    upgrade: (d) => d.createObjectStore("state"),
  });
}
let db: ReturnType<typeof connect>;
let current = "current";
export const timerKey = (id: string) =>
  (current === "current" ? "" : current + ":") + "focus-" + id;
export type SyncMark = {
  base: number;
  ack: number;
  links: Links;
  when: number;
};
export const profileKey = (uid: string) => "profile:" + uid;
export async function read() {
  db = connect();
  const database = await db;
  const raw = await database.get("state", "current");
  if (raw && !raw.extra && !(await database.get("state", "before-v2")))
    await database.put("state", raw, "before-v2");
  return validate(raw ?? initial());
}
export async function profile(uid: string) {
  const key = profileKey(uid);
  const tx = (await db).transaction("state");
  const [data, mark] = await Promise.all([
    tx.store.get(key),
    tx.store.get(key + ":sync"),
  ]);
  if (!data) return;
  if (!mark) throw Error("Falta la versión de sincronización.");
  return { state: validate(data), mark: mark as SyncMark };
}
export function activate(uid: string) {
  current = profileKey(uid);
}
export async function checkpoint(
  uid: string,
  rev: number,
  mark: SyncMark,
  replacement?: State,
  backup?: State,
) {
  const key = profileKey(uid);
  const tx = (await db).transaction("state", "readwrite");
  const before = await tx.store.get(key);
  if ((before?.rev ?? -1) !== rev) {
    const latest = await tx.store.get(key + ":sync");
    if (
      replacement ||
      !before ||
      before.rev < rev ||
      !latest ||
      latest.base >= mark.base
    )
      throw Error("La agenda cambió en otra pestaña.");
  }
  const next = replacement
    ? validate({ ...replacement, rev: rev + 1 })
    : undefined;
  if (backup) await tx.store.put(backup, key + ":recovery");
  if (next) await tx.store.put(next, key);
  await tx.store.put({ ...mark, ack: next?.rev ?? rev }, key + ":sync");
  await tx.done;
  return next;
}
export async function save(s: State, rev: number) {
  const next = validate({ ...s, rev: rev + 1 });
  const tx = (await db).transaction("state", "readwrite");
  if (((await tx.store.get(current))?.rev ?? 0) !== rev)
    throw Error(
      "Otra pestaña ha cambiado los datos. Recarga antes de continuar.",
    );
  await tx.store.put(next, current);
  await tx.done;
  return next;
}
export async function saveRecovery(uid: string, s: State) {
  await (await db).put("state", s, profileKey(uid) + ":recovery");
}
export async function previous() {
  return (await db).get(
    "state",
    current === "current" ? "before-v2" : current + ":recovery",
  );
}

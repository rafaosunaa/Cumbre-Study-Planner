import { prepare, persist, restore } from "./local-files.ts";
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
type Database = Awaited<typeof db>;
type WriteStore = ReturnType<typeof beginWrite>["store"];
function beginWrite(database: Database) {
  return database.transaction("state", "readwrite");
}
// An exception thrown by JS between successful puts must also roll back the whole write.
async function write<T>(task: (store: WriteStore) => Promise<T>) {
  const tx = beginWrite(await db);
  try {
    const result = await task(tx.store);
    await tx.done;
    return result;
  } catch (error) {
    try {
      tx.abort();
    } catch {
      /* Already aborted by IndexedDB. */
    }
    await tx.done.catch(() => {});
    throw error;
  }
}
export async function read() {
  db = connect();
  const database = await db;
  const tx = database.transaction("state");
  const raw = await tx.store.get("current");
  if (!raw) return initial();
  const result = await restore(tx.store, "current", raw);
  if (!raw.layout && !raw.extra)
    await write(async (store) => {
      if (!(await store.getKey("before-v2"))) await store.put(raw, "before-v2");
    });
  return result;
}
async function accountRecord(uid: string, hydrate = false) {
  const key = profileKey(uid);
  const tx = (await db).transaction("state");
  const [data, mark] = await Promise.all([
    tx.store
      .get(key)
      .then((value) =>
        value && hydrate ? restore(tx.store, key, value) : value,
      ),
    tx.store.get(key + ":sync"),
  ]);
  if (!data) return;
  if (!mark) throw Error("Falta la versión de sincronización.");
  return { data, mark: mark as SyncMark };
}
export async function profileInfo(uid: string) {
  const row = await accountRecord(uid);
  if (row) return { rev: row.data.rev as number, mark: row.mark };
}
export async function profile(uid: string) {
  const row = await accountRecord(uid, true);
  if (row) return { state: row.data as State, mark: row.mark };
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
  const next = replacement
    ? validate({ ...replacement, rev: rev + 1 })
    : undefined;
  const data = next && (await prepare(next));
  const recovery = backup && (await prepare(backup));
  return write(async (store) => {
    const before = await store.get(key);
    if ((before?.rev ?? -1) !== rev) {
      const latest = await store.get(key + ":sync");
      if (
        replacement ||
        !before ||
        before.rev < rev ||
        !latest ||
        latest.base >= mark.base
      )
        throw Error("La agenda cambió en otra pestaña.");
    }
    if (recovery)
      await persist(
        store,
        key + ":recovery",
        await store.get(key + ":recovery"),
        recovery,
      );
    if (data) await persist(store, key, before, data);
    await store.put({ ...mark, ack: next?.rev ?? rev }, key + ":sync");
    return next;
  });
}
export async function save(s: State, rev: number) {
  const key = current;
  const next = validate({ ...s, rev: rev + 1 });
  const data = await prepare(next);
  return write(async (store) => {
    const before = await store.get(key);
    if ((before?.rev ?? 0) !== rev)
      throw Error(
        "Otra pestaña ha cambiado los datos. Recarga antes de continuar.",
      );
    await persist(store, key, before, data);
    return next;
  });
}
export async function saveRecovery(uid: string, s: State) {
  const key = profileKey(uid) + ":recovery";
  const data = await prepare(s);
  return write(async (store) =>
    persist(store, key, await store.get(key), data),
  );
}
export async function previous() {
  const key = current === "current" ? "before-v2" : current + ":recovery";
  const tx = (await db).transaction("state");
  const value = await tx.store.get(key);
  if (value) return restore(tx.store, key, value);
}

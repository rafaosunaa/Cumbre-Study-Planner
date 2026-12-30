import { prepare, persist, restore } from "./local-files.ts";
import { openDB } from "idb";
import { initial, validate, type State } from "../domain/model.ts";
import type { Links } from "./transfer.ts";
function connect() {
  const opening = openDB("study-planner", 1, {
    upgrade: (d) => d.createObjectStore("state"),
    blocked() {
      window.dispatchEvent(new Event("cumbre:blocked"));
    },
    blocking() {
      if (db === opening) db = undefined;
      void opening.then((d) => d.close());
    },
    terminated() {
      if (db === opening) db = undefined;
    },
  }).catch((error) => {
    if (db === opening) db = undefined;
    throw error;
  });
  return opening;
}
let db: ReturnType<typeof connect> | undefined;
function getDB() {
  return (db ??= connect());
}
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
type Database = Awaited<ReturnType<typeof connect>>;
type WriteStore = ReturnType<typeof beginWrite>["store"];
function beginWrite(database: Database) {
  return database.transaction("state", "readwrite");
}
// An exception thrown by JS between successful puts must also roll back the whole write.
async function write<T>(task: (store: WriteStore) => Promise<T>) {
  const tx = beginWrite(await getDB());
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
  const database = await getDB();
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
  const tx = (await getDB()).transaction("state");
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
    await store.delete(staged(key, mark.base));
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
    if ((!before && key !== "current") || (before?.rev ?? 0) !== rev)
      throw Error(
        "Otra pestaña ha cambiado los datos. Recarga antes de continuar.",
      );
    await persist(store, key, before, data);
    return next;
  });
}
// Keep the last confirmed rescue copy until the server confirms the exact write.
type Pending = { digest: string; mark: SyncMark; backup?: State };
export async function stage(uid: string, pending: Pending) {
  const key = profileKey(uid);
  return write(async (store) => {
    const current = await store.get(key);
    const mark = await store.get(key + ":sync");
    if (
      current?.rev !== pending.mark.ack ||
      !mark ||
      mark.base >= pending.mark.base
    )
      throw Error("La agenda cambió en otra pestaña.");
    await store.put(pending, [
      "pending",
      key,
      pending.mark.base,
      pending.digest,
    ]);
  });
}
const staged = (key: string, version = Number.MAX_SAFE_INTEGER) =>
  IDBKeyRange.bound(["pending", key], ["pending", key, version, []]);
export async function acknowledge(
  uid: string,
  version: number,
  digest: () => Promise<string>,
) {
  const key = profileKey(uid);
  const database = await getDB();
  if (!(await database.count("state", staged(key, version)))) return;
  const address = ["pending", key, version, await digest()];
  const pending: Pending | undefined = await database.get("state", address);
  const recovery = pending?.backup && (await prepare(pending.backup));
  return write(async (store) => {
    const current = await store.get(key + ":sync");
    if (
      pending &&
      current &&
      current.base < version &&
      (await store.getKey(address))
    ) {
      if (recovery)
        await persist(
          store,
          key + ":recovery",
          await store.get(key + ":recovery"),
          recovery,
        );
      await store.put(pending.mark, key + ":sync");
    }
    await store.delete(staged(key, version));
  });
}
export async function clearProfile(uid: string) {
  const key = profileKey(uid);
  await write(async (store) => {
    const mark = await store.get(key + ":sync");
    const row = await store.get(key);
    if (
      row &&
      (!mark || row.rev !== mark.ack || (await store.count(staged(key))))
    )
      throw Error("Sincroniza los cambios antes de borrar la copia local.");
    for (const owner of [key, key + ":recovery"]) {
      await store.delete(
        IDBKeyRange.bound(["binary", owner], ["binary", owner, []]),
      );
      await store.delete(owner);
    }
    await store.delete(key + ":sync");
  });
  try {
    for (const storage of [localStorage, sessionStorage])
      for (const name of Object.keys(storage))
        if (name.startsWith(key + ":focus-") || name === "cumbre-backup-" + uid)
          storage.removeItem(name);
  } catch {
    /* Browser storage may be blocked. Continue signing out. */
  }
}
export async function previous() {
  const key = current === "current" ? "before-v2" : current + ":recovery";
  const tx = (await getDB()).transaction("state");
  const value = await tx.store.get(key);
  if (value) return restore(tx.store, key, value);
}

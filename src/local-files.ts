import type { IDBPObjectStore } from "idb";
import { validate, type State } from "./model.ts";
import { files, fingerprint } from "./transfer.ts";
import { decodeBytes, encodeBytes, checksum } from "./binary.ts";

type Store<Mode extends "readonly" | "readwrite"> = IDBPObjectStore<
  unknown,
  ["state"],
  "state",
  Mode
>;
type Stored = {
  layout: 2;
  rev: number;
  agenda: State;
  attachments: Record<string, string>;
};
type Local = State | Stored;
const binaryKey = (key: string, id: string) => ["binary", key, id];
const separate = (value: Local): value is Stored =>
  "layout" in value && value.layout === 2;

// Do all asynchronous hashing before the IndexedDB write transaction.
export async function prepare(s: State) {
  const attachments: Record<string, string> = {};
  const contents = new Map<string, string>();
  for (const file of files(s)) {
    try {
      attachments[file.key] = await fingerprint(file.data);
    } catch (error) {
      // Preserve unreadable legacy bytes inline until their owner replaces them.
      if (
        error instanceof DOMException &&
        error.name === "InvalidCharacterError"
      )
        continue;
      throw error;
    }
    contents.set(file.key, file.data);
  }
  const agenda = {
    ...s,
    materials: s.materials.map((m) =>
      contents.has("m-" + m.id) ? { ...m, data: undefined } : m,
    ),
    goals: s.goals.map((g) =>
      contents.has("g-" + g.id) ? { ...g, file: undefined } : g,
    ),
  };
  const record: Stored = { layout: 2, rev: s.rev, agenda, attachments };
  return { record, contents };
}

export async function persist(
  store: Store<"readwrite">,
  key: string,
  previous: Local | undefined,
  prepared: Awaited<ReturnType<typeof prepare>>,
) {
  const old = previous && separate(previous) ? previous.attachments : {};
  const { record, contents } = prepared;
  for (const [id, data] of contents) {
    const address = binaryKey(key, id);
    if (old[id] === record.attachments[id] && (await store.getKey(address)))
      continue;
    await store.put(decodeBytes(data).buffer, address);
  }
  for (const id of Object.keys(old))
    if (!contents.has(id)) await store.delete(binaryKey(key, id));
  await store.put(record, key);
}

export async function restore(
  store: Store<"readonly">,
  key: string,
  value: Local,
): Promise<State> {
  if (!separate(value)) return validate(value);
  const { agenda, attachments } = value;
  const refs = new Map<string, (data: string) => void>();
  for (const m of agenda.materials)
    refs.set("m-" + m.id, (data) => {
      m.data = data;
    });
  for (const g of agenda.goals)
    refs.set("g-" + g.id, (data) => {
      g.file = data;
    });
  // Queue every read from the same snapshot before waiting on Web Crypto.
  const entries = Object.entries(attachments);
  const buffers = await Promise.all(
    entries.map(([id]) => store.get(binaryKey(key, id))),
  );
  for (const [i, [id, digest]] of entries.entries()) {
    const set = refs.get(id),
      buffer = buffers[i];
    if (!set || !(buffer instanceof ArrayBuffer))
      throw Error("Falta un adjunto local.");
    const bytes = new Uint8Array(buffer);
    if ((await checksum(bytes)) !== digest)
      throw Error("El adjunto local está dañado.");
    set(encodeBytes(bytes));
  }
  return validate(agenda);
}

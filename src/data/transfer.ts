import { decodeBytes, checksum } from "./binary.ts";
import { z } from "zod";
import { validate, type State } from "../domain/model.ts";

export class SyncIssue extends Error {}
const link = z.object({
  id: z.string().regex(/^[\w-]+$/),
  path: z.array(z.string()).optional(),
  folderKeys: z.array(z.string()).optional(),
  digest: z.string().regex(/^[0-9a-f]{64}$/),
});
export type Links = Record<string, z.infer<typeof link>>;
const packet = z.object({
  format: z.union([z.literal(1), z.literal(2)]),
  snapshots: z
    .array(z.array(z.number().int().nonnegative()))
    .max(10)
    .optional(),
  extraSlots: z.array(z.unknown()).optional(),
  agenda: z
    .object({
      materials: z.array(z.object({ id: z.string() }).passthrough()),
      goals: z.array(z.object({ id: z.string() }).passthrough()),
    })
    .passthrough(),
  links: z.record(z.string().regex(/^(m|g)-[\w-]+$/), link),
});
export type FileEntry = {
  key: string;
  path: string[];
  name: string;
  data: string;
  folderKeys?: string[];
};
export type Library = {
  arrange?: (item: FileEntry, old: Links[string]) => Promise<string>;
  put: (item: FileEntry, digest: string) => Promise<string>;
  get: (id: string) => Promise<string>;
};
export function files(s: State) {
  const items: FileEntry[] = [];
  const courses = new Map(s.courses.map((c) => [c.id, c]));
  const areas = new Map(s.areas.map((a) => [a.id, a.name]));
  function path(area: string, course?: string) {
    const a = areas.get(area) ?? "Otros";
    const c = course ? (courses.get(course)?.name ?? "Objetivos") : "Objetivos";
    return [a, c];
  }
  for (const m of s.materials)
    if (m.data) {
      const course = courses.get(m.course);
      if (!course) throw new SyncIssue("Falta la asignatura del archivo.");
      items.push({
        key: "m-" + m.id,
        folderKeys: ["a-" + course.area, "c-" + course.id],
        path: [...path(course.area, m.course), m.category],
        name: m.filename || m.name,
        data: m.data,
      });
    }
  for (const g of s.goals)
    if (g.file)
      items.push({
        key: "g-" + g.id,
        folderKeys: ["a-" + g.area, ...(g.courseId ? ["c-" + g.courseId] : [])],
        path: [...path(g.area, g.courseId), "Adjuntos"],
        name: g.filename || g.name,
        data: g.file,
      });
  return items;
}
// Only retain a bounded, in-memory cache. Equality compares the full content.
const digests = new Map<string, string>();
let retained = 0;
export async function fingerprint(data: string) {
  const match = digests.get(data);
  if (match) return match;
  let bytes;
  try {
    bytes = decodeBytes(data);
  } catch {
    throw new SyncIssue("El adjunto no tiene un formato válido.");
  }
  const digest = await checksum(bytes);
  if (data.length <= 28_000_000 && !digests.has(data)) {
    while (retained + data.length > 28_000_000 || digests.size >= 32) {
      const oldest = digests.keys().next().value!;
      retained -= oldest.length;
      digests.delete(oldest);
    }
    retained += data.length;
    digests.set(data, digest);
  }
  return digest;
}
export function priorPaths(payload: string, prior: Links) {
  const { agenda } = packet.parse(JSON.parse(payload));
  const baseline = agenda as unknown as State;
  const next = { ...prior };
  for (const [key, ref] of Object.entries(prior)) {
    if (ref.path) continue;
    const m = key.startsWith("m-")
      ? baseline.materials.find((x) => x.id === key.slice(2))
      : undefined;
    const g = key.startsWith("g-")
      ? baseline.goals.find((x) => x.id === key.slice(2))
      : undefined;
    if (!m && !g) continue;
    const course = baseline.courses.find(
      (x) => x.id === (m?.course || g?.courseId),
    );
    const area = baseline.areas.find((x) => x.id === (course?.area || g?.area));
    if (area)
      next[key] = {
        ...ref,
        path: [
          area.name,
          course?.name ?? "Objetivos",
          m?.category ?? "Adjuntos",
        ],
        folderKeys: ["a-" + area.id, ...(course ? ["c-" + course.id] : [])],
      };
  }
  return next;
}
export async function pack(s: State, prior: Links, drive: Library) {
  const agenda = {
    ...s,
    materials: s.materials.map((m) => ({ ...m, data: undefined })),
    goals: s.goals.map((g) => ({ ...g, file: undefined })),
  };
  const links: Links = {};
  for (const item of files(s)) {
    const digest = await fingerprint(item.data);
    const old = prior[item.key];
    const moved =
      old?.path &&
      (JSON.stringify(old.path) !== JSON.stringify(item.path) ||
        JSON.stringify(old.folderKeys) !== JSON.stringify(item.folderKeys));
    const id =
      old?.digest !== digest
        ? await drive.put(item, digest)
        : moved && drive.arrange
          ? await drive.arrange(item, old)
          : old.id;
    links[item.key] = link.parse({
      id,
      digest,
      path: item.path,
      folderKeys: item.folderKeys,
    });
  }
  let payload = JSON.stringify({ format: 1, agenda, links });
  // Keep the original format whenever it fits. Index identical rows without losing versions.
  if (
    new TextEncoder().encode(payload).length > 950000 &&
    s.history.length &&
    s.history.length <= 10
  ) {
    const index = new Map(s.slots.map((x, i) => [JSON.stringify(x), i]));
    const extraSlots: State["slots"] = [];
    const snapshots = s.history.map((plan) =>
      plan.map((row) => {
        const key = JSON.stringify(row);
        const prev = index.get(key);
        if (prev !== undefined) return prev;
        const i = s.slots.length + extraSlots.length;
        extraSlots.push(row);
        index.set(key, i);
        return i;
      }),
    );
    payload = JSON.stringify({
      format: 2,
      agenda: { ...agenda, history: [] },
      links,
      extraSlots,
      snapshots,
    });
  }
  if (new TextEncoder().encode(payload).length > 950000)
    throw new SyncIssue(
      "La agenda supera 950 KB sin adjuntos. Exporta una copia. Tus cambios siguen en este equipo.",
    );
  return { payload, links };
}
export async function unpack(payload: string, local: State, drive: Library) {
  const { agenda, links, format, extraSlots, snapshots } = packet.parse(
    JSON.parse(payload),
  );
  if (format === 2) {
    if (!extraSlots || !snapshots || !Array.isArray(agenda.slots))
      throw new SyncIssue("Historial incompleto.");
    const table = [...agenda.slots, ...extraSlots];
    agenda.history = snapshots.map((plan) =>
      plan.map((i) => {
        if (!table[i])
          throw new SyncIssue("Referencia de historial no válida.");
        return table[i];
      }),
    );
  }
  if (
    agenda.materials.some((m) => m.data !== undefined) ||
    agenda.goals.some((g) => g.file !== undefined)
  )
    throw new SyncIssue("La agenda remota contiene adjuntos sin verificar.");
  const rows = new Map([
    ...agenda.materials.map((m) => ["m-" + m.id, m] as const),
    ...agenda.goals.map((g) => ["g-" + g.id, g] as const),
  ]);
  for (const key of Object.keys(links)) {
    const row = rows.get(key);
    if (!row) throw new SyncIssue("Falta la referencia de un adjunto.");
    row[key.startsWith("m-") ? "data" : "file"] = "AA==";
  }
  validate(agenda);
  const cached = new Map(files(local).map((x) => [x.key, x.data]));
  for (const [key, ref] of Object.entries(links)) {
    const material = key.startsWith("m-");
    const row = rows.get(key)!;
    let data = cached.get(key);
    if (!data || (await fingerprint(data)) !== ref.digest) {
      data = await drive.get(ref.id);
      if ((await fingerprint(data)) !== ref.digest)
        throw new SyncIssue(
          "Un archivo de Drive ha cambiado. Revisa el original antes de continuar.",
        );
    }
    row[material ? "data" : "file"] = data;
  }
  return { state: validate(agenda), links };
}
export function direction(
  local: { base: number; ack: number },
  rev: number,
  remote: number,
) {
  if (local.base === remote) return local.ack === rev ? "equal" : "send";
  if (remote < local.base)
    throw new SyncIssue(
      "La versión remota ha retrocedido. Conserva tu copia local.",
    );
  return local.ack === rev ? "receive" : "conflict";
}

// Keep complete JSON compatibility without allocating one string for the entire library.
export function backupBlob(s: State) {
  const { materials, goals, ...rest } = s;
  const parts: BlobPart[] = [JSON.stringify(rest).slice(0, -1)];
  for (const [name, rows] of [
    ["materials", materials],
    ["goals", goals],
  ] as const) {
    parts.push(",", JSON.stringify(name), ":[");
    rows.forEach((row, i) => {
      if (i) parts.push(",");
      parts.push(new Blob([JSON.stringify(row)]));
    });
    parts.push("]");
  }
  parts.push("}");
  return new Blob(parts, { type: "application/json" });
}

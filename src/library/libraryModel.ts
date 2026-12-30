import { safeName } from "../sync/drive.ts";
import { type Material, type State } from "../domain/model.ts";
import type { Links } from "../data/transfer.ts";
import type { library } from "../sync/drive.ts";
export type Inventory = Awaited<
  ReturnType<ReturnType<typeof library>["catalog"]>
>;
export type Entry = Inventory["entries"][number];
export const normalize = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
export const place = (s: State, id: string) => {
  const c = s.courses.find((x) => x.id === id);
  return [s.areas.find((x) => x.id === c?.area)?.name ?? "", c?.name ?? ""];
};
export function destination(s: State, row: Entry) {
  const matches = s.courses.filter((c) =>
    place(s, c.id).every(
      (n, i) => n.replace(/[\\/]/g, "-").slice(0, 160) === row.path[i],
    ),
  );
  return matches.length === 1 ? matches[0] : undefined;
}
export function folderDifferences(s: State, inventory: Inventory) {
  return inventory.folders.flatMap((row) => {
    const tag = row.appProperties?.cumbreFolder;
    if (!tag || !row.name.trim()) return [];
    const area = tag.startsWith("a-");
    const item = (area ? s.areas : s.courses).find(
      (x) => tag === (area ? "a-" : "c-") + x.id,
    );
    if (!item || item.name.replace(/[\\/]/g, "-").slice(0, 160) === row.name)
      return [];
    return [{ row, area, item }];
  });
}
export function changes(s: State, inventory: Inventory, refs: Links) {
  const byId = new Map(Object.entries(refs).map(([k, v]) => [v.id, k]));
  return inventory.entries.flatMap((row) => {
    const key = byId.get(row.id);
    const m = key?.startsWith("m-")
      ? s.materials.find((x) => x.id === key.slice(2))
      : undefined;
    if (!m)
      return key || row.appProperties?.cumbre
        ? []
        : [{ row, m: undefined as Material | undefined, changed: true }];
    const changed =
      !!row.sha256Checksum && row.sha256Checksum !== refs[key!]?.digest;
    const path = [...place(s, m.course), m.category].map((n) =>
      n.replace(/[\\/]/g, "-").slice(0, 160),
    );
    return changed ||
      row.name !== safeName(m.filename ?? m.name) ||
      JSON.stringify(row.path) !== JSON.stringify(path)
      ? [{ row, m: m as Material | undefined, changed }]
      : [];
  });
}
export function relocate(
  s: State,
  m: Material,
  target: string,
  category: Material["category"],
  updates: Partial<Pick<Material, "name" | "filename" | "data" | "pages">> = {},
) {
  const course = s.courses.find((c) => c.id === target);
  if (!course) throw Error("Elige la asignatura de destino.");
  const moving = m.course !== target;
  if (
    moving &&
    s.materials.some((x) => x.course === target && m.data && x.data === m.data)
  )
    throw Error("Ese archivo ya está en la asignatura de destino.");
  return {
    ...s,
    materials: s.materials.map((x) =>
      x.id === m.id ? { ...x, ...updates, course: target, category } : x,
    ),
    exams: moving
      ? s.exams.map((e) => ({
          ...e,
          materials: e.materials.filter((k) => k !== m.id),
        }))
      : s.exams,
    goals: moving
      ? s.goals.map((g) =>
          g.materialId === m.id ? { ...g, materialId: undefined } : g,
        )
      : s.goals,
  };
}

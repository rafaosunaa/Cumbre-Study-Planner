import { decodeBytes, encodeBytes } from "../data/binary.ts";
import {
  SyncIssue,
  type Library,
  type FileEntry,
  type Links,
} from "../data/transfer.ts";
const api = "https://www.googleapis.com/drive/v3/files";
export type DriveRow = {
  id: string;
  name: string;
  mimeType: string;
  parents?: string[];
  size?: string;
  sha256Checksum?: string;
  appProperties?: Record<string, string>;
  trashed?: boolean;
  ownedByMe?: boolean;
};
const fields =
  "id,name,parents,mimeType,size,sha256Checksum,appProperties,trashed,ownedByMe";
const folderMime = "application/vnd.google-apps.folder";
export const safeName = (raw: string) =>
  raw.replace(/[\\/]/g, "-").slice(0, 160);
export function fileType(name: string) {
  const types: Record<string, string> = {
    pdf: "application/pdf",
    txt: "text/plain",
    csv: "text/csv",
    md: "text/markdown",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    webp: "image/webp",
    gif: "image/gif",
    json: "application/json",
    ics: "text/calendar",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    zip: "application/zip",
    mp3: "audio/mpeg",
    mp4: "video/mp4",
  };
  const ext = name.split(".").pop()!.toLowerCase();
  return Object.hasOwn(types, ext) ? types[ext]! : "application/octet-stream";
}
export function library(token: () => string) {
  const folders = new Map<string, string>();
  async function request(url: string, options: RequestInit = {}) {
    const key = token();
    if (!key)
      throw new SyncIssue(
        "Conecta Google Drive para completar la transferencia de archivos.",
      );
    const headers = new Headers(options.headers);
    headers.set("Authorization", "Bearer " + key);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 90000);
    const r = await fetch(url, {
      ...options,
      headers,
      cache: "no-store",
      signal: controller.signal,
    }).finally(() => clearTimeout(timeout));
    if (!r.ok)
      throw new SyncIssue(
        r.status === 401
          ? "Vuelve a conectar Drive. El permiso ha caducado."
          : r.status === 404
            ? "Falta un archivo en Drive. Revisa la papelera."
            : "Drive no ha completado la operación. Revisa permisos, cuota y conexión.",
      );
    return r;
  }
  async function find(query: string) {
    const queryString = new URLSearchParams({
      q: "trashed = false and " + query,
      fields: "files(id)",
      pageSize: "1",
      spaces: "drive",
    });
    return (await (await request(api + "?" + queryString)).json()).files[0]
      ?.id as string | undefined;
  }
  async function info(id: string): Promise<DriveRow> {
    if (!/^[\w-]+$/.test(id))
      throw new SyncIssue("Referencia de Drive no válida.");
    return (await request(api + "/" + id + "?fields=" + fields)).json();
  }
  async function patch(id: string, body: object, params = "") {
    await request(api + "/" + encodeURIComponent(id) + params, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }
  async function folder(
    path: string[],
    keys: string[] = [],
    previous?: string[],
  ) {
    let parent = "root";
    for (const [level, raw] of ["Cumbre", ...path].entries()) {
      const name = safeName(raw);
      const tag = keys[level - 1];
      const cache = JSON.stringify([parent, name, tag]);
      if (previous?.[level - 1] && previous[level - 1] !== raw)
        folders.delete(cache);
      if (!folders.has(cache)) {
        const mimeType = "application/vnd.google-apps.folder";
        const escaped = name.replaceAll("'", "\\'");
        let id = tag
          ? await find(
              "'" +
                parent +
                "' in parents and mimeType = '" +
                mimeType +
                "' and appProperties has { key='cumbreFolder' and value='" +
                tag +
                "' }",
            )
          : undefined;
        const before = previous?.[level - 1];
        if (!id && tag && before && before !== name) {
          const oldId = await find(
            "'" +
              parent +
              "' in parents and mimeType = '" +
              mimeType +
              "' and name = '" +
              safeName(before).replaceAll("'", "\\'") +
              "'",
          );
          if (oldId) {
            const old = await info(oldId);
            if (old.ownedByMe && !old.appProperties?.cumbreFolder) id = oldId;
          }
        }
        if (id && tag && before && before !== name) {
          const meta = await info(id);
          if (meta.name !== name && meta.name !== safeName(before))
            throw new SyncIssue(
              "La carpeta también cambió en Drive. Revisa la Biblioteca.",
            );
          if (meta.name !== name || !meta.appProperties?.cumbreFolder)
            await patch(id, { name, appProperties: { cumbreFolder: tag } });
          folders.clear();
        }
        if (!id)
          id = await find(
            "'" +
              parent +
              "' in parents and mimeType = '" +
              mimeType +
              "' and name = '" +
              escaped +
              "'",
          );
        if (id && tag) {
          const meta = await info(id);
          if (
            meta.appProperties?.cumbreFolder &&
            meta.appProperties.cumbreFolder !== tag
          )
            id = undefined;
          else if (!meta.appProperties?.cumbreFolder && meta.ownedByMe)
            await patch(id, { appProperties: { cumbreFolder: tag } });
        }
        if (!id)
          id = (
            await (
              await request(api, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  name,
                  mimeType,
                  parents: [parent],
                  appProperties: tag ? { cumbreFolder: tag } : undefined,
                }),
              })
            ).json()
          ).id;
        if (!id) throw new SyncIssue("No se pudo crear la carpeta de Drive.");
        folders.set(cache, id);
      }
      parent = folders.get(cache)!;
    }
    return parent;
  }
  async function upload(
    path: string[],
    name: string,
    body: Blob,
    digest?: string,
    keys?: string[],
    dailySlot?: string,
  ) {
    name = safeName(name);
    const parent = await folder(path, keys);
    if (digest) {
      const existing = await find(
        "'" +
          parent +
          "' in parents and appProperties has { key='cumbre' and value='" +
          digest +
          "' }",
      );
      const match =
        existing ??
        (await find(
          "'" +
            parent +
            "' in parents and name = '" +
            name.replaceAll("\\", "\\\\").replaceAll("'", "\\'") +
            "'",
        ));
      if (match) {
        const { sha256Checksum } = await (
          await request(api + "/" + match + "?fields=sha256Checksum")
        ).json();
        if (sha256Checksum === digest) return match;
      }
    }
    const previous = dailySlot
      ? await find(
          "'" +
            parent +
            "' in parents and 'me' in owners and appProperties has { key='cumbreDaily' and value='" +
            dailySlot +
            "' }",
        )
      : undefined;
    const r = await request(
      "https://www.googleapis.com/upload/drive/v3/files" +
        (previous ? "/" + encodeURIComponent(previous) : "") +
        "?uploadType=resumable&fields=id,sha256Checksum",
      {
        method: previous ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Upload-Content-Type": body.type,
        },
        body: JSON.stringify({
          parents: previous ? undefined : [parent],
          name,
          appProperties: digest
            ? { cumbre: digest }
            : dailySlot
              ? { cumbreDaily: dailySlot }
              : undefined,
        }),
      },
    );
    const url = new URL(r.headers.get("Location") || "");
    if (url.origin !== "https://www.googleapis.com")
      throw new SyncIssue("Dirección de carga de Drive inesperada.");
    const result = await (
      await request(url.href, { method: "PUT", body })
    ).json();
    if (!result.id || (digest && result.sha256Checksum !== digest))
      throw new SyncIssue("Drive no confirmó la integridad del archivo.");
    return result.id as string;
  }
  async function arrange(item: FileEntry, old: Links[string]) {
    const row = await info(old.id);
    if (row.trashed || row.sha256Checksum !== old.digest)
      throw new SyncIssue(
        "El archivo ha cambiado en Drive. Revisa la Biblioteca antes de moverlo.",
      );
    const target = await folder(
      item.path,
      item.folderKeys,
      old.path?.map((name, i) =>
        item.folderKeys?.[i] === old.folderKeys?.[i] ? name : "",
      ),
    );
    const parent = row.parents?.[0];
    if (parent === target) return row.id;
    if (!parent || !row.ownedByMe || !row.appProperties?.cumbre)
      return drive.put(item, old.digest);
    const chain = await ancestors(parent);
    if (
      !chain ||
      chain.length !== 3 ||
      chain.some(
        (n, i) =>
          n !== safeName(old.path?.[i] ?? "") &&
          n !== safeName(item.path[i] ?? ""),
      )
    )
      throw new SyncIssue(
        "Se ha movido el archivo en Drive. Revisa sus carpetas antes de continuar.",
      );
    await patch(
      row.id,
      {},
      "?" + new URLSearchParams({ addParents: target, removeParents: parent }),
    );
    return row.id;
  }
  async function ancestors(parent: string) {
    const root = await folder([]);
    const path: string[] = [];
    while (parent && parent !== root && path.length <= 4) {
      const f = await info(parent);
      path.unshift(f.name);
      parent = f.parents?.[0] ?? "";
    }
    return parent === root ? path : undefined;
  }
  async function catalog() {
    folders.clear();
    const root = await folder([]);
    const rows: DriveRow[] = [];
    let pageToken = "";
    do {
      const params = new URLSearchParams({
        q: "trashed = false",
        spaces: "drive",
        fields: "nextPageToken,files(" + fields + ")",
        pageSize: "1000",
      });
      if (pageToken) params.set("pageToken", pageToken);
      const data = await (await request(api + "?" + params)).json();
      rows.push(...data.files);
      pageToken = data.nextPageToken;
    } while (pageToken);
    const index = new Map(rows.map((r) => [r.id, r]));
    const entries = rows.flatMap((row) => {
      const path: string[] = [];
      let parent = row.parents?.[0];
      while (parent && parent !== root && path.length <= 8) {
        const f = index.get(parent);
        if (!f) return [];
        path.unshift(f.name);
        parent = f.parents?.[0];
      }
      return parent === root &&
        path[0] !== "Copias de seguridad" &&
        row.mimeType !== folderMime
        ? [{ ...row, path }]
        : [];
    });
    return {
      root,
      entries,
      folders: rows.filter(
        (r) =>
          r.mimeType === folderMime &&
          (r.parents?.[0] === root ||
            index.get(r.parents?.[0] ?? "")?.parents?.[0] === root),
      ),
    };
  }
  async function download(id: string) {
    const row = await info(id);
    if (row.trashed || Number(row.size) > 20971520)
      throw new SyncIssue("El archivo está en la papelera o supera 20 MB.");
    const native =
      /^application\/vnd\.google-apps\.(document|spreadsheet|presentation|drawing)$/.test(
        row.mimeType,
      );
    const response = await request(
      api +
        "/" +
        id +
        (native ? "/export?mimeType=application%2Fpdf" : "?alt=media"),
    );
    const blob = await response.blob();
    if (!blob.size || blob.size > 20971520)
      throw new SyncIssue("El archivo está vacío o supera los 20 MB.");
    return new File([blob], row.name + (native ? ".pdf" : ""), {
      type: blob.type,
    });
  }
  async function quota(): Promise<{ usage: string; limit?: string }> {
    return (
      await (
        await request(
          "https://www.googleapis.com/drive/v3/about?fields=storageQuota",
        )
      ).json()
    ).storageQuota;
  }
  const drive: Library = {
    arrange,
    put: ({ path, name, data, folderKeys }, digest) =>
      upload(
        path,
        name,
        new Blob([decodeBytes(data)], {
          type: fileType(name),
        }),
        digest,
        folderKeys,
      ),
    async get(id) {
      const response = await request(
        api + "/" + encodeURIComponent(id) + "?alt=media",
      );
      const bytes = new Uint8Array(await response.arrayBuffer());
      return encodeBytes(bytes);
    },
  };
  return {
    clear: () => folders.clear(),
    ...drive,
    folder,
    info,
    download,
    catalog,
    quota,
    backup: (data: string | Blob, day?: string) =>
      upload(
        ["Copias de seguridad"],
        day
          ? "Cumbre-diaria-" + day + ".json"
          : "Cumbre-" + new Date().toISOString().replaceAll(":", "-") + ".json",
        data instanceof Blob
          ? data
          : new Blob([data], { type: "application/json" }),
        undefined,
        undefined,
        day ? String(Math.floor(Date.parse(day) / 86400000) % 7) : undefined,
      ),
  };
}

import { SyncIssue, type Library } from "./transfer.ts";
const api = "https://www.googleapis.com/drive/v3/files";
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
    const r = await fetch(url, {
      ...options,
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(90000),
    });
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
  async function folder(path: string[]) {
    let parent = "root";
    for (const raw of ["Cumbre", ...path]) {
      const name = raw.replace(/[\\/]/g, "-").slice(0, 160);
      const cache = JSON.stringify([parent, name]);
      if (!folders.has(cache)) {
        const mimeType = "application/vnd.google-apps.folder";
        const escaped = name.replaceAll("'", "\\'");
        let id = await find(
          "'" +
            parent +
            "' in parents and mimeType = '" +
            mimeType +
            "' and name = '" +
            escaped +
            "'",
        );
        if (!id)
          id = (
            await (
              await request(api, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, mimeType, parents: [parent] }),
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
  ) {
    const parent = await folder(path);
    if (digest) {
      const existing = await find(
        "'" +
          parent +
          "' in parents and appProperties has { key='cumbre' and value='" +
          digest +
          "' }",
      );
      if (existing) {
        const { sha256Checksum } = await (
          await request(api + "/" + existing + "?fields=sha256Checksum")
        ).json();
        if (sha256Checksum === digest) return existing;
      }
    }
    const r = await request(
      "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,sha256Checksum",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Upload-Content-Type": body.type,
        },
        body: JSON.stringify({
          parents: [parent],
          name,
          appProperties: digest ? { cumbre: digest } : undefined,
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
  const drive: Library = {
    put: ({ path, name, data }, digest) =>
      upload(
        path,
        name,
        new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], {
          type: name.toLowerCase().endsWith(".pdf")
            ? "application/pdf"
            : "application/octet-stream",
        }),
        digest,
      ),
    async get(id) {
      const response = await request(
        api + "/" + encodeURIComponent(id) + "?alt=media",
      );
      const bytes = new Uint8Array(await response.arrayBuffer());
      const chunks = [];
      for (let i = 0; i < bytes.length; i += 16384)
        chunks.push(String.fromCharCode(...bytes.subarray(i, i + 16384)));
      return btoa(chunks.join(""));
    },
  };
  return {
    ...drive,
    backup: (data: string) =>
      upload(
        ["Copias de seguridad"],
        "Cumbre-" + new Date().toISOString().replaceAll(":", "-") + ".json",
        new Blob([data], { type: "application/json" }),
      ),
  };
}

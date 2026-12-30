import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { defineConfig } from "vite";
export default defineConfig({
  define: {
    "import.meta.env.CUMBRE_VERSION": JSON.stringify(
      JSON.parse(readFileSync("package.json", "utf8")).version,
    ),
  },
  base: process.env.BASE_PATH || "/Cumbre-Study-Planner/",
  plugins: [
    {
      name: "offline",
      generateBundle: {
        order: "post",
        handler(_, bundle) {
          const html = bundle["index.html"].source;
          const hash = createHash("sha256");
          const publicFiles = readdirSync("public", {
            recursive: true,
            withFileTypes: true,
          })
            .filter((x) => x.isFile())
            .map(
              (x) =>
                x.parentPath.replaceAll("\\", "/").replace(/^public\/?/, "") +
                (x.parentPath === "public" ? "" : "/") +
                x.name,
            )
            .sort();
          for (const path of publicFiles)
            hash.update(path).update(readFileSync("public/" + path));
          const names = Object.keys(bundle).sort();
          for (const path of names) {
            const file = bundle[path];
            hash
              .update(path)
              .update(file.type === "asset" ? file.source : file.code);
          }
          const assets = [
            ...publicFiles,
            ...names.filter((x) => x !== "index.html" && !x.endsWith(".map")),
          ].map((x) => "./" + x);
          const critical = assets.filter(
            (x) => !/(?:\/pdf[.-]|\/ascent-[1-9]|-license\.txt)/.test(x),
          );
          this.emitFile({
            type: "asset",
            fileName: "sw.js",
            source: `const key="study-planner-${hash.digest("hex").slice(0, 20)}"
const home=new URL("./",self.location.href).href
const urls=new Set(${JSON.stringify(assets)}.map(x=>new URL(x,home).href))
const critical=${JSON.stringify(critical)}.map(x=>new URL(x,home).href)
const html=${JSON.stringify(html)}
const page=()=>new Response(html,{headers:{"Content-Type":"text/html; charset=utf-8"}})
self.addEventListener("message",e=>{if(e.data==="update")e.waitUntil(self.skipWaiting())})
self.addEventListener("install",e=>e.waitUntil((async()=>{
 const cache=await caches.open(key);
 await cache.addAll(critical.map(url=>new Request(url,{cache:"reload"})));
 await cache.put(home,page())
})()))
self.addEventListener("activate",e=>e.waitUntil((async()=>{
 const live=await self.clients.matchAll({includeUncontrolled:true});
 if(!live.length)for(const k of await caches.keys())if(k.startsWith("study-planner-")&&k!==key)await caches.delete(k);
 await self.clients.claim()
})()))
self.addEventListener("fetch",e=>{
 const req=e.request;
 if(req.method!=="GET")return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin)return;
 if(req.mode==="navigate"&&(url.pathname===new URL(home).pathname||url.pathname===new URL("index.html",home).pathname)){
 if(url.searchParams.has("recuperar")){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),5000);
 e.respondWith(fetch(req,{cache:"no-store",signal:ctrl.signal}).then(r=>r.ok?r:page()).catch(page).finally(()=>clearTimeout(timer)))
 }else e.respondWith(page());
 return;
 }
 if(urls.has(url.href))e.respondWith((async()=>{
 const cache=await caches.open(key),hit=await cache.match(req,{ignoreVary:true});
 if(hit)return hit;
 const r=await fetch(req);
 if(r.ok&&r.status===200)await cache.put(req,r.clone()).catch(()=>{});
 return r;
 })());
 else if(url.href.startsWith(home+"assets/"))e.respondWith(caches.match(req).then(hit=>hit||fetch(req)))
})`,
          });
        },
      },
    },
  ],
});

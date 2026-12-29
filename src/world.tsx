const colors: Record<string, string> = {
  k: "#231e2b",
  r: "#df593e",
  o: "#ff9645",
  y: "#ffcf53",
  w: "#fff1c4",
  g: "#54af78",
  t: "#27635a",
  b: "#64c7df",
  d: "#386289",
  s: "#a95633",
  h: "#d18a4b",
  p: "#b492e3",
};
const art = [
  ".....kk..kk./....kook.ksk/...korrkkssk/..korrrrksk./.korrrrrrrk./korrrkkrrrrk/kkkkkwwkkkkk/.khwhhhhwsk./.kyykkskyyk./.khhksskhsk./.kssksskssk./.kkkkkkkkkk.",
  "..kk....kk../.kwk.kk.kwk./krrrrrrrrrrk/krrrrrrrrrrk/kkkkkkkkkkkk/kwwwwwwwwwwk/kwddwddwddwk/kwwwwwwwwwwk/kwddwrrwddwk/kwwwwwwwwwwk/kssssssssssk/.kkkkkkkkkk.",
  "....kkkk..../..kkrrrrkk../.krwwwwwwrk./.krwrrrrwrk./krwrwwwwrwrk/krwrwrrwrwrk/krwrwrrwrwrk/krwrwwwwrwrk/.krwrrrrwrk./.krwwwwwwrk./..kkrrrrkk../....kkkk....",
  "..kkkkkkkkk./.kbbbbbbbbdk/.kbddddddbdk/.kbdwwwwdbdk/.kbdwwwwdbdk/.kbddddddbdk/.kbbbbbbbbdk/.kdddddddddk/.kkkkkkkkkk./.kwwwwwwwsk./.kssssssssk./..kkkkkkkkk.",
  "....kkkk..../.kk.kwwk.kk./kwwkbwwbkwwk/kbwwbbbbwwbk/.kbbkkkkbbk./kbwbk..kbwbk/kbwbk..kbwbk/.kbbkkkkbbk./kbwwbbbbwwbk/kbbkbbbbkbbk/.kk.kbbk.kk./....kkkk....",
  ".kkk......../.kgkkkk.kk../.kgkrrkkbbk./.kykookkbbk./.kgkrrkkwwk./.kgkrrkkbbk./.kgkrrkkbbk./.kykookkbbk./.ktksskkddk./kkkkkkkkkkkk/khhhhhhhhhhk/kkkkkkkkkkkk",
  "....kkkk..../...koorrk.../..korrrrrk../.krrrrrrrrk./.kooooooork./.kkkkkkkkkk./.kswwwwwwsk./.kswkwkw wsk./..kwwwwwwk../...khhhhk.../..kggyyggk../..kkkkkkkk..".replace(
    " ",
    "",
  ),
  ".......kk.../..kk..kwyk../.kwwkkwwyyk./kwwwyywgggyk/kwggywgttgyk/kwggyywwwywk/kwwyywwrrywk/kwbbyywwyywk/kwbbbbyywwyk/kyyykkbbwwyk/.kkk..kkkyyk/.........kk.",
  "....kkkk..../...khhhhk.../..kkkkkkkk../.khoooooohk./.khhhhhhhhk./.kskkyykksk./kksskyyksskk/khkkkkkkkkhk/khkhoooohkhk/kskhhhhhhksk/.kssssssssk./..kkkkkkkk..",
  "..kkkkkkkkk./.kwwwwwwwywk/.kywwwwwwkyk/.kywsssswkk./.kywwwwwwk../.kywsswwwk../.kywwwwwwk../.kywsssrwk../.kywwwrrrk../kkkkkkkrwk../khhhhhhyyk../.kkkkkkkk...",
  "..kkkkkkkk../..kwyyyyok../kkkwyyyyokkk/kykwyyyyokyk/kykoyyyyokyk/.kkoyyyookk./...kooyok.../....kyyk..../....kook..../...koyyok.../..kssssssk../..kkkkkkkk..",
  ".....k....../....krk...../....kork..../..k.korrk.../.krkoorrk.k./.krooyoorkrk/kroooyyoorrk/krooywyyoork/kroyywwyyork/.koyywwyyok./..kooyyook../...kkkkkk...",
  ".....oo...../.o...oo...o./..o......o../....oooo..../...oyyyyo.../oo.oywwyo.oo/oo.oyyyyo.oo/...oyyyyo.../....oooo..../..o......o../.o...oo...o./.....oo.....",
];
const sprites = art.map((sprite) => {
  const paths: Record<string, string> = {};
  sprite.split("/").forEach((row, y) =>
    [...row].forEach((key, x) => {
      if (colors[key])
        paths[key] = (paths[key] ?? "") + "M" + x + " " + y + "h1v1h-1Z";
    }),
  );
  return Object.entries(paths).map(([key, d]) => (
    <path key={key} fill={colors[key]} d={d} />
  ));
});
export function Relic({ index }: { index: number }) {
  return (
    <svg
      aria-hidden="true"
      className="relic"
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
    >
      {sprites[index]}
    </svg>
  );
}

export function Pines() {
  return (
    <svg
      className="pines"
      aria-hidden="true"
      viewBox="0 0 120 38"
      shapeRendering="crispEdges"
    >
      <path
        fill="currentColor"
        d="M0 25h8v-4h6v-3h6v-4h6v-3h5V7h5V3h5v5h5v4h5v4h6v4h8v-3h6v-4h5V9h6V6h6v4h6v5h5v4h7v4h14v15H0Z"
      />
      {Array.from({ length: 18 }, (_, i) => (
        <path
          key={i}
          fill={i < 9 ? "#205347" : "#102e2e"}
          transform={`translate(${(i % 9) * 15 + (i < 9 ? -7 : 0)} ${(i < 9 ? 12 : 19) + ((i * 7) % 10)})`}
          d="M-1 0h2v4h2v3h2v3H3v2h3v3h2v20H-8V15h2v-3h3v-2h-2V7h2V4h2Z"
        />
      ))}
    </svg>
  );
}

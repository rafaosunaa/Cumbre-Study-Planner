import { useEffect, useRef } from "react";

// A fixed seed keeps the ridges and branches in place between visits.
function drawValley(ctx: CanvasRenderingContext2D) {
  let seed = 873;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const { width: w, height: h } = ctx.canvas;
  ctx.clearRect(0, 0, w, h);
  const rect = (x: number, y: number, width: number, height: number) =>
    ctx.fillRect(
      Math.round(x),
      Math.round(y),
      Math.ceil(width),
      Math.ceil(height),
    );
  function ridge(points: [number, number][], rough: number) {
    const heights: number[] = [];
    function split(a: number, b: number, y: number, z: number) {
      if (b - a < 2) {
        heights[a] = Math.round(y);
        return;
      }
      const m = (a + b) >> 1,
        mid = (y + z) / 2 + (rand() - 0.5) * Math.pow(b - a, 0.66) * rough;
      split(a, m, y, mid);
      split(m, b, mid, z);
    }
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1]!,
        [xx, yy] = points[i]!;
      split(x, xx, y, yy);
    }
    return heights;
  }
  function layer(heights: number[], color: string) {
    ctx.fillStyle = color;
    heights.forEach((y, x) => rect(x, y, 1, h - y));
  }
  layer(
    ridge(
      [
        [0, 211],
        [26, 202],
        [77, 222],
        [161, 208],
        [255, 248],
        [457, 232],
        [530, 208],
        [576, 224],
        [639, 201],
        [w, 214],
      ],
      0.9,
    ),
    "#b5c5b9",
  );
  const peaks = ridge(
    [
      [0, 231],
      [50, 217],
      [113, 189],
      [161, 222],
      [236, 253],
      [345, 266],
      [449, 251],
      [513, 224],
      [570, 188],
      [607, 210],
      [w, 228],
    ],
    0.8,
  );
  layer(peaks, "#91afb2");
  // Broken sunlit rock faces follow the skyline.
  for (const [x, y, dir] of [
    [113, 189, 1],
    [570, 188, -1],
    [50, 217, 1],
    [607, 210, -1],
  ] as const) {
    for (let j = 0; j < 52; j++) {
      const start = x + dir * (rand() * 35 - 5);
      const length = rand() * 37 + 3;
      let dx = start;
      for (let k = 0; k < length; k++) {
        dx += dir * (rand() * 2.2 - 0.35);
        const top = (peaks[Math.round(start)] ?? y) + k;
        if (top > (peaks[Math.round(dx)] ?? Infinity)) {
          ctx.fillStyle = j % 4 ? "#b5c8bf" : "#a5bdb9";
          rect(dx, top, rand() * 3, 1);
        }
      }
    }
  }
  function pine(x: number, base: number, size: number) {
    const top = base - size;
    rect(x - size * 0.012, top, size * 0.024, size);
    for (let d = 2; d < size * 0.92; d += Math.max(1, size * 0.041)) {
      const radius = d * (0.13 + rand() * 0.16);
      for (const sign of [-1, 1]) {
        const drop = 0.22 + rand() * 0.36;
        for (let i = 0; i < radius; i++) {
          const yy = top + d + drop * i;
          rect(
            x + i * sign,
            yy,
            1,
            1 + (radius - i) * 0.32 + rand() * size * 0.031,
          );
          if (rand() > 0.74) rect(x + i * sign, yy - 2, 1, 3);
        }
      }
    }
  }
  function forest(points: [number, number][], color: string, size: number) {
    const line = ridge(points, 0.47);
    layer(line, color);
    for (
      let x = 0;
      x < w;
      x += 1 + Math.floor(rand() * Math.max(2, size * 0.14))
    )
      pine(x, (line[x] ?? 0) + 1, 3 + rand() * size);
  }
  forest(
    [
      [0, 235],
      [48, 252],
      [109, 251],
      [185, 285],
      [302, 309],
      [394, 327],
      [472, 277],
      [530, 253],
      [591, 262],
      [w, 227],
    ],
    "#799fa0",
    6,
  );
  forest(
    [
      [0, 263],
      [60, 246],
      [158, 282],
      [240, 295],
      [321, 330],
      [417, 349],
      [540, 301],
      [622, 268],
      [w, 271],
    ],
    "#608b8d",
    11,
  );
  forest(
    [
      [0, 269],
      [75, 283],
      [180, 338],
      [258, 354],
      [366, 362],
      [460, 335],
      [571, 315],
      [654, 263],
      [w, 271],
    ],
    "#466f78",
    24,
  );
  forest(
    [
      [0, 306],
      [83, 315],
      [145, 352],
      [238, 377],
      [372, 394],
      [508, 355],
      [590, 325],
      [w, 289],
    ],
    "#345a65",
    36,
  );
  forest(
    [
      [0, 316],
      [45, 325],
      [115, 354],
      [216, 374],
      [368, 398],
      [521, 365],
      [610, 348],
      [w, 303],
    ],
    "#254853",
    12,
  );
  for (const [x, y, size] of [
    [18, 338, 104],
    [58, 346, 90],
    [85, 359, 73],
    [122, 367, 40],
    [646, 339, 110],
    [616, 351, 78],
    [572, 365, 54],
    [536, 369, 32],
  ] as const)
    pine(x, y, size);
}
export function Valley() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) drawValley(ctx);
  }, []);
  return (
    <div className="valley" aria-hidden="true">
      <svg
        viewBox="0 0 672 378"
        preserveAspectRatio="xMidYMid slice"
        shapeRendering="crispEdges"
      >
        {[
          [38, 111, 1],
          [527, 108, 1.06],
          [466, 141, 0.5],
          [143, 168, 0.36],
        ].map(([x, y, k]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
            <path
              fill="#fff3d4"
              opacity=".58"
              d="M0 16h13v-2h6v-3h6v-1h4V7h7V4h3V2h5V0h7v2h5v3h4v3h9V6h6v-2h7v2h4v4h5v2h7v2h8v1h12v1H88v2H42v-1H18v-1Z"
            />
            <path
              fill="#fff3d4"
              opacity=".42"
              d="M12 19h58v1H12zm70-1h17v1H82z"
            />
          </g>
        ))}
      </svg>
      <canvas ref={ref} width="672" height="378" />
    </div>
  );
}

export function Ivy({ side = "" }: { side?: string }) {
  return (
    <svg
      className={"ivy " + side}
      aria-hidden="true"
      viewBox="0 0 100 100"
      shapeRendering="crispEdges"
    >
      <path
        d="M10 92Q28 90 19 75T23 50L59 18Q71 5 89 19Q99 26 90 29"
        stroke="#28321c"
        strokeWidth="4"
        fill="none"
      />
      <path
        d="M10 91Q28 89 19 74T23 49L59 17Q71 4 89 18Q99 25 90 28"
        stroke="#7b9043"
        strokeWidth="1.5"
        fill="none"
      />
      {[
        [18, 80, 155],
        [17, 63, 222],
        [24, 49, 22],
        [31, 41, 194],
        [44, 31, 33],
        [58, 18, 190],
        [66, 14, 55],
        [75, 12, 249],
        [85, 16, -14],
      ].map(([x, y, r], i) => (
        <g
          key={x}
          transform={`translate(${x} ${y}) rotate(${r}) scale(${i % 3 === 0 ? 0.8 : 1})`}
        >
          <path
            fill="#28321c"
            d="M0 0V-4H5V-6H9V-4H13V-1H17V3H12V6H6V4H3V2H0Z"
          />
          <path fill="#578239" d="M1 0V-3H6V-5H8V-3H12V0H15V2H10V5H7V3H4V1Z" />
          <path fill="#a2b957" d="M2-2H8V-1H12V1H7V0H2Z" />
        </g>
      ))}
    </svg>
  );
}

export function Brackets() {
  return (
    <span aria-hidden="true" className="brackets">
      {[0, 1, 2, 3].map((i) => (
        <svg key={i} viewBox="0 0 24 24" shapeRendering="crispEdges">
          <path fill="#512f1e" d="M2 0H24V5L5 24H0V2Z" />
          <path fill="#a56439" d="M2 1H23V3L3 22H1V2Z" />
          <path fill="#d59556" d="M2 2H22V3H3V20H2Z" />
          <path fill="#784328" d="M6 17L18 5H20L6 19Z" />
          <circle cx="7" cy="7" r="3" fill="#593b29" />
          <circle cx="7" cy="7" r="2" fill="#9d8b72" />
          <rect x="6" y="5" width="2" height="1" fill="#fae2ad" />
        </svg>
      ))}
    </span>
  );
}

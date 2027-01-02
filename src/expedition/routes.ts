// Each climb is traced in a shared 1000 × 320 viewBox. A level can include
// several bends, so the walker follows the artwork between the seven stops.
export const mountains = [
  "Pradera del Alba",
  "Bosque de Ámbar",
  "Valle de los Ríos",
  "Colinas del Viento",
  "Selva de Bruma",
  "Desfiladero Rojo",
  "Agujas de Basalto",
  "Glaciar Boreal",
  "Islas del Cielo",
  "La Gran Ascensión",
];
export const landmarks = [
  "Campamento base|Lavanda|Primer cercado|Peña verde|Los bancales|Subida al molino",
  "Farol del valle|Arces|Raíces|Rellano|Claro dorado|Roble hueco",
  "Orilla oeste|Los tablones|Primera pasarela|El barranco|Salto de agua|Molino del río",
  "Cabaña del pastor|Tomillo|El arco|Pinos del viento|Las ruinas|Torre del vigía",
  "Farol de piedra|Helechos|El musgo|Salto de plata|Puente de piedra|Templo de la bruma",
  "Roca roja|Primer anclaje|Los tablones|El vacío|Los tensores|Escalones del arco",
  "Mojón de piedra|Bloques|Primera cuerda|El espolón|Vía alta|La arista",
  "Refugio polar|Ventisquero|Hielo azul|Grieta|Paso blanco|Luz del norte",
  "Isla baja|Primer arco|Escala de luz|Ruinas|Jardín aéreo|Puerta celeste",
  "Último refugio|La base|Pared sur|Anclaje|La chimenea|Cresta final",
].map((row) => row.split("|"));
export const span = 600;
export const summit = mountains.length * span;
type Point = [number, number];
function trace(points: Point[], stops: number[]) {
  const distances = [0];
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i]!,
      [px, py] = points[i - 1]!;
    distances.push(distances[i - 1]! + Math.hypot(x - px, y - py));
  }
  return { points, stops, distances, markers: stops.map((i) => points[i]!) };
}
export const tracks = [
  trace(
    [
      [100, 298],
      [153, 285],
      [198, 283],
      [250, 262],
      [304, 261],
      [350, 238],
      [405, 236],
      [470, 218],
      [510, 190],
      [587, 186],
      [652, 162],
      [702, 132],
      [745, 131],
      [805, 101],
      [867, 76],
      [900, 74],
    ],
    [0, 3, 5, 8, 10, 13, 15],
  ),
  trace(
    [
      [100, 306],
      [163, 282],
      [208, 280],
      [275, 248],
      [353, 246],
      [410, 230],
      [466, 229],
      [550, 182],
      [615, 181],
      [721, 132],
      [767, 131],
      [850, 89],
      [900, 85],
    ],
    [0, 2, 4, 6, 8, 10, 12],
  ),
  trace(
    [
      [100, 301],
      [118, 300],
      [198, 266],
      [251, 265],
      [318, 237],
      [393, 236],
      [468, 205],
      [544, 174],
      [610, 174],
      [715, 128],
      [761, 127],
      [870, 75],
      [900, 74],
    ],
    [0, 2, 4, 6, 8, 10, 12],
  ),
  trace(
    [
      [100, 298],
      [136, 296],
      [183, 270],
      [233, 268],
      [335, 235],
      [385, 233],
      [448, 226],
      [512, 208],
      [575, 174],
      [622, 170],
      [646, 148],
      [702, 147],
      [780, 119],
      [825, 118],
      [890, 78],
      [910, 77],
    ],
    [0, 3, 5, 7, 10, 13, 15],
  ),
  trace(
    [
      [110, 290],
      [156, 287],
      [252, 240],
      [325, 238],
      [349, 237],
      [440, 191],
      [500, 190],
      [575, 158],
      [637, 154],
      [718, 123],
      [766, 122],
      [856, 78],
      [900, 72],
    ],
    [0, 2, 4, 6, 8, 10, 12],
  ),
  trace(
    [
      [96, 284],
      [182, 257],
      [240, 248],
      [317, 244],
      [392, 235],
      [476, 219],
      [555, 202],
      [606, 189],
      [675, 163],
      [739, 139],
      [756, 130],
      [794, 129],
      [854, 86],
      [877, 84],
      [915, 54],
    ],
    [0, 2, 4, 6, 8, 11, 14],
  ),
  trace(
    [
      [102, 285],
      [196, 281],
      [259, 253],
      [325, 252],
      [411, 196],
      [448, 194],
      [493, 191],
      [522, 190],
      [586, 154],
      [624, 141],
      [682, 137],
      [742, 102],
      [793, 101],
      [835, 80],
      [875, 79],
      [910, 54],
    ],
    [0, 2, 4, 7, 10, 12, 15],
  ),
  trace(
    [
      [145, 305],
      [247, 269],
      [302, 248],
      [346, 246],
      [417, 210],
      [469, 207],
      [515, 198],
      [575, 165],
      [644, 162],
      [740, 120],
      [791, 119],
      [895, 66],
    ],
    [0, 1, 3, 5, 7, 9, 11],
  ),
  trace(
    [
      [108, 295],
      [132, 285],
      [194, 284],
      [278, 249],
      [350, 248],
      [440, 210],
      [507, 209],
      [597, 169],
      [662, 167],
      [744, 128],
      [801, 127],
      [869, 89],
      [900, 88],
    ],
    [0, 2, 4, 6, 8, 10, 12],
  ),
  trace(
    [
      [102, 299],
      [200, 296],
      [266, 284],
      [363, 268],
      [450, 266],
      [485, 261],
      [486, 133],
      [533, 131],
      [613, 116],
      [695, 109],
      [759, 101],
      [821, 91],
      [878, 79],
    ],
    [0, 2, 5, 6, 8, 10, 12],
  ),
];
export function locationAt(total: number) {
  const xp = Math.min(summit, Math.max(0, Number.isFinite(total) ? total : 0));
  const route = Math.min(mountains.length - 1, Math.floor(xp / span));
  const local = xp - route * span;
  const index = Math.min(5, Math.floor(local / 100));
  const { points, stops, distances } = tracks[route]!;
  const start = stops[index]!,
    end = stops[index + 1]!;
  const distance =
    distances[start]! +
    (distances[end]! - distances[start]!) * (local / 100 - index);
  let segment = start;
  while (segment + 1 < end && distances[segment + 1]! <= distance) segment++;
  const f =
    (distance - distances[segment]!) /
    (distances[segment + 1]! - distances[segment]!);
  const a = points[segment]!,
    b = points[segment + 1]!;
  const slope = (a[1] - b[1]) / (b[0] - a[0]);
  return {
    route,
    index,
    segment,
    x: (a[0] + (b[0] - a[0]) * f) / 10,
    y: (a[1] + (b[1] - a[1]) * f) / 3.2,
    name: mountains[route],
    altitude: Math.floor(xp),
    local,
    percent: Math.floor((local * 100) / span),
    global: Math.floor((xp * 100) / summit),
    remaining: span - local,
    done: xp === summit,
    climbing: slope > 0.58,
    uphill: slope > 0.18,
  };
}

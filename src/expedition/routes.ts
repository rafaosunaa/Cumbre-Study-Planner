// Each panorama overlaps its neighbour by 20%. The shared landmark is at 90% / 10%.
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
  "Campamento base|Lavanda|El molino|Campo dorado|Roble viejo|Linde del bosque",
  "Arco de hojas|Helechos|Claro del ciervo|Tronco hueco|Pinar|Bajada al río",
  "Embarcadero|Orilla oeste|Los tablones|Corriente azul|Orilla este|El recodo",
  "Torre del vigía|Tomillo|La cuesta|Paso alto|El balcón|Senda del pastor",
  "Abetos gemelos|Musgo|Rocalla|Salto de plata|Escalinata|Mirador",
  "Portal de roca|Cornisa|Puente colgante|El vacío|Los tensores|La otra orilla",
  "Mojón de piedra|Bloques|Primera cuerda|El espolón|Vía alta|La arista",
  "Refugio polar|Ventisquero|Hielo azul|Grieta|Paso blanco|Luz del norte",
  "Puerta celeste|Isla baja|Escala de luz|Ruinas|Jardín aéreo|Umbral",
  "Último refugio|La base|Pared sur|Anclaje|La chimenea|Cresta final",
].map((row) => row.split("|"));
export const span = 600;
export const summit = mountains.length * span;
// Pixel coordinates in the 1000 × 320 art. One section per level.
export const tracks: [number, number][][] = [
  [
    [100, 238],
    [232, 229],
    [362, 236],
    [502, 217],
    [640, 225],
    [769, 207],
    [900, 203],
  ],
  [
    [100, 203],
    [254, 221],
    [380, 190],
    [492, 201],
    [620, 163],
    [736, 185],
    [900, 218],
  ],
  [
    [100, 218],
    [255, 230],
    [370, 205],
    [508, 202],
    [654, 205],
    [766, 180],
    [900, 189],
  ],
  [
    [100, 189],
    [225, 224],
    [371, 186],
    [494, 134],
    [600, 158],
    [754, 121],
    [900, 174],
  ],
  [
    [100, 174],
    [224, 199],
    [365, 132],
    [506, 168],
    [634, 162],
    [746, 109],
    [900, 156],
  ],
  [
    [100, 156],
    [213, 139],
    [345, 175],
    [490, 192],
    [640, 177],
    [776, 132],
    [900, 159],
  ],
  [
    [100, 159],
    [240, 193],
    [380, 198],
    [447, 127],
    [615, 156],
    [682, 105],
    [900, 147],
  ],
  [
    [100, 147],
    [250, 193],
    [357, 152],
    [492, 184],
    [613, 132],
    [771, 107],
    [900, 152],
  ],
  [
    [100, 152],
    [257, 210],
    [393, 171],
    [492, 139],
    [662, 124],
    [758, 170],
    [900, 188],
  ],
  [
    [100, 188],
    [323, 212],
    [469, 200],
    [495, 146],
    [526, 89],
    [662, 78],
    [900, 75],
  ],
];
export function locationAt(total: number) {
  const xp = Math.min(summit, Math.max(0, Number.isFinite(total) ? total : 0));
  const route = Math.min(mountains.length - 1, Math.floor(xp / span));
  const local = xp - route * span;
  const index = Math.min(5, Math.floor(local / 100));
  const f = local / 100 - index;
  const track = tracks[route];
  const a = track?.[index],
    b = track?.[index + 1];
  if (!a || !b) throw Error("Tramo de montaña inexistente");
  return {
    route,
    index,
    x: (a[0] + (b[0] - a[0]) * f) / 10,
    y: (a[1] + (b[1] - a[1]) * f) / 3.2,
    name: mountains[route],
    altitude: Math.floor(xp),
    local,
    percent: Math.floor((local * 100) / span),
    global: Math.floor((xp * 100) / summit),
    remaining: span - local,
    done: xp === summit,
    climbing: (a[1] - b[1]) / (b[0] - a[0]) > 0.7,
  };
}

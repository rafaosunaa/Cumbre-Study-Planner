import type { Explorer } from "./model.ts";
import { stops } from "./trail.ts";

export const starter: Explorer = {
  name: "Explorador",
  skin: 1,
  hair: 0,
  style: 0,
  hat: "beanie",
  jacket: "gold",
  bag: "leather",
  pet: "none",
  owned: [],
};
export type Item = Explorer["owned"][number];
export const shop = [
  {
    id: "mint",
    slot: "jacket",
    name: "Chaqueta de menta",
    price: 10,
    level: 1,
  },
  { id: "fox", slot: "pet", name: "Zorro del bosque", price: 20, level: 1 },
  { id: "sun", slot: "hat", name: "Gorro de sol", price: 25, level: 2 },
  { id: "glacier", slot: "bag", name: "Mochila glaciar", price: 30, level: 2 },
  { id: "cat", slot: "pet", name: "Gato de las nieves", price: 35, level: 3 },
  {
    id: "violet",
    slot: "jacket",
    name: "Chaqueta de brezo",
    price: 40,
    level: 3,
  },
  { id: "night", slot: "bag", name: "Mochila nocturna", price: 45, level: 4 },
  { id: "crown", slot: "hat", name: "Corona de la cima", price: 60, level: 6 },
] as const;
export const wallet = (h: Explorer, t: { coins: number }) =>
  Math.max(
    0,
    t.coins -
      shop.reduce((n, g) => n + (h.owned.includes(g.id) ? g.price : 0), 0),
  );
export function equip(
  h: Explorer,
  id: Item,
  t: { coins: number; level: number },
): Explorer {
  const item = shop.find((x) => x.id === id)!;
  const owned = h.owned.includes(id);
  if (!owned && (t.level < item.level || wallet(h, t) < item.price))
    throw Error("Faltan monedas o nivel");
  return { ...h, owned: owned ? h.owned : [...h.owned, id], [item.slot]: id };
}
export const mountains = [
  "Sierra del Alba",
  "Valle de Ámbar",
  "Cordillera Boreal",
];
// Coordinates use percentages of the artwork. Each row covers 100 XP.
const track = [
  [
    [19, 88],
    [25, 85],
    [32, 82],
  ],
  [
    [32, 82],
    [39, 79],
    [43, 76],
    [45, 72],
  ],
  [
    [45, 72],
    [47, 68],
    [52, 66],
    [60, 64],
  ],
  [
    [60, 64],
    [65, 63],
    [69, 61],
    [68.5, 59],
    [74, 57],
  ],
  [
    [74, 57],
    [81, 55],
    [80.5, 51],
    [84, 48],
    [88, 45],
  ],
  [
    [88, 45],
    [93, 41],
    [92, 38],
    [89, 35],
    [91, 31],
  ],
];
export function locationAt(xp: number) {
  xp = Math.max(0, xp);
  const route = Math.floor(xp / 600);
  const index = Math.floor(xp / 100) % stops.length;
  const section = track[index];
  const step = ((xp % 100) / 100) * (section.length - 1);
  const i = Math.floor(step),
    a = section[i],
    b = section[i + 1],
    f = step - i;
  return {
    x: a[0] + (b[0] - a[0]) * f,
    y: a[1] + (b[1] - a[1]) * f,
    route,
    index,
    name: mountains[route % mountains.length],
    altitude: Math.floor((xp % 600) * 5),
  };
}

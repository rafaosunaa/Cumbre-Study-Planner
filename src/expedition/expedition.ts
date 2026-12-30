import type { Explorer } from "../domain/model.ts";
export { locationAt, mountains } from "./routes.ts";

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
  id: Item | "beanie" | "leather" | "gold" | "none",
  t: { coins: number; level: number },
): Explorer {
  if (id === "beanie") return { ...h, hat: id };
  if (id === "leather") return { ...h, bag: id };
  if (id === "gold") return { ...h, jacket: id };
  if (id === "none") return { ...h, pet: id };
  const item = shop.find((x) => x.id === id);
  if (!item) throw Error("Artículo desconocido");
  const owned = h.owned.includes(id);
  if (!owned && (t.level < item.level || wallet(h, t) < item.price))
    throw Error("Faltan monedas o nivel");
  return { ...h, owned: owned ? h.owned : [...h.owned, id], [item.slot]: id };
}

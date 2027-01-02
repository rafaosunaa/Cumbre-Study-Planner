import { memo } from "react";
import type { Explorer } from "../domain/model.ts";

export const skin = ["#ffdfb4", "#f6b77f", "#d78957", "#a85e3f", "#714334"];
export const hair = ["#673322", "#301f29", "#e6a544", "#af4a27", "#ded5ca"];
export const coats = {
  gold: ["#ffc439", "#ba581d"],
  red: ["#f15939", "#9c2d29"],
  blue: ["#5cbceb", "#265d95"],
  mint: ["#8efdbc", "#197956"],
  violet: ["#d499ff", "#783d9f"],
};
const packs = {
  leather: ["#c67a38", "#884426"],
  forest: ["#70a252", "#365533"],
  glacier: ["#90daea", "#438399"],
  night: ["#7362a5", "#38325a"],
};
const hats = {
  beanie: ["#e8532d", "#aa2825"],
  green: ["#43af86", "#206455"],
  sun: ["#ffdb5b", "#e09825"],
  bare: [],
  crown: ["#ffc835", "#dd8520"],
};
export const Avatar = memo(function Avatar({
  h,
  portrait = false,
  pose = "stand",
}: {
  h: Explorer;
  portrait?: boolean;
  pose?: "stand" | "tea" | "map";
}) {
  const [coat, shade] = coats[h.jacket] ?? coats.gold,
    [pack, shadow] = packs[h.bag] ?? packs.leather,
    [cap, trim] = hats[h.hat] ?? hats.beanie;
  const face = skin[h.skin] ?? skin[1],
    locks = hair[h.hair] ?? hair[0];
  return (
    <svg
      aria-hidden="true"
      viewBox={portrait ? "0 0 34 30" : "0 0 35 42"}
      className="sprite"
      data-pose={pose}
      shapeRendering="crispEdges"
    >
      <g fill="#281e24">
        {pose !== "stand" ? (
          <g>
            <path d="M2 36h3v-4h14v2h3v7H2z" />
            <path fill="#827478" d="M4 37h3v-4h10v2h3v4H4z" />
            <path fill="#b9ada1" d="M7 34h10v2H7z" />
            <path d="M12 30h15v6h4v5h-9v-5h-2v5h-7v-5h-1z" />
            <path fill="#536176" d="M14 31h11v5h-2v-2h-5v3h-4z" />
            <path fill="#b2673c" d="M23 37h5v2h-5zM14 38h4v1h-4z" />
          </g>
        ) : (
          <>
            <g className="foot-b">
              <path d="M15 29h9v5h2v3h3v4H19v-4h-4z" />
              <path fill="#57626a" d="M17 31h5v4h2v2h-4v-2h-3z" />
              <path fill="#a76233" d="M21 37h4v1h2v1h-6z" />
            </g>
            <g className="foot-a">
              <path d="M10 28h10v6h-3v4h3v3H9v-6h1z" />
              <path fill="#364456" d="M12 30h5v3h-2v3h-4z" />
              <path fill="#ae6632" d="M11 36h4v2h2v1h-6z" />
            </g>
          </>
        )}
        <g className="hiker-body">
          <path d="M9 18h14v4h2v10H8V20h1Z" />
          <path fill={shade} d="M11 20h11v3h1v7H10v-8h1Z" />
          <path fill={coat} d="M13 21h9v3h1v5H12z" />
          <path fill="#fff1a7" d="M21 23h1v5h-1zM14 21h5v1h-5z" />
          <path d="M4 17h8v2h3v12h-2v2H3v-2H1V20h3z" />
          <path fill={shadow} d="M5 18h6v2h2v10h-2v1H3V21h2z" />
          <path fill={pack} d="M5 19h5v2h2v4H3v-4h2zM4 27h6v3H4z" />
          <path fill="#ffce76" d="M5 20h5v1H5zM6 24h2v3H6zM4 28h4v1H4z" />
          <path d="M13 21h3v2h2v5h-3v-4h-2z" />
          <path fill="#e85025" d="M13 19h10v3h-9zM8 16h6v3H8v1H3v-2h5z" />
          <g className="pickaxe">
            <path d="M17 25h5v-2h3v-6h5v11h-5v2h-8z" />
            <path fill={coat} d="M18 26h6v-2h2v-5h2v8h-5v1h-5z" />
            <path stroke="#562c24" strokeWidth="2" d="M26 24l6-19" />
            <path fill="#cdf2ff" stroke="#362738" d="M26 6l5-3 4 2v3l-4-2z" />
            <path fill={face} d="M26 17h3v4h-3z" />
            <path stroke="#f77933" fill="none" d="M9 29h15l8-29M11 29v4h7v-4" />
          </g>
          <g className="staff">
            <path d="M29 19h2v5h-1v6h-1v6h-1v5h-2v-6h1v-6h1v-7h1z" />
            <path fill="#d68c40" d="M29 23h1v6h-1zM28 30h1v5h-1z" />
            <path d="M16 23h5v2h4v-2h5v5h-4v2h-8v-2h-2z" />
            <path fill={coat} d="M17 24h3v2h5v2h-6v-1h-2z" />
            <path fill={face} d="M26 24h3v3h-3z" />
          </g>
          {h.style === 1 && (
            <path
              d="M9 10H4v2H2v6H1v5h6v-4h2v-4h3z"
              stroke="#291d21"
              strokeWidth="2"
              fill={locks}
            />
          )}
          <path d="M10 5h14v2h3v7h2v3h-3v3h-3v1H12v-2H9v-3H7V8h3z" />
          <path fill={locks} d="M11 6h12v2h2v7h-5v4h-7v-2h-3v-3H9V8h2z" />
          <path fill={face} d="M18 10h7v5h2v1h-3v3h-8v-2h-3v-3h3v1h2z" />
          <g className="eyes">
            <path fill="#fff" d="M21 12h3v4h-3z" />
            <path d="M22 12h2v4h-2z" />
          </g>
          <path d="M20 17h3v1h-3z" />
          <path fill="#cb6a46" d="M17 16h3v1h-3z" />
          <path fill={locks} d="M15 8h10v3h-5v2h-2v2h-2v-4h-1z" />
          {h.style === 2 && (
            <path
              fill={locks}
              stroke="#291e23"
              strokeWidth="1.5"
              d="M8 10h7v8h-2v4H6v-6h2z"
            />
          )}
          {h.hat === "bare" ? (
            <path
              fill={locks}
              stroke="#281e24"
              strokeWidth="1.5"
              d="M8 11V7h3V4h4V2h6v2h4v2h2v4h-6v2h-4v-2z"
            />
          ) : h.hat === "crown" ? (
            <>
              <path
                fill={cap}
                stroke="#432028"
                strokeWidth="1.4"
                d="M8 10V2l6 4 4-5 4 5 5-4v8z"
              />
              <path fill="#ef5435" d="M16 6h3v3h-3z" />
            </>
          ) : (
            <>
              <path d="M10 3h4V1h7v2h4v2h2v3h2v4H7V8h1V5h2z" />
              <path fill={trim} d="M10 6h2V4h3V2h5v2h4v2h2v3h1v2H9V8h1z" />
              <path fill={cap} d="M13 5h10v1h2v2H12V6h1zM9 9h18v2H9z" />
              <path fill="#ffbb74" d="M15 4h6v1h-6zM21 9h4v1h-4z" />
              {h.hat === "sun" && (
                <path fill={cap} stroke="#281e24" d="M4 9h28v3H4z" />
              )}
            </>
          )}
          {pose !== "stand" && (
            <g className="rest-hands">
              <path d="M15 22h6v3h8v5H17v-2h-2Z" />
              <path fill={coat} d="M16 23h4v3h5v2h-7v-2h-2Z" />
              {pose === "tea" ? (
                <>
                  <path d="M22 21h9v1h3v5h-3v2h-8z" />
                  <path fill="#fff3cd" d="M23 22h7v6h-6zM31 23h2v3h-2z" />
                  <path fill="#9e5534" d="M24 22h5v1h-5z" />
                  <g fill="#fffbe4" className="steam">
                    <path d="M27 20v-3h1v-3h1v4h-1v2z" />
                    <path d="M30 19v-3h1v-3h1v4h-1v2z" />
                  </g>
                </>
              ) : (
                <>
                  <path d="M20 22l6 1 4-2 5 1-2 9-5-1-4 2-6-2z" />
                  <path
                    fill="#ffde93"
                    d="M21 23l5 1 4-2 4 1-2 7-4-1-4 2-5-2z"
                  />
                  <path stroke="#b65c39" fill="none" d="M21 28l3-2 3 2 4-4" />
                </>
              )}
              <path fill={face} d="M22 26h3v3h-3z" />
            </g>
          )}
        </g>
      </g>
    </svg>
  );
});
export function Pet({ pet }: { pet: Explorer["pet"] }) {
  if (pet === "none") return null;
  const fox = pet === "fox";
  return (
    <svg
      className={"pet " + pet}
      viewBox="0 0 24 20"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      {pet === "bird" ? (
        <>
          <path
            fill="#292134"
            d="M10 3h8v2h2v3h3v2h-4v4h-4v2H6v-2H1V8h4v2h3V5h2Z"
          />
          <path fill="#6ec2ec" d="M11 4h6v2h2v4h-4v3H9V6h2Z" />
          <path fill="#ffb745" d="M12 10h6v3h-2v2h-5zM20 8h3v2h-3z" />
          <path fill="#282133" d="M15 6h2v2h-2z" />
          <path fill="#3967ad" d="M3 9h5v2h5v3H6v-2H3z" />
        </>
      ) : (
        <>
          <path
            fill={fox ? "#f3872b" : "#bfd1dc"}
            stroke="#33212a"
            strokeWidth="1.5"
            d="M9 11V8h3V2l4 4h2l3-4v8h2v3h-3v2h-2v4h-3v-3h-5v3H7v-4H3v-3H1V5h4v4z"
          />
          <path fill="#fff3cf" d="M2 6h2v4H2zM14 11h7v2h-3v2h-3z" />
          <path
            fill="#292134"
            d="M17 8h2v2h-2zM21 10h3v2h-3zM7 17h3v2H7zM15 17h3v2h-3z"
          />
        </>
      )}
    </svg>
  );
}
export function Coin() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="coin">
      <path
        fill="#7d410d"
        d="M5 0h6v2h3v3h2v6h-2v3h-3v2H5v-2H2v-3H0V5h2V2h3z"
      />
      <path
        fill="#ffad20"
        d="M5 1h6v2h2v2h1v6h-2v2h-2v1H5v-2H3v-2H2V5h1V3h2z"
      />
      <path fill="#ffe576" d="M5 2h5v1H6v2H4v4H3V5h1V3h1zM7 5h2v6H7z" />
    </svg>
  );
}

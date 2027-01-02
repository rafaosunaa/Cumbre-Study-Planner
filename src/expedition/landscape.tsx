import { useEffect, useRef, useState } from "react";
import { Avatar, Pet } from "./sprite.tsx";
import { locationAt, tracks, span } from "./routes.ts";
import type { Explorer } from "../domain/model.ts";

export const panorama = (i: number) =>
  import.meta.env.BASE_URL + "ascent-" + i + ".webp";
export const thumbnail = (i: number) =>
  import.meta.env.BASE_URL + "ridge-" + i + ".webp";
export function useAscent(xp: number) {
  const [frame, set] = useState(xp);
  const startRef = useRef(xp);
  useEffect(() => {
    const start = startRef.current;
    if (
      start >= xp ||
      xp - start > span ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      startRef.current = xp;
      set(xp);
      return;
    }
    const at = performance.now();
    let id = 0;
    function step(now: number) {
      const f = Math.min(
        1,
        Math.max(0, now - at) / Math.min(2600, 800 + (xp - start) * 13),
      );
      startRef.current = Math.floor(start + (xp - start) * f);
      set(startRef.current);
      if (f < 1) id = requestAnimationFrame(step);
    }
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [xp]);
  return frame > xp || xp - frame > span ? xp : frame;
}

export function Landscape({
  h,
  xp,
  walking = false,
  rest = false,
  sceneryOnly = false,
  view,
  unlock = false,
  marker,
}: {
  h: Explorer;
  xp: number;
  walking?: boolean;
  rest?: boolean;
  sceneryOnly?: boolean;
  view?: number;
  unlock?: boolean;
  marker?: number;
}) {
  const way = locationAt(xp);
  const route = view ?? way.route,
    locked = route > way.route;
  const { x, y, climbing, uphill, index, segment } = way;
  const { points: path, markers } = tracks[route]!;
  const walked =
    route < way.route
      ? path
      : route > way.route
        ? []
        : [...path.slice(0, segment + 1), [x * 10, y * 3.2]];
  const mode = climbing
    ? "climb"
    : route === 7
      ? "snow"
      : route === 5 || route === 2
        ? "balance"
        : uphill
          ? "uphill"
          : "stroll";
  return (
    <span
      key={route}
      className={
        "terrain mountain-" +
        route +
        (locked ? " mist" : "") +
        (unlock ? " revealed" : "")
      }
      aria-hidden="true"
    >
      <span
        className="backdrop"
        style={{ backgroundImage: "url(" + panorama(route) + ")" }}
      />
      {unlock && (
        <span
          className="old-pass"
          style={{ backgroundImage: "url(" + panorama(route - 1) + ")" }}
        />
      )}
      <span className="atmosphere" />
      <span className="stars" />
      <span className="orb" />
      <span className="season-air" />
      <span className="slope">
        <svg
          className="trail-line"
          viewBox="0 0 1000 320"
          preserveAspectRatio="none"
        >
          <polyline
            points={path.join(" ")}
            stroke="#3d271eab"
            strokeWidth="2.5"
            strokeDasharray="3 8"
            strokeLinecap="round"
          />
          {walked.length > 0 && (
            <polyline
              points={walked.join(" ")}
              stroke="#fff58d"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {markers.map(([a, b], i) => (
            <circle
              key={i}
              cx={a}
              cy={b}
              r={marker === i ? 10 : 4}
              fill={
                marker === i
                  ? "#fff"
                  : route < way.route ||
                      (route === way.route && (i <= index || way.done))
                    ? "#ffdb54"
                    : "#69442e"
              }
              stroke="#fff3bc"
              strokeWidth="2"
            />
          ))}
        </svg>
        {!sceneryOnly && (
          <span
            className={
              "walker " +
              mode +
              (walking ? " walking" : "") +
              (rest ? " resting" : "")
            }
            style={{
              left: x + "%",
              top: y + "%",
              maxHeight: Math.max(13, y - 3) + "%",
            }}
          >
            <span className="footprint" />
            <span className="pointer">{rest ? "Zzz" : " "}</span>
            <Pet pet={h.pet} />
            <Avatar h={h} />
          </span>
        )}
      </span>
    </span>
  );
}

import { memo, useEffect, useRef, useState } from "react";
import { Avatar, Pet } from "./sprite.tsx";
import { locationAt, tracks, span } from "./routes.ts";
import type { Explorer } from "../domain/model.ts";

export const panorama = (i: number) =>
  import.meta.env.BASE_URL + "ascent-" + i + ".webp";
export const thumbnail = (i: number) =>
  import.meta.env.BASE_URL + "ridge-" + i + ".webp";
export function useAscent(xp: number, immediate = false) {
  const [frame, set] = useState(xp);
  const startRef = useRef(xp);
  useEffect(() => {
    const start = startRef.current;
    if (
      immediate ||
      xp - start < 0.1 ||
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
        Math.max(0, now - at) / Math.min(3000, 820 + (xp - start) * 14),
      );
      // Ease into each climb without rounding the walker back to whole metres.
      const progress = f * f * (3 - 2 * f);
      startRef.current = f === 1 ? xp : start + (xp - start) * progress;
      set(startRef.current);
      if (f < 1) id = requestAnimationFrame(step);
    }
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [xp, immediate]);
  return immediate || frame > xp || xp - frame > span ? xp : frame;
}

// Keep the last decoded panorama underneath until its replacement is ready.
// A fast swipe can supersede an image that is still in flight.
function usePanorama(route: number) {
  const [scene, setScene] = useState({ current: route, previous: route });
  useEffect(() => {
    if (route === scene.current) {
      if (scene.previous === scene.current) return;
      const end = window.setTimeout(
        () => setScene({ current: route, previous: route }),
        1800,
      );
      return () => window.clearTimeout(end);
    }
    let cancelled = false;
    const image = new Image();
    image.src = panorama(route);
    const swap = () => {
      if (!cancelled) setScene({ current: route, previous: scene.current });
    };
    image.decode().then(swap, swap);
    return () => {
      cancelled = true;
    };
  }, [route, scene.current, scene.previous]);
  return scene;
}

const Air = memo(function Air({ route }: { route: number }) {
  return (
    <>
      <span className="season-air" />
      {[0, 2, 3, 5, 8, 9].includes(route) && (
        <span className="flock">
          {[0, 1, 2].map((n) => (
            <svg key={n} viewBox="0 0 16 8" shapeRendering="crispEdges">
              <path d="M0 1h4v1h2v1h4V2h2V1h4v2h-4v1h-2v2H6V4H4V3H0z" />
            </svg>
          ))}
        </span>
      )}
      <span className="motes">
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
    </>
  );
});

const Beacon = memo(function Beacon({
  point,
  kind,
  selected,
}: {
  point: [number, number];
  kind: "reached" | "upcoming-stop" | "ahead";
  selected: boolean;
}) {
  return (
    <span
      className={"beacon " + kind + (selected ? " selected" : "")}
      style={{ left: point[0] / 10 + "%", top: point[1] / 3.2 + "%" }}
    >
      <svg viewBox="0 0 19 24" fill="#382524" shapeRendering="crispEdges">
        <path d="M1 0h3v21h2v3H0v-3h1z" />
        <path d="M2 1h1v20H2z" fill="#ffe1a0" />
        <g className="pennant">
          <path d="M3 1h11v1h5v2h-2v2h-2v2h2v2h2v2h-6v-1H3z" />
          <path fill="currentColor" d="M4 2h9v1h4v1h-2v2h-2v2h2v2h-2V9H4z" />
          <path fill="#fff4c2" d="M4 2h8v1H4z" />
          {kind === "reached" && (
            <path fill="white" d="M5 5h2v1h1V5h1V4h2v2h-1v1H9v1H7V7H6V6H5z" />
          )}
        </g>
      </svg>
    </span>
  );
});

export function Landscape({
  h,
  xp,
  walking = false,
  rest = false,
  paused = false,
  sceneryOnly = false,
  view,
  unlock = false,
  marker,
}: {
  h: Explorer;
  xp: number;
  walking?: boolean;
  rest?: boolean;
  paused?: boolean;
  sceneryOnly?: boolean;
  view?: number;
  unlock?: boolean;
  marker?: number;
}) {
  const way = locationAt(xp);
  const route = view ?? way.route,
    locked = route > way.route;
  const scene = usePanorama(route);
  const waiting = scene.current !== route;
  const from = waiting ? scene.current : scene.previous;
  const changing = from !== route;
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
      data-way={from < route ? "forward" : "back"}
      className={
        "terrain mountain-" +
        route +
        (locked ? " mist" : "") +
        (waiting ? " waiting" : changing ? " arriving" : "") +
        (unlock ? " revealed" : "")
      }
      aria-hidden="true"
    >
      <span
        className="backdrop"
        style={{
          backgroundImage:
            "url(" + panorama(route) + "),url(" + thumbnail(route) + ")",
        }}
      />
      {changing && (
        <span
          className="old-pass"
          style={{ backgroundImage: "url(" + panorama(from) + ")" }}
        />
      )}
      <span className="atmosphere" />
      <span className="stars" />
      <span className="orb" />
      <Air route={route} />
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
        {markers.map((point, i) => {
          if (i === 0 || (route === 9 && i === 6)) return null;
          const reached =
            route < way.route ||
            (route === way.route && (i <= index || way.done));
          const next = route === way.route && i === index + 1 && !way.done;
          return (
            <Beacon
              key={i}
              point={point}
              selected={marker === i}
              kind={reached ? "reached" : next ? "upcoming-stop" : "ahead"}
            />
          );
        })}
        {!sceneryOnly && (
          <span
            className={
              "walker " +
              mode +
              (walking && !way.done ? " walking" : "") +
              (rest || paused ? " resting" : "") +
              (paused ? " paused" : "")
            }
            style={{
              left: x + "%",
              top: y + "%",
              maxHeight: Math.max(13, y - 3) + "%",
            }}
          >
            <span className="footprint" />
            <span className="pointer" />
            {walking && <span className="foot-dust" />}
            <Pet pet={h.pet} />
            <Avatar h={h} pose={rest ? "tea" : paused ? "map" : "stand"} />
          </span>
        )}
      </span>
    </span>
  );
}

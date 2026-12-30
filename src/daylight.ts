import { useEffect, useState, type CSSProperties } from "react";

// Approximate solar time for Madrid (40.42 N, 3.70 W). UTC avoids DST jumps.
export function skyAt(now: Date) {
  const rad = Math.PI / 180;
  const day = (now.getTime() - Date.UTC(now.getUTCFullYear(), 0, 0)) / 86400000;
  const b = ((360 * (day - 81)) / 365) * rad;
  const correction =
    9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const noon = 12 + (3.7 * 4 - correction) / 60;
  const declination = 23.44 * rad * Math.sin(b);
  const halfDay =
    Math.acos(-Math.tan(40.42 * rad) * Math.tan(declination)) / rad / 15;
  const hour = now.getUTCHours() + now.getUTCMinutes() / 60;
  const offset = hour - noon;
  const night = Math.abs(offset) > halfDay;
  const fraction = night
    ? ((offset + 24 - halfDay) % 24) / (24 - 2 * halfDay)
    : (offset + halfDay) / (2 * halfDay);
  const phase = night
    ? "noche"
    : fraction < 0.12
      ? "amanecer"
      : fraction > 0.88
        ? "atardecer"
        : "día";
  return {
    "data-sky": phase,
    style: {
      "--orb-x": 32 + fraction * 36 + "%",
      "--orb-y": 15 - 8 * Math.sin(fraction * Math.PI) + "%",
    } as CSSProperties,
  };
}

export function useSky() {
  const [sky, set] = useState(() => skyAt(new Date()));
  useEffect(() => {
    const update = () => set(skyAt(new Date()));
    const timer = setInterval(update, 60000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return sky;
}

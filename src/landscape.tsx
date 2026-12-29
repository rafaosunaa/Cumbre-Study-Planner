import { useEffect, useRef, useState } from "react";
import { Avatar, Pet } from "./sprite.tsx";
import { locationAt } from "./expedition.ts";
import type { Explorer } from "./model.ts";

export function Landscape({
  h,
  xp,
  walking = false,
  rest = false,
  preview = false,
  sceneryOnly = false,
}: {
  h: Explorer;
  xp: number;
  walking?: boolean;
  rest?: boolean;
  preview?: boolean;
  sceneryOnly?: boolean;
}) {
  const [frame, set] = useState(xp);
  const ref = useRef(xp);
  useEffect(() => {
    const start = ref.current;
    if (
      preview ||
      start === xp ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      ref.current = xp;
      set(xp);
      return;
    }
    const at = performance.now();
    let id = 0;
    function animate(now: number) {
      const f = Math.min(
        1,
        Math.max(0, now - at) / Math.min(2400, 650 + Math.abs(xp - start) * 12),
      );
      ref.current = start + (xp - start) * f;
      set(ref.current);
      if (f < 1) id = requestAnimationFrame(animate);
    }
    id = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(id);
  }, [preview, xp]);
  const { x, y, route } = locationAt(preview ? xp : frame);
  return (
    <span className={"terrain mountain-" + (route % 3)} aria-hidden="true">
      <span className="backdrop" />
      <span className="atmosphere" />
      <span className="stars" />
      <span className="orb" />
      {route % 3 !== 0 && <span className="season-air" />}
      <span className="lamps" />
      <span className="embers" />
      {!sceneryOnly && (
        <span
          className={
            "walker " +
            (walking || (!preview && frame !== xp) ? "walking " : "") +
            (rest ? "resting" : "")
          }
          style={{
            maxHeight: rest ? undefined : Math.max(15, y - 17) + "%",
            left: (rest ? 18 : x) + "%",
            top: (rest ? 89 : y) + "%",
          }}
        >
          <span className="footprint" />
          <span className="pointer">{rest ? "Zzz" : " "}</span>
          <Pet pet={h.pet} />
          <Avatar h={h} />
        </span>
      )}
    </span>
  );
}

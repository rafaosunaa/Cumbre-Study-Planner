import { memo } from "react";
function grove(
  x: number,
  y: number,
  n: number,
  gap: number,
  h: number,
  slope: number,
  fill: string,
) {
  return (
    <g fill={fill}>
      {Array.from({ length: n }, (_, i) => {
        const scale =
          (h * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(i * 17 + x)))) / 100;
        return (
          <use
            href="#spruce"
            key={i}
            transform={
              "translate(" +
              (x + gap * i) +
              " " +
              (y + slope * i) +
              ") scale(" +
              scale +
              ")"
            }
          />
        );
      })}
    </g>
  );
}
export const Landscape = memo(function Landscape({
  level,
  dark,
}: {
  level: number;
  dark: boolean;
}) {
  return (
    <svg
      className="scenery"
      viewBox="0 0 760 260"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dawn" x2="0" y2="1">
          <stop stopColor={dark ? "#172f3d" : "#a5cfcd"} />
          <stop offset=".63" stopColor={dark ? "#9b777b" : "#ffe6ad"} />
        </linearGradient>
        <linearGradient id="lake" x2="0" y2="1">
          <stop stopColor={dark ? "#7695a0" : "#a2d4c6"} />
          <stop offset="1" stopColor={dark ? "#183c4c" : "#468986"} />
        </linearGradient>
        <linearGradient id="fade">
          <stop stopColor="var(--paper)" />
          <stop offset=".36" stopColor="var(--paper)" stopOpacity="0" />
        </linearGradient>
        <path
          id="spruce"
          d="M-2 0L-2-9 -23-7 -16-16 -20-16 -10-32 -19-28 -12-39 -15-39 -7-55 -13-51 -6-68 -9-65 0-100 7-70 5-71 12-55 7-57 15-41 10-42 20-26 10-29 21-14 16-15 24-6 2-10 2 0Z"
        />
        <filter id="print">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".67"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <path fill="url(#dawn)" d="M0 0H760V260H0Z" />
      {dark &&
        Array.from({ length: 32 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 131) % 751}
            cy={5 + ((i * 29) % 77)}
            r={i % 4 === 0 ? 1.4 : 0.75}
            fill="#fbefc3"
          />
        ))}
      <circle cx="430" cy="72" r="44" fill={dark ? "#fff0c1" : "#ff9756"} />
      <g fill={dark ? "#e9c2a8" : "#fff7dd"} opacity=".77">
        <path d="M280 52q24-9 37-6 18-21 45-2 17-2 38 8Z M379 86q27-6 38-4 23-10 42 0l44 5Z M563 32q26-8 43-6 21-15 47 0l38 6Z M218 96h137l-55-6-21-9-24 10Z" />
      </g>
      <path
        fill={dark ? "#67697c" : "#c89e84"}
        d="M14 109L153 74 223 122 285 77 310 96 320 91 376 119 404 104 444 117 488 84 651 128 711 65 760 94V178H0Z"
      />
      <path
        fill={dark ? "#4a5971" : "#698b8b"}
        d="M0 148L208 107 258 115 320 63 351 85 364 82 433 137 472 112 497 79 517 76 561 25 588 57 608 64 639 103 679 79 760 126V175H0Z"
      />
      <path
        fill={dark ? "#344459" : "#456a70"}
        d="M561 25L588 57 608 64 639 103 686 128 620 138 574 87 583 111 554 77 524 104 548 53Z M320 63L351 85 364 82 433 137 366 116 341 97 353 119 322 91 305 105Z"
      />
      <path
        fill={dark ? "#b1bdc8" : "#fff6dc"}
        d="M488 92L497 79 517 76 561 25 588 57 608 64 621 81 594 67 587 71 564 42 569 62 560 55 556 69 550 56 535 81 539 62 513 90 508 86 484 104Z M283 95L320 63 351 85 364 82 380 96 360 89 352 93 326 76 332 91 320 82 298 103 307 84Z"
      />
      <path
        fill={dark ? "#908294" : "#e7bd92"}
        d="M512 106L548 69 532 101 512 125 518 110 476 134Z M562 66L581 116 562 91 549 103Z M323 94L345 132 323 110 313 114Z"
      />
      <path
        fill={dark ? "#2c4753" : "#447872"}
        d="M0 125L200 109Q250 92 356 139L434 158 550 128 693 80 760 93V198H0Z"
      />
      {grove(536, 147, 55, 4, 36, -1.08, dark ? "#2c4753" : "#447872")}
      <path fill="url(#lake)" d="M0 158H760V260H0Z" />
      <path
        d="M364 167h95m-64 4h54m-97 15h74m47-9h56m-178 29h150m-76-9h26m-130-17h50m83 8h12m-48 24h21"
        stroke={dark ? "#c4cdca" : "#f8e9ba"}
        opacity=".83"
        strokeWidth="2"
      />
      <path
        fill="#244f49"
        d="M0 130L207 127 306 145 412 172 217 169 105 200H0Z"
      />
      {grove(180, 145, 48, 4, 30, 0.5, "#244f49")}
      <path
        fill={dark ? "#183831" : "#26554b"}
        d="M760 89L652 125 593 149 488 169 588 172 529 185 760 196Z"
      />
      {grove(523, 166, 35, 7, 67, -1.3, dark ? "#183831" : "#26554b")}
      <path
        fill={dark ? "#324b3f" : "#769050"}
        d="M0 198Q116 150 213 180T392 224L505 197 615 181 760 183V260H0Z"
      />
      <path
        fill={dark ? "#685d45" : "#c7a250"}
        d="M195 260Q319 245 413 219L570 188 623 192 760 180V260Z"
      />
      <path
        fill={dark ? "#b28a64" : "#ffda88"}
        d="M289 260Q373 234 523 220T550 195L566 193Q671 211 541 223T393 260Z"
      />
      {grove(120, 243, 21, 10, 106, -1, "#234e40")}
      <path fill="#173f37" d="M0 213L208 198 336 231 388 260H0Z" />
      {grove(186, 221, 9, 13, 146, 2, "#173f37")}
      <g transform="translate(568 143)">
        <path d="M-15 57L17 4 72 12 100 59Z" fill="#ca4826" />
        <path d="M17 4L72 12 100 59 51 51Z" fill="#ff803d" />
        <path d="M17 4L51 51 -15 57Z" fill="#ffb346" />
        <path d="M17 12L37 53 3 55Z" fill="#59382a" />
        <path d="M17 12L17 54 3 55Z" fill="#322e28" />
        <path
          d="M-32 58L17 3 75 58M73 11L111 55"
          stroke="#573a24"
          strokeWidth="1.5"
          fill="none"
        />
        {level > 1 && (
          <g>
            <path stroke="#302d28" strokeWidth="3" d="M16 5V-32" />
            <path fill="#df4e22" d="M17-32L49-24 17-16Z" />
          </g>
        )}
      </g>
      <g fill="#123931">
        <path d="M455 260Q548 233 629 220L760 182V260Z" />
        {grove(680, 221, 8, 14, 206, -3, "#123931")}
        <use href="#spruce" transform="translate(723 229) scale(2.45)" />
        <use href="#spruce" transform="translate(665 228) scale(1.13)" />
      </g>
      <g transform="translate(533 206)">
        <ellipse rx="15" ry="3" fill="#55382b" />
        <path d="M-8 0Q-12-9 -3-12L0-21Q10-12 8 0Z" fill="#e24f2e" />
        <path d="M-4 0L1-12 5 0Z" fill="#ffe175" />
      </g>
      <g fill="none" stroke="#203c35" strokeWidth="2">
        <path d="M335 29q9 0 13 7 3-9 12-11m-2 17q6-1 10 5 1-6 9-9m-71 3q7 1 11 5 2-6 8-7" />
      </g>
      {level > 2 && <path d="M559 24V5h2v19" fill="#173f37" />}
      {level > 2 && <path d="M561 5l18 5-18 5Z" fill="#bb3f22" />}
      {level >= 4 && (
        <g transform="translate(475 182)">
          <path fill="#fff1d2" d="M-12-2L0-21V-2Z" />
          <path fill="#f97336" d="M2-16L11-2H2Z" />
          <path fill="#382a20" d="M-15 0H14L9 4H-10Z" />
        </g>
      )}
      {level >= 5 && (
        <g transform="translate(243 63)">
          <path fill="#e5733c" d="M-7 12Q-33-17 0-23Q33-17 7 12Z" />
          <path fill="#ffe2a1" d="M0-23Q-13-15-3 12H3Q13-15 0-23" />
          <path stroke="#5d4834" fill="none" d="M-6 12L-3 17H3L6 12" />
          <path fill="#5d4834" d="M-4 17H4L3 22H-3Z" />
        </g>
      )}
      {level >= 6 && (
        <g fill="none" stroke="#fff1b6" strokeWidth="2" opacity=".8">
          {Array.from({ length: 14 }, (_, i) => (
            <path
              key={i}
              d="M430 21V10"
              transform={"rotate(" + (i * 360) / 14 + " 430 72)"}
            />
          ))}
        </g>
      )}
      <path filter="url(#print)" opacity=".15" d="M0 0H760V260H0Z" />
      <path fill="url(#fade)" d="M0 0H760V260H0Z" />
    </svg>
  );
});

import React, { useMemo } from 'react';
import { GROUND } from './motion.js';

export const TEAM = {
  red: { main: '#E5484D', dark: '#9E2229', label: 'RED' },
  blue: { main: '#3B6FE0', dark: '#1F3F96', label: 'BLUE' },
};
export const FONT = "'Bangers','Permanent Marker',Impact,'Arial Black',sans-serif";

export const hash = (s) => {
  let h = 0;
  for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h);
};

// Three scribbled hair styles, drawn in head space.
const HAIR = [
  'M-18 -8 L-25 -25 L-11 -16 L-8 -33 L0 -19 L8 -35 L12 -17 L27 -27 L20 -8',
  'M-4 -20 C-14 -40 4 -44 2 -30 C10 -46 20 -36 9 -22 C22 -30 26 -18 15 -12 M-14 -16 C-24 -26 -20 -34 -10 -26',
  'M-20 -10 C-31 -22 -16 -31 -14 -22 M-6 -20 C-9 -39 4 -37 2 -22 M10 -20 C16 -37 29 -28 18 -14 M-12 -18 C-23 -35 -31 -23 -22 -12',
];

const X = 'M-3.6 -3.6L3.6 3.6M3.6 -3.6L-3.6 3.6';
const tube = (cls, w = 11, inner = 5.5) => (
  <>
    <path className={cls} fill="none" stroke="#111" strokeWidth={w} strokeLinecap="round" />
    <path className={cls} fill="none" stroke="#fff" strokeWidth={inner} strokeLinecap="round" />
  </>
);

// One doodle fighter. Every moving part carries a class; the animation loop
// moves them directly so nothing re-renders at 60 fps.
export function Fighter({ team, index, name, seed }) {
  const c = TEAM[team];
  const label = String(name || '').toUpperCase().slice(0, 8);
  const initial = (String(name || '?').trim()[0] || '?').toUpperCase();
  const lw = Math.max(34, label.length * 8.4 + 14);
  const band = seed % 3;

  return (
    <g data-rig="" data-team={team} data-index={index} data-seed={seed}>
      <ellipse className="shadow" rx="34" ry="6" fill="#111" opacity=".15" />

      <g className="flip" transform={team === 'red' ? 'scale(1 1)' : 'scale(-1 1)'}>
        <g className="fall">
          {tube('legB')}
          <ellipse className="footB" rx="12" ry="6" fill="#FFD21F" stroke="#111" strokeWidth="3" />
          {tube('armB', 10, 4.5)}

          <path className="torso" fill="none" stroke="#111" strokeWidth="38" strokeLinecap="round" />
          <path className="torso" fill="none" stroke={c.main} strokeWidth="31" strokeLinecap="round" />

          <text
            className="letter"
            textAnchor="middle"
            dy="7"
            fontSize="21"
            fill="#fff"
            stroke="#111"
            strokeWidth="3.5"
            paintOrder="stroke"
            fontFamily={FONT}
          >
            {initial}
          </text>

          <circle className="shorts" r="13" fill={c.dark} stroke="#111" strokeWidth="3" />

          {tube('legF')}
          <ellipse className="footF" rx="12" ry="6" fill="#FFD21F" stroke="#111" strokeWidth="3" />

          <g className="head">
            <path
              d="M0 -22C13 -23 23 -13 22 0C21 13 12 22 -1 22C-14 23 -23 12 -22 -1C-22 -14 -12 -21 0 -22Z"
              fill="#fff"
              stroke="#111"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />

            <path
              d={HAIR[seed % 3]}
              fill="none"
              stroke="#111"
              strokeWidth="3.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {band > 0 && (
              <path
                d="M-21 -7Q0 -17 21 -7"
                fill="none"
                stroke="#111"
                strokeWidth="9"
                strokeLinecap="round"
              />
            )}

            {band > 0 && (
              <path
                d="M-21 -7Q0 -17 21 -7"
                fill="none"
                stroke={band === 1 ? '#FFD21F' : '#F5A6B8'}
                strokeWidth="4.6"
                strokeLinecap="round"
              />
            )}

            <circle cx="-4" cy="8" r="4.5" fill="#F5A6B8" />
            <path d="M-4 -12L7 -8M9 -9L20 -13" stroke="#111" strokeWidth="3" strokeLinecap="round" />

            <path d={X} transform="translate(3 -3)" stroke="#111" strokeWidth="2.8" strokeLinecap="round" />
            <path d={X} transform="translate(15 -4)" stroke="#111" strokeWidth="2.8" strokeLinecap="round" />

            <g className="m-grin">
              <path
                className="tongue"
                d="M8 13Q9 27 16 22Q17 15 14 12Z"
                fill="#F5A6B8"
                stroke="#111"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path d="M1 10Q10 18 20 8" fill="none" stroke="#111" strokeWidth="3" strokeLinecap="round" />
            </g>

            <g className="m-clench" display="none">
              <path d="M1 9L19 7L20 15L2 16Z" fill="#fff" stroke="#111" strokeWidth="2.6" strokeLinejoin="round" />
              <path d="M6 8V15.5M11 7.5V15M15.5 7V14.6" stroke="#111" strokeWidth="1.8" />
            </g>

            <g className="m-yell" display="none">
              <path
                d="M0 8Q10 4 20 8Q19 21 10 21Q1 20 0 8Z"
                fill="#111"
                stroke="#111"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path d="M4 18Q10 12 16 18Q10 22 4 18Z" fill="#F5A6B8" />
            </g>

            <g className="m-ooh" display="none">
              <ellipse cx="10" cy="14" rx="5" ry="6" fill="#111" />
            </g>
          </g>

          {tube('armF', 10, 4.5)}

          <g className="stars" display="none">
            {[0, 1, 2].map((k) => (
              <path
                key={k}
                className="star"
                d="M0-6L1.8-1.9H6L2.6.8L3.8 5L0 2.6L-3.8 5L-2.6.8L-6-1.9H-1.8Z"
                fill="#FFD21F"
                stroke="#111"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            ))}
          </g>
        </g>
      </g>

      <g className="label" transform="translate(0 28)">
        <rect
          x={-lw / 2}
          y="-12"
          width={lw}
          height="22"
          rx="6"
          fill="#fff"
          stroke="#111"
          strokeWidth="2.5"
        />
        <text
          textAnchor="middle"
          dy="4.5"
          fontSize="12.5"
          fontWeight="800"
          fill="#111"
          fontFamily="Arial,sans-serif"
        >
          {label}
        </text>
      </g>
    </g>
  );
}

export function Hands({ fighters }) {
  return (
    <g>
      {fighters.map(({ team, index }) =>
        ['F', 'B'].map((h) => (
          <circle
            key={team + index + h}
            data-hand={`${team}-${index}-${h}`}
            r="7.5"
            fill="#fff"
            stroke="#111"
            strokeWidth="3"
          />
        )),
      )}
    </g>
  );
}

// Dust, sweat and confetti all share one pool of circles; speed lines have their own.
export function Pool() {
  return (
    <g pointerEvents="none">
      {Array.from({ length: 70 }, (_, k) => (
        <circle
          key={k}
          className="pp"
          r="0"
          opacity="0"
          stroke="#111"
          strokeWidth="1.8"
        />
      ))}

      {Array.from({ length: 12 }, (_, k) => (
        <line
          key={k}
          className="sl"
          stroke="#111"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0"
        />
      ))}
    </g>
  );
}

const cloud = 'M0 30q-2-20 22-14q10-20 34-6q24-4 24 16q-1 14-24 12H18q-18 2-18-8z';

export const Background = React.memo(function Background({ W, cx, range }) {
  const ground = useMemo(() => {
    let d = `M-10 ${GROUND}`;

    for (let x = -10, k = 0; x < W + 50; x += 50, k++) {
      d += ` Q${x + 25} ${GROUND + (k % 2 ? -3 : 3)} ${x + 50} ${GROUND + ((k * 7) % 3) - 1}`;
    }

    return d;
  }, [W]);

  const ticks = useMemo(
    () => Array.from({ length: Math.floor(W / 38) }, (_, k) => 14 + k * 38),
    [W],
  );

  const post = (x, team, dir) => (
    <g key={team}>
      <line
        x1={x}
        y1={GROUND}
        x2={x}
        y2="118"
        stroke="#111"
        strokeWidth="5"
        strokeLinecap="round"
      />

      <path
        d={`M${x} 118L${x} 154L${x + dir * 54} 136Z`}
        fill={TEAM[team].main}
        stroke="#111"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />

      <text
        x={x + dir * 22}
        y="141"
        textAnchor="middle"
        fontSize="15"
        fill="#fff"
        stroke="#111"
        strokeWidth="3"
        paintOrder="stroke"
        fontFamily={FONT}
      >
        WIN
      </text>
    </g>
  );

  return (
    <g>
      <g fill="#F3F3F3" stroke="#111" strokeWidth="2.5" strokeLinejoin="round">
        <path d={cloud} transform={`translate(${W * 0.1} 34)`} />
        <path d={cloud} transform={`translate(${W * 0.74} 56) scale(.8)`} />
      </g>

      <path
        d={ground}
        fill="none"
        stroke="#111"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {ticks.map((x) => (
        <path
          key={x}
          d={`M${x} ${GROUND + 12}l-9 11`}
          stroke="#111"
          strokeWidth="2"
          strokeLinecap="round"
          opacity=".55"
        />
      ))}

      <line
        x1={cx}
        y1={GROUND + 4}
        x2={cx}
        y2="104"
        stroke="#111"
        strokeWidth="4"
        strokeDasharray="12 9"
        strokeLinecap="round"
        opacity=".85"
      />

      <text
        x={cx}
        y="366"
        textAnchor="middle"
        fontSize="20"
        fill="#111"
        fontFamily={FONT}
        letterSpacing="2"
      >
        CENTRE LINE
      </text>

      {post(cx - range, 'red', -1)}
      {post(cx + range, 'blue', 1)}
    </g>
  );
});
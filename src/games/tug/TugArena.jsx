
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Background, Fighter, Hands, Pool, TEAM, FONT, hash } from './art.jsx';
import {
  GROUND, ROPE_Y, GRIP_F, GRIP_B,
  clamp, lerp, easeOut, easeOutBack, ropeHeight, solvePose
} from './motion.js';

const HEAVE_LEN = 1.7;
const POPS = {
  win: ['HEAVE!', 'YANK!', 'HNNNG!', 'PULL!!'],
  lose: ['WHOA!', 'NOOO!', 'AAAH!', 'OOF!']
};

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const rand = (a, b) => a + Math.random() * (b - a);
const CONF = ['#FFD21F', '#F5A6B8', '#E5484D', '#3B6FE0', '#111', '#fff'];
const f = (n) => n.toFixed(1);

const CSS = `
.deg-arena{
  position:relative;
  width:100%;
  background:#fff;
  border:3px solid #111;
  border-radius:18px;
  overflow:hidden;
  box-shadow:4px 5px 0 #111
}
.deg-arena svg{
  display:block;
  width:100%;
  height:auto
}
.deg-pop{
  font-family:${FONT};
  letter-spacing:2px;
  stroke:#111;
  stroke-width:9px;
  paint-order:stroke;
  stroke-linejoin:round;
  transform-box:fill-box;
  transform-origin:center;
  animation:degPop 1.3s cubic-bezier(.2,1.5,.4,1) both
}
@keyframes degPop{
  0%{transform:scale(.2) rotate(-14deg);opacity:0}
  14%{transform:scale(1.3) rotate(-6deg);opacity:1}
  28%{transform:scale(1) rotate(-6deg)}
  78%{opacity:1}
  100%{transform:scale(1.1) rotate(-4deg) translateY(-16px);opacity:0}
}
.deg-danger{
  font-family:${FONT};
  letter-spacing:3px;
  fill:#F5A6B8;
  stroke:#111;
  stroke-width:7px;
  paint-order:stroke;
  stroke-linejoin:round;
  transform-box:fill-box;
  transform-origin:center;
  animation:degDanger .35s ease-in-out infinite alternate
}
@keyframes degDanger{
  from{transform:scale(1) rotate(-3deg)}
  to{transform:scale(1.18) rotate(3deg)}
}
.deg-arena-labels{
  display:flex;
  justify-content:space-between;
  gap:8px;
  padding:8px 14px 10px;
  border-top:3px solid #111;
  font-weight:900;
  font-size:12px;
  letter-spacing:.5px
}
`;

function puff(S, x, y, o = {}) {
  if (S.parts.length > 68) S.parts.shift();

  S.parts.push({
    x, y,
    vx: 0,
    vy: 0,
    g: 0,
    r0: 6,
    r1: 20,
    life: 0.7,
    age: 0,
    fill: '#F3F3F3',
    ...o
  });
}

export default function TugArena({
  rope = 50,
  redScore = 0,
  blueScore = 0,
  phase = 'question',
  winner = null,
  redPlayers = [],
  bluePlayers = [],
  reducedMotion,
  onHeave,
}) {
  const wrap = useRef(null);
  const svgRef = useRef(null);

  const [compact, setCompact] = useState(false);
  const [pops, setPops] = useState([]);

  const L = compact
    ? { W: 900, cx: 450, range: 110, spacing: 70, max: 3, font: 64 }
    : { W: 1200, cx: 600, range: 150, spacing: 86, max: 4, font: 54 };

  const prep = (list, team) =>
    (list.length ? list : [{ id: team + '-ph', name: 'DEG' }])
      .slice(0, L.max)
      .map((p, i) => ({
        id: p.id || `${team}-${i}`,
        name: p.name || 'Player',
        seed: hash(p.id || p.name) + i
      }));

  const reds = prep(redPlayers, 'red');
  const blues = prep(bluePlayers, 'blue');

  const reduced =
    reducedMotion ??
    (typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const layoutKey =
    L.W + '|' +
    reds.map((p) => p.id + p.name).join() + '|' +
    blues.map((p) => p.id + p.name).join();

  const propsRef = useRef({});
  propsRef.current = {
    rope, phase, winner, reds, blues, L, reduced, onHeave
  };

  const rigsRef = useRef([]);
  const poolRef = useRef({ pp: [], sl: [] });

  const sim = useRef({
    t: 0,
    shift: (rope - 50) / 50 * L.range,
    vel: 0,
    lastRope: rope,
    ev: null,
    shake: 0,
    parts: [],
    lines: [],
    winTeam: null,
    winT0: 0,
    flagX: L.cx,
    stands: { red: [], blue: [] },
    popTimer: 0,
  });

  useEffect(() => {
    if (document.getElementById('deg-fonts')) return;

    const l = document.createElement('link');
    l.id = 'deg-fonts';
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Bangers&display=swap';

    document.head.appendChild(l);
  }, []);

  useLayoutEffect(() => {
    const el = wrap.current;

    if (!el) return;

    const ro = new ResizeObserver(() => {
      setCompact(el.clientWidth < 560);
    });

    ro.observe(el);
    setCompact(el.clientWidth < 560);

    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    rigsRef.current = [...svg.querySelectorAll('[data-rig]')].map((el) => {
      const team = el.dataset.team;
      const index = +el.dataset.index;

      const q = (c) => [...el.querySelectorAll('.' + c)];

      const hand = (h) =>
        svg.querySelector(`[data-hand="${team}-${index}-${h}"]`);

      return {
        el,
        team,
        index,
        mouth: '',

        shadow: el.querySelector('.shadow'),
        fall: el.querySelector('.fall'),
        head: el.querySelector('.head'),

        legB: q('legB'),
        legF: q('legF'),
        armB: q('armB'),
        armF: q('armF'),
        torso: q('torso'),

        footB: el.querySelector('.footB'),
        footF: el.querySelector('.footF'),
        shorts: el.querySelector('.shorts'),
        letter: el.querySelector('.letter'),
        stars: el.querySelector('.stars'),
        starEls: q('star'),
        tongue: el.querySelector('.tongue'),
        label: el.querySelector('.label'),

        mouths: {
          grin: el.querySelector('.m-grin'),
          clench: el.querySelector('.m-clench'),
          yell: el.querySelector('.m-yell'),
          ooh: el.querySelector('.m-ooh')
        },

        handF: hand('F'),
        handB: hand('B'),
      };
    });

    poolRef.current = {
      pp: [...svg.querySelectorAll('.pp')],
      sl: [...svg.querySelectorAll('.sl')]
    };

    const S = sim.current;

    S.shift = (propsRef.current.rope - 50) / 50 * L.range;
    S.vel = 0;

    frame(0.0001);
  }, [layoutKey]);

  useEffect(() => {
    const S = sim.current;
    const P = propsRef.current;

    const delta = rope - S.lastRope;
    S.lastRope = rope;

    if (!delta) return;

    const team = delta < 0 ? 'red' : 'blue';
    const other = team === 'red' ? 'blue' : 'red';

    const power = clamp(Math.abs(delta) / 8, 0.6, 3);

    S.ev = {
      team,
      power,
      t0: S.t,
      dust: 0
    };

    S.shake = P.reduced ? 0 : 0.5 + 0.25 * power;

    const wdir = team === 'red' ? 1 : -1;

    if (!P.reduced) {
      for (let k = 0; k < 8; k++) {
        S.lines.push({
          x: S.flagX + wdir * rand(-10, 40),
          y: rand(ROPE_Y - 70, ROPE_Y + 55),
          len: rand(60, 130),
          dx: -wdir,
          age: 0,
          life: 0.55
        });
      }
    }

    const sx = (tm) =>
      S.stands[tm][Math.min(1, S.stands[tm].length - 1)] ?? L.cx;

    setPops([
      {
        key: 'w' + S.t,
        x: sx(team),
        y: GROUND - 175,
        text: pick(POPS.win),
        team,
        delay: 0
      },
      {
        key: 'l' + S.t,
        x: sx(other),
        y: GROUND - 150,
        text: pick(POPS.lose),
        team: other,
        delay: 0.25
      },
    ]);

    clearTimeout(S.popTimer);
    S.popTimer = setTimeout(() => setPops([]), 1800);

    P.onHeave?.(team, power);
  }, [rope]);

  function frame(dt) {
    const P = propsRef.current;
    const S = sim.current;
    const { L } = P;

    const rigs = rigsRef.current;
    const svg = svgRef.current;

    if (!rigs.length || !svg) return;

    S.t += dt;
    const t = S.t;

    // Existing tug-of-war movement logic.
    const target = (P.rope - 50) / 50 * L.range;

    S.vel += ((target - S.shift) * 70 - S.vel * 9) * dt;
    S.shift += S.vel * dt;

    const win =
      P.winner === 'red' || P.winner === 'blue'
        ? P.winner
        : P.rope <= 0
          ? 'red'
          : P.rope >= 100
            ? 'blue'
            : null;

    if (win !== S.winTeam) {
      S.winTeam = win;
      S.winT0 = t;
      S.conf = 0;
    }

    const tw = win ? t - S.winT0 : 0;

    const E =
      P.phase === 'question'
        ? 1
        : P.phase === 'reveal'
          ? 0.45
          : 0.25;

    let ev = S.ev;
    let p = 2;

    if (ev) {
      p = (t - ev.t0) / HEAVE_LEN;

      if (p >= 1) {
        S.ev = ev = null;
      }
    }

    const pe = ev
      ? Math.sin(Math.PI * clamp(p / 0.85, 0, 1))
      : 0;

    const T = win
      ? 0
      : clamp(0.3 + 0.4 * E + 0.3 * pe, 0, 1);

    const slack = win ? 10 : lerp(34, 3, T);
    const low = win ? easeOut(clamp(tw / 0.5, 0, 1)) : 0;

    // This remains the moving arena anchor for the characters.
    const flagX = L.cx + S.shift;

    const rigMap = {};

    rigs.forEach((r) => {
      rigMap[r.team + r.index] = r;
    });

    const list = [];

    S.stands = { red: [], blue: [] };

    let xL = Infinity;
    let xR = -Infinity;

    // Calculate actual player grip positions.
    for (const team of ['red', 'blue']) {
      const fd = team === 'red' ? 1 : -1;

      (team === 'red' ? P.reds : P.blues).forEach((_, i) => {
        const x =
          flagX - fd * (96 + i * L.spacing) -
          S.vel * 0.012 * i;

        S.stands[team].push(x);

        list.push({
          team,
          i,
          fd,
          x
        });

        for (const g of [GRIP_F, GRIP_B]) {
          const gripX = x + fd * g;

          xL = Math.min(xL, gripX);
          xR = Math.max(xR, gripX);
        }
      });
    }

    // Calculate rope height using the same physics as before.
    const ropeAt = (x) =>
      ropeHeight(x, {
        xL,
        xR,
        slack,
        t,
        T,
        low
      });

    // FIX 1:
    // Extend the same continuous rope beyond the outermost grips.
    const ropeStart = xL - 80;
    const ropeEnd = xR + 80;

    // FIX 2:
    // The yellow marker follows the actual rope midpoint.
    const ropeMidX = (ropeStart + ropeEnd) / 2;

    S.flagX = ropeMidX;

    if (ev && !P.reduced) {
      const burst = (n, big) =>
        list.forEach(({ team, fd, x }) => {
          const mine = team === ev.team;

          for (
            let k = 0;
            k < (mine ? n : Math.ceil(n / 2));
            k++
          ) {
            puff(
              S,
              x - fd * rand(-4, 22),
              GROUND - 4,
              {
                vx:
                  -fd *
                  rand(
                    mine ? 30 : -10,
                    mine ? 120 : 60
                  ) *
                  (mine ? 1 : -1),

                vy: rand(-70, -20),
                r0: rand(5, 9),
                r1: rand(big ? 22 : 15, big ? 34 : 24),
                life: rand(0.55, 0.95)
              }
            );
          }
        });

      if (ev.dust === 0 && p > 0.22) {
        ev.dust = 1;
        burst(3, true);
      }

      if (ev.dust === 1 && p > 0.5) {
        ev.dust = 2;
        burst(2, false);
      }
    }

    if (win && !P.reduced && S.conf < 60 && tw > 0.1) {
      const n = Math.min(
        60 - S.conf,
        Math.ceil(dt * 120)
      );

      for (let k = 0; k < n; k++) {
        S.parts.push({
          x: rand(L.cx - 300, L.cx + 300),
          y: rand(-20, 40),
          vx: rand(-40, 40),
          vy: rand(60, 170),
          g: 40,
          r0: rand(3, 6),
          r1: rand(3, 6),
          life: rand(1.6, 2.6),
          age: 0,
          fill: CONF[(Math.random() * CONF.length) | 0],
          conf: true
        });
      }

      S.conf += n;
    }

    // Animate every fighter.
    for (const { team, i, fd, x: sx } of list) {
      const r = rigMap[team + i];

      if (!r) continue;

      const isW = win === team;
      const isL = win && win !== team;

      let lean =
        0.08 +
        0.2 * E +
        0.05 * E *
        Math.sin(
          t * 7 + i * 1.1 +
          (team === 'blue' ? 1.7 : 0)
        );

      if (ev) {
        if (team === ev.team) {
          const w =
            p < 0.2
              ? -Math.sin(Math.PI * p / 0.2) * 0.22
              : Math.sin(
                  Math.PI * clamp((p - 0.2) / 0.65, 0, 1)
                ) *
                (0.34 + 0.12 * Math.min(ev.power, 2));

          lean += w;
        } else {
          lean -=
            0.5 * pe *
            (0.7 + 0.3 * Math.min(ev.power, 2));
        }
      }

      const mode = isW ? 'win' : isL ? 'fall' : 'pull';

      if (isW) lean = 0.05;
      if (isL) lean = -0.1;

      const rf = ropeAt(sx + fd * GRIP_F) - GROUND;
      const rb = ropeAt(sx + fd * GRIP_B) - GROUND;

      const q = solvePose({
        lean,
        ropeFy: rf,
        ropeBy: rb,
        mode,
        t: t + i * 0.3,
        i,
        E
      });

      let J = 0;
      let fallA = 0;
      let fy = 0;
      let slide = 0;

      if (isW) {
        J =
          -Math.abs(Math.sin(t * 6.5 + i * 0.8)) *
          26 *
          clamp(tw / 0.3, 0, 1);
      }

      if (isL) {
        const u = clamp((tw - 0.05 - i * 0.08) / 0.6, 0, 1);

        fallA = 88 * easeOutBack(u);
        fy = -14 * u;
        slide = 16 * clamp(tw / 0.5, 0, 1);
      }

      r.el.setAttribute(
        'transform',
        `translate(${f(sx + slide * fd)} ${f(GROUND + J + fy)})`
      );

      r.shadow.setAttribute(
        'transform',
        `translate(0 ${f(-J - fy)}) scale(${f(1 + J / 140)} 1)`
      );

      r.fall.setAttribute(
        'transform',
        `rotate(${f(fallA)})`
      );

      r.label.setAttribute(
        'transform',
        `translate(0 ${f(28 - J - fy + (isL ? 8 : 0))})`
      );

      const set = (els, d) =>
        els.forEach((e) => e.setAttribute('d', d));

      const pt = (o) => `${f(o.x)} ${f(o.y)}`;

      set(
        r.legB,
        `M${pt(q.hip)}Q${pt(q.kb)} ${pt(q.bf)}`
      );

      set(
        r.legF,
        `M${pt(q.hip)}Q${pt(q.kf)} ${pt(q.ff)}`
      );

      set(
        r.torso,
        `M${pt(q.hip)}L${pt(q.sh)}`
      );

      set(
        r.armB,
        `M${pt(q.sB)}Q${pt(q.elB)} ${pt(q.handB)}`
      );

      set(
        r.armF,
        `M${pt(q.sF)}Q${pt(q.elF)} ${pt(q.handF)}`
      );

      r.footB.setAttribute('cx', f(q.bf.x - 2));
      r.footB.setAttribute('cy', f(q.bf.y - 3));

      r.footF.setAttribute('cx', f(q.ff.x + 3));
      r.footF.setAttribute('cy', f(q.ff.y - 3));

      r.shorts.setAttribute('cx', f(q.hip.x));
      r.shorts.setAttribute('cy', f(q.hip.y + 2));

      const mx = (q.hip.x + q.sh.x) / 2;
      const my = (q.hip.y + q.sh.y) / 2;

      r.letter.setAttribute(
        'transform',
        `translate(${f(mx)} ${f(my)}) rotate(${f(-q.lean * 57.3)}) scale(${fd} 1)`
      );

      const shake = isL ? Math.sin(t * 28) * 8 : 0;

      r.head.setAttribute(
        'transform',
        `translate(${pt(q.head)}) rotate(${f(q.head.rot + shake)})`
      );

      r.tongue.setAttribute(
        'transform',
        `rotate(${f(Math.sin(t * 6 + i) * 12)} 10 12)`
      );

      let m = 'grin';

      if (isL) {
        m = 'ooh';
      } else if (isW) {
        m = Math.sin(t * 8 + i) > 0 ? 'yell' : 'grin';
      } else if (ev && p < 0.9) {
        m = team === ev.team
          ? (p > 0.15 ? 'yell' : 'clench')
          : 'ooh';
      } else if (P.phase === 'question') {
        m = 'clench';
      }

      if (r.mouth !== m) {
        for (const k in r.mouths) {
          r.mouths[k].setAttribute(
            'display',
            k === m ? 'inline' : 'none'
          );
        }

        r.mouth = m;
      }

      r.stars.setAttribute(
        'display',
        isL && fallA > 60 ? 'inline' : 'none'
      );

      if (isL) {
        r.stars.setAttribute(
          'transform',
          `translate(${f(q.head.x)} ${f(q.head.y - 32)})`
        );

        r.starEls.forEach((s, k) => {
          const a = t * 5 + k * 2.09;

          s.setAttribute(
            'transform',
            `translate(${f(Math.cos(a) * 26)} ${f(Math.sin(a) * 7)})`
          );
        });
      }

      // Position the visible hand markers at the same grip coordinates.
      const hs = [
        [r.handF, q.handF],
        [r.handB, q.handB]
      ];

      for (const [el, h] of hs) {
        el.setAttribute(
          'display',
          isL ? 'none' : 'inline'
        );

        el.setAttribute(
          'cx',
          f(sx + fd * h.x)
        );

        el.setAttribute(
          'cy',
          f(GROUND + J + h.y)
        );
      }

      if (!win && E >= 1 && !P.reduced && Math.random() < dt * 2.2) {
        puff(
          S,
          sx + fd * (q.head.x - 4),
          GROUND + q.head.y - 12,
          {
            vx: -fd * rand(20, 55),
            vy: rand(-110, -50),
            g: 420,
            r0: 3.5,
            r1: 3,
            life: 0.7,
            fill: '#9BD8FF'
          }
        );
      }
    }

    // FIX 3:
    // Draw one continuous rope from the left extension
    // to the right extension.
    const pts = [];

    for (let k = 0; k <= 64; k++) {
      const x = lerp(
        ropeStart,
        ropeEnd,
        k / 64
      );

      pts.push(
        `${k ? 'L' : 'M'}${f(x)} ${f(ropeAt(x))}`
      );
    }

    const d = pts.join('');

    svg.querySelectorAll('.rope').forEach((e) => {
      e.setAttribute('d', d);
    });

    // Preserve the existing rope twist animation.
    svg.querySelector('.twist').setAttribute(
      'stroke-dashoffset',
      f(
        -(t * 40 * (0.2 + T) *
        (S.vel < 0 ? 1 : -1)) + S.shift
      )
    );

    // FIX 4:
    // Yellow marker is attached to the actual midpoint of the rope.
    const markerY = ropeAt(ropeMidX);

    svg.querySelector('.flag').setAttribute(
      'transform',
      `translate(${f(ropeMidX)} ${f(markerY)})`
    );

    // Keep existing cloth animation.
    svg.querySelector('.cloth').setAttribute(
      'transform',
      `rotate(${f(Math.sin(t * 5) * 6 * T - S.vel * 0.08)} 0 4)`
    );

    // Existing danger warning.
    const dt2 =
      !win && P.rope <= 18
        ? 'blue'
        : !win && P.rope >= 82
          ? 'red'
          : null;

    const dg = svg.querySelector('.danger');

    if (dt2) {
      dg.setAttribute('display', 'inline');

      dg.setAttribute(
        'transform',
        `translate(${f(S.stands[dt2][0] ?? L.cx)} ${GROUND - 200})`
      );
    } else {
      dg.setAttribute('display', 'none');
    }

    // Existing particles.
    for (const q of S.parts) {
      q.age += dt;
      q.vy += q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
    }

    S.parts = S.parts.filter((q) => q.age < q.life);

    const { pp, sl } = poolRef.current;

    pp.forEach((c, k) => {
      const q = S.parts[k];

      if (!q) {
        if (c.getAttribute('opacity') !== '0') {
          c.setAttribute('opacity', '0');
        }

        return;
      }

      const u = q.age / q.life;

      c.setAttribute('cx', f(q.x));
      c.setAttribute('cy', f(q.y));
      c.setAttribute('r', f(lerp(q.r0, q.r1, u)));
      c.setAttribute('fill', q.fill);

      c.setAttribute(
        'opacity',
        f(q.conf ? 1 - Math.max(0, u - 0.7) * 3.3 : 1 - u)
      );
    });

    // Existing speed lines.
    for (const l of S.lines) {
      l.age += dt;
      l.x += l.dx * 260 * dt;
    }

    S.lines = S.lines.filter((l) => l.age < l.life);

    sl.forEach((e, k) => {
      const l = S.lines[k];

      if (!l) {
        if (e.getAttribute('opacity') !== '0') {
          e.setAttribute('opacity', '0');
        }

        return;
      }

      const sgn = -l.dx;

      e.setAttribute('x1', f(l.x));
      e.setAttribute('x2', f(l.x + sgn * l.len));
      e.setAttribute('y1', f(l.y));
      e.setAttribute('y2', f(l.y));

      e.setAttribute(
        'opacity',
        f(0.65 * (1 - l.age / l.life))
      );
    });

    // Existing camera shake.
    S.shake = Math.max(0, S.shake - dt * 1.6);

    const a = P.reduced ? 0 : S.shake * 6;

    svg.querySelector('.world').setAttribute(
      'transform',
      `translate(${f((Math.random() - 0.5) * a)} ${f((Math.random() - 0.5) * a * 0.6)})`
    );
  }

  // Existing animation loop.
  useEffect(() => {
    let raf;
    let last = performance.now();

    const loop = (now) => {
      raf = requestAnimationFrame(loop);

      frame(
        Math.min(0.05, (now - last) / 1000)
      );

      last = now;
    };

    raf = requestAnimationFrame(loop);

    return () => cancelAnimationFrame(raf);
  }, []);

  const fighters = [
    ...reds.map((p, i) => ({
      ...p,
      team: 'red',
      index: i
    })),

    ...blues.map((p, i) => ({
      ...p,
      team: 'blue',
      index: i
    }))
  ];

  return (
    <div className="deg-arena" ref={wrap}>
      <style>{CSS}</style>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${L.W} 380`}
        role="img"
        aria-label="Tug of war arena"
      >
        <g className="world">

          <Background
            W={L.W}
            cx={L.cx}
            range={L.range}
          />

          {fighters.map((p) => (
            <Fighter
              key={p.team + p.id}
              team={p.team}
              index={p.index}
              name={p.name}
              seed={p.seed}
            />
          ))}

          {/* Thick dark outer rope */}
          <path
            className="rope"
            fill="none"
            stroke="#17110D"
            strokeWidth="18"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Brown rope body */}
          <path
            className="rope"
            fill="none"
            stroke="#8B4513"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Light brown twisted rope detail */}
          <path
            className="rope twist"
            fill="none"
            stroke="#D2A06A"
            strokeWidth="4"
            strokeDasharray="5 9"
            strokeLinecap="round"
          />

          {/* Yellow centre marker */}
          <g className="flag">
            <g className="cloth">
              <path
                d="M-10 4L10 4L10 36L0 28L-10 36Z"
                fill="#FFD21F"
                stroke="#111"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />

              <path
                d="M-4 12L4 22M4 12L-4 22"
                stroke="#111"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </g>

            <circle
              r="6"
              fill="#fff"
              stroke="#111"
              strokeWidth="3"
            />
          </g>

          {/* Hands render above the rope so the grip looks natural. */}
          <Hands fighters={fighters} />

          <Pool />

          <g className="danger" display="none">
            <text
              className="deg-danger"
              textAnchor="middle"
              fontSize="38"
            >
              DANGER!
            </text>
          </g>

          {pops.map((o) => (
            <text
              key={o.key}
              className="deg-pop"
              x={o.x}
              y={o.y}
              textAnchor="middle"
              fontSize={L.font}
              fill={o.team === pops[0].team ? '#FFD21F' : '#F5A6B8'}
              style={{
                animationDelay: o.delay + 's'
              }}
            >
              {o.text}
            </text>
          ))}

        </g>
      </svg>

      <div className="deg-arena-labels">
        <span style={{ color: TEAM.red.main }}>
          RED · {redPlayers.length} PLAYERS · {redScore} PTS
        </span>

        <span style={{ color: TEAM.blue.main }}>
          BLUE · {bluePlayers.length} PLAYERS · {blueScore} PTS
        </span>
      </div>
    </div>
  );
}

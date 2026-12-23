import React from 'react';

/**
 * Line drawings that stand on the timeline at each stop. Units are centimetres
 * at the character's scale (he is 180 tall), with x = 0 at his feet and y
 * going up as it gets more negative, so everything is in proportion to him.
 * Strokes keep one weight at every size (see .scene in globals.css).
 */
const VIEW = { left: -170, top: -212, width: 340, height: 216 };

function Tuft({ x, s = 1 }: { x: number; s?: number }) {
  return <path d={`M${x} 0q${-3 * s} ${-7 * s} ${-7 * s} ${-9 * s}M${x} 0v${-12 * s}M${x} 0q${3 * s} ${-6 * s} ${6 * s} ${-8 * s}`} />;
}

/** An orange tree, the kind Jalalabad is known for. */
function OrangeTree({ x, s = 1, fruit }: { x: number; s?: number; fruit: [number, number][] }) {
  return (
    <g transform={`translate(${x} 0) scale(${s})`}>
      <path d="M-4 0C-2-20-5-38-2-62M5 0C4-22 6-40 3-62M-1-46L-18-68M2-50L20-72" />
      <path
        className="wash"
        d="M-46-92c-8-16 4-32 18-32 2-16 20-24 33-15 12-9 31-3 33 13 15 2 22 20 12 33 6 15-7 29-22 25-8 11-25 12-32 2-10 9-27 5-31-7-13 1-20-10-11-19Z"
      />
      <path d="M-26-104q7-7 14-2M6-120q8-5 14 1M10-90q8-6 15 0M-14-82q7-5 13 0" />
      {fruit.map(([fx, fy]) => (
        <circle key={`${fx},${fy}`} className="spot" cx={fx} cy={fy} r="4.6" />
      ))}
    </g>
  );
}

function Stack({ x, sheets, hot = [] }: { x: number; sheets: number; hot?: number[] }) {
  return (
    <g>
      {Array.from({ length: sheets }, (_, i) => {
        const shift = ((i * 37) % 11) - 5;
        const wide = 38 + ((i * 23) % 5);
        return (
          <rect
            key={i}
            className={hot.includes(i) ? 'spot' : 'wash'}
            x={x - wide / 2 + shift * 0.55}
            y={-(i + 1) * 7}
            width={wide}
            height="7"
            rx="1"
          />
        );
      })}
    </g>
  );
}

const SCENES: Record<string, React.ReactNode> = {
  // A signpost: the walk goes that way
  intro: (
    <>
      <path d="M-86 0V-146M-81 0V-146M-86-146h5" />
      <path className="spot" d="M-104-138h42l11 10-11 10h-42Z" />
      <path className="wash" d="M-62-108h-40l-10 9 10 9h40Z" />
      <path d="M-96 0h26" />
      <Tuft x={-64} />
      <Tuft x={-140} s={1.3} />
      <Tuft x={74} s={0.9} />
      <Tuft x={92} s={1.3} />
      <Tuft x={148} />
    </>
  ),
  // Orange trees, a garden wall, and the exam desk
  roots: (
    <>
      <path className="wash" d="M-170-34H-52V0H-170Z" />
      <path d="M-170-23H-52M-170-12H-52M-150-34v11M-122-34v11M-94-34v11M-66-34v11M-136-23v11M-108-23v11M-80-23v11M-150-12V0M-122-12V0M-94-12V0M-66-12V0" />
      <OrangeTree x={-82} s={1.12} fruit={[[-26, -112], [-8, -96], [14, -118], [28, -100], [2, -130], [-34, -94]]} />
      <OrangeTree x={-150} s={0.86} fruit={[[-18, -104], [10, -122], [22, -98], [-4, -88]]} />
      <path className="wash" d="M58-72h52v4H58Z" />
      <path d="M62-68L58 0M106-68L110 0M60-34h48" />
      <path className="spot" d="M70-74.5h19v2.5H70Z" />
      <path d="M93-74l10-5" />
      <Tuft x={132} />
    </>
  ),
  // The barrier is up; the suitcase is packed
  border: (
    <>
      <path className="wash" d="M-112-88h18V0h-18Z" />
      <g className="boom">
        <path className="wash" d="M-106-84L-44-196l8 4.5L-94-78Z" />
        <path
          className="spot"
          d="M-99.4-96L-90-113l8 4.6-9.3 17ZM-80.5-130L-71-147l8 4.5-9.5 17ZM-61.5-164.3L-52-181.5l8 4.5-9.5 17Z"
        />
      </g>
      <circle className="wash" cx="-103" cy="-82" r="5" />
      <path className="wash" d="M-168-150h42V0h-42Z" />
      <path d="M-174-150h54M-160-136h26v44h-26ZM-147-136v44" />
      <rect className="wash" x="56" y="-58" width="38" height="52" rx="4" />
      <path d="M66-58v-22h18v22M56-44h38M56-20h38M64-6v4M86-6v4M75-44v24" />
      <circle className="spot" cx="66" cy="-32" r="4.5" />
      <circle className="wash" cx="63" cy="-2.5" r="2.5" />
      <circle className="wash" cx="87" cy="-2.5" r="2.5" />
      <Tuft x={122} />
      <Tuft x={150} s={1.4} />
    </>
  ),
  // Hundreds of thousands of claims; the denied ones stand out
  paper: (
    <>
      <Stack x={-74} sheets={17} hot={[4, 9, 14]} />
      <Stack x={-124} sheets={11} hot={[2, 7]} />
      <Stack x={78} sheets={6} hot={[3]} />
      <Stack x={132} sheets={9} hot={[1, 6]} />
      <path className="wash" d="M-60-124l22 6-8 28-22-6Z" />
      <path d="M-57-116l15 4M-59-109l15 4M-61-102l9 2.5" />
    </>
  ),
  // The CT gantry stands behind him like a halo
  question: (
    <>
      <path className="wash" d="M-70 0l10-34H60L70 0Z" />
      <circle className="wash" cx="0" cy="-118" r="90" />
      <circle cx="0" cy="-118" r="82" strokeDasharray="1.5 6" />
      <circle className="bore" cx="0" cy="-118" r="58" />
      <path className="arc" d="M-49-155a61 61 0 0 1 61-23" />
      <path className="arc" d="M52-86a61 61 0 0 1-34 26" />
      <path className="wash" d="M74-76h94v9H74Z" />
      <path d="M96-67V0M150-67V0M88 0h70M96-40h54" />
      <path className="spot" d="M-8-22h16v5H-8Z" />
    </>
  ),
  // A whiteboard with a small class diagram, and desks with laptops
  teaching: (
    <>
      <rect className="wash" x="-160" y="-184" width="112" height="78" rx="2" />
      <path d="M-164-104h120M-146-104L-158 0M-62-104L-50 0M-151-52h95" />
      <rect className="spot" x="-116" y="-172" width="26" height="15" rx="1.5" />
      <rect x="-146" y="-134" width="24" height="14" rx="1.5" />
      <rect x="-84" y="-134" width="24" height="14" rx="1.5" />
      <path d="M-103-157v10M-134-134v-13h62v13" />
      {[70, 128].map((x) => (
        <g key={x}>
          <path className="wash" d={`M${x - 24}-60h48v3h-48Z`} />
          <path d={`M${x - 20}-57V0M${x + 20}-57V0`} />
          <path className="wash" d={`M${x - 10}-62l3-16h20l-3 16Z`} />
        </g>
      ))}
      <circle className="spot" cx="72" cy="-70" r="2" />
    </>
  ),
  // The workbench, and the robot from Robo Tech 01
  building: (
    <>
      <path className="wash" d="M-168-76H-50v5h-118Z" />
      <path d="M-160-71V0M-58-71V0M-160-24H-58" />
      <rect className="wash" x="-142" y="-134" width="66" height="44" rx="2.5" />
      <path d="M-109-90v14M-122-76h26" />
      <path d="M-134-124h22M-128-116h30M-128-108h18M-134-100h26" />
      <path className="arc" d="M-128-116h14" />
      <path d="M-64-76l-3-34 20-16M-52-132l12 8" />
      <path className="spot" d="M-54-134l17 11-10 10-14-12Z" />
      <path className="wash" d="M-156-76v-10h9v10" />
      <rect className="wash" x="58" y="-38" width="34" height="24" rx="3" />
      <rect className="wash" x="63" y="-59" width="24" height="17" rx="4" />
      <path d="M75-42v4M75-59v-8M58-30l-8 10M92-30l8 10" />
      <circle className="spot" cx="75" cy="-69" r="2.5" />
      <circle cx="70" cy="-51" r="2" />
      <circle cx="80" cy="-51" r="2" />
      <circle className="wash" cx="65" cy="-7" r="7" />
      <circle className="wash" cx="85" cy="-7" r="7" />
      <path className="wash" d="M122-34h34V0h-34ZM126-60h26v26h-26Z" />
    </>
  ),
  // Morning
  next: (
    <>
      <clipPath id="horizon">
        <path d="M-170-212H170V0H-170Z" />
      </clipPath>
      <g clipPath="url(#horizon)">
        <circle className="sun" cx="0" cy="-116" r="84" />
      </g>
      <Tuft x={-96} s={1.2} />
      <Tuft x={-70} s={0.8} />
      <Tuft x={88} s={1.1} />
      <Tuft x={140} s={1.4} />
    </>
  ),
};

export function Scene({ id }: { id: string }) {
  return (
    <svg
      className="scene"
      viewBox={`${VIEW.left} ${VIEW.top} ${VIEW.width} ${VIEW.height}`}
      aria-hidden="true"
      focusable="false"
    >
      {SCENES[id]}
    </svg>
  );
}

/** Deterministic value noise, so server and client draw the same mountains. */
function noise(x: number, seed: number) {
  const n = Math.sin(x * 127.1 + seed * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

type Point = [number, number];
const toPath = (points: Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

/** One faceted peak: a jagged outline and a shaded side. */
function peak(cx: number, height: number, width: number, seed: number) {
  const top = 100 - height;
  const jag = (i: number) => noise(i, seed) - 0.5;
  const left: Point[] = [
    [cx - width, 100],
    [cx - width * 0.68, 100 - height * (0.27 + jag(1) * 0.12)],
    [cx - width * 0.46, 100 - height * (0.45 + jag(2) * 0.1)],
    [cx - width * 0.22, 100 - height * (0.76 + jag(3) * 0.1)],
    [cx, top],
  ];
  const right: Point[] = [
    [cx + width * 0.2, 100 - height * (0.8 + jag(4) * 0.1)],
    [cx + width * 0.4, 100 - height * (0.52 + jag(5) * 0.12)],
    [cx + width * 0.72, 100 - height * (0.25 + jag(6) * 0.1)],
    [cx + width, 100],
  ];
  const crease: Point[] = [
    [cx + width * 0.06, 100 - height * 0.02],
    [cx + width * (0.16 + jag(7) * 0.1), 100 - height * 0.3],
    [cx - width * (0.02 + jag(8) * 0.08), 100 - height * 0.52],
    [cx + width * (0.09 + jag(9) * 0.06), 100 - height * 0.76],
  ];
  return {
    outline: toPath([...left, ...right]),
    shade: toPath([[cx, top], ...right, ...crease]),
    crease: toPath([[cx, top], ...[...crease].reverse()]),
  };
}

/** High ranges where the walk starts, sinking once he has crossed the border. */
const PEAKS = Array.from({ length: 15 }, (_, i) => {
  const t = i / 14;
  const drop = 1 - 0.66 * smooth((t - 0.2) / 0.2);
  const height = (58 + noise(i, 5) * 40) * drop;
  return { cx: t * 1000 + (noise(i, 9) - 0.5) * 34, height, width: 38 + height * 0.62 + noise(i, 2) * 14, seed: i + 1 };
})
  // The tallest stand furthest back
  .sort((a, b) => b.height - a.height)
  .map((m) => peak(m.cx, m.height, m.width, m.seed));

const HILLS = (() => {
  const points: Point[] = Array.from({ length: 19 }, (_, i) => [
    (i / 18) * 1000,
    100 - (i % 2 ? 26 + noise(i, 4) * 40 : 8 + noise(i, 4) * 20),
  ]);
  let path = `M0 ${points[0][1].toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    const [px, py] = points[i - 1];
    const [x, y] = points[i];
    const mid = ((px + x) / 2).toFixed(1);
    path += `C${mid} ${py.toFixed(1)} ${mid} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return path;
})();

/** The view behind the timeline; StoryStage slides it slower than the track. */
export function Mountains() {
  const view = { viewBox: '0 0 1000 100', preserveAspectRatio: 'none', 'aria-hidden': true, focusable: false } as const;
  return (
    <>
      <svg {...view} className="ridge ridge-far" data-ridge={0.22}>
        <g>
          {PEAKS.map((p) => (
            <g key={p.outline}>
              <polygon className="ridge-face" points={p.outline} />
              <polygon className="ridge-shade" points={p.shade} />
              <polyline points={p.outline} />
              <polyline className="ridge-crease" points={p.crease} />
            </g>
          ))}
        </g>
      </svg>
      <svg {...view} className="ridge ridge-near" data-ridge={0.45}>
        <g>
          <path className="ridge-face" d={`${HILLS}V100H0Z`} />
          <path className="ridge-line" d={HILLS} />
        </g>
      </svg>
    </>
  );
}

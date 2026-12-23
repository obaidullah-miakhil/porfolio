# The story behind the site

The home page is a single walk through Obaidullah's path. The visitor scrolls,
the world slides sideways, and the 3D character walks along a timeline that
runs under his feet. At each stop he turns to face the visitor and acts out
that chapter. Facts come from `src/content/profile.ts` and the CV in
`public/cv/`; the wording lives under `story` in `messages/*.json`.

The arc: **an exam → a border → a dataset → a harder question → passing it on
→ building → what's next.** It reads as one person's path, not a list of
sections.

| # | Stop on the timeline | Chapter | What he does | What is drawn around him | The beat |
|---|---|---|---|---|---|
| 1 | Now · Haripur | **Hi. I'm Obaidullah.** | Waves, says hello | A signpost, tall mountains | Who he is in one line, with shortcuts for people in a hurry. |
| 2 | 2019 · Jalalabad | **It started with an exam.** | Hand on chin, remembering | An orange tree, an exam desk | 92.98% in high school, then the Kankor placed him in Computer Science. He starts teaching English. |
| 3 | 2021 · Haripur | **Then a scholarship took me across a border.** | Hands on hips, straightens his tie | A barrier that lifts, a suitcase | HEC Allama Iqbal Scholarship to PAF-IAST. Five internships. Robo Tech 01 winner in 2023. |
| 4 | 2024 · First dataset | **My first real dataset: 678,881 insurance claims.** | Points at the number | Stacks of claims | Cube Healthcare → final year project → Frontiers in Health Services. PR-AUC 0.777 against a no-skill 0.330. |
| 5 | 2025 · The question | **Can a model spot a brain bleed, and say when it isn't sure?** | Open palm, presenting | A CT scanner | M.S. AI (4.00/4.00) and SPCAI. AUROC 0.983 on 752,802 CT slices, papers under review. |
| 6 | 2025 · The lab | **Along the way, I kept teaching.** | Explains with both hands | A whiteboard, student desks | Lab engineer, 800+ students, 250+ supervised projects, a 144-hour Power BI workshop. |
| 7 | Always · The workbench | **I still build things people use.** | Types on a laptop | A desk, a small robot | Admissions chatbot, emotion detector, federated Gleason grading, two client websites. |
| 8 | 2027 · What's next | **Next: a PhD.** | Opens his arms | The sun coming up | PhD from September 2027, and open to AI/ML roles. Contact. |

The mountains are tall in Afghanistan and sink to low hills after the border.

## Design rules that serve the story

- **One bright colour.** Warm paper background, near-black ink, one signal
  orange used only for what matters: the timeline, the key number of each
  chapter, the primary action, one detail in each drawing.
- **Motion has a job.** The character walks only while the visitor scrolls, so
  movement means "time passes". Headlines rise word by word when their chapter
  arrives, and each chapter's one key number counts up.
- **The scenery answers him.** When he reaches a stop, something small happens:
  a ripe orange drops, the barrier lifts, the scanner turns, the whiteboard fills
  in, code types itself, a robot rolls over and waves, the sun rises. Each runs a
  few times and then rests, so an open page costs nothing. The line behind him
  turns orange: the time he has walked.
- **Everything is to scale.** `--m` in `src/styles/story.css` is one metre at
  his size. The scenery is drawn in centimetres, so a desk is desk height.
- **Glass over warm light.** Cards, header and chapter rail are frosted glass
  over a few large blurred shapes in the same oranges and sand.
- **Fits every screen.** His canvas sits between the header and the ground
  line, so his head and shoes are never cropped. A card that would overflow a
  short screen scales down (to 0.72× at most) instead of spilling.
- **A cue to scroll.** A small glass pill shows at the start and comes back
  after six idle seconds at a stop. He also beckons now and then. While nobody
  is scrolling or moving the mouse he is drawn at half the frame rate.
- **Landscape.** Vertical scroll drives a horizontal journey. The arrow keys
  and the chapter rail jump between stops, and tabbing to a link brings its
  chapter into view.
- **Still complete without the show.** Without JavaScript or with reduced
  motion, the chapters stack vertically with a still of him in each one.
  Devices without a graphics card to draw with keep the walk, with the same
  stills and the scenery as flat line drawings.

## The world around him

On the home page the scenery is a paper pop-up book. Each stop lies folded on
the ground and stands up as he comes near; the line drawings in `Scenery.tsx`
are what shows before that, and wherever 3D can't run.

- `src/three/world/stops/` has one file per stop, built from boxes, rods and cut
  shapes with the `Model` helper in `paper.ts`. Units are metres next to him.
  `props` are the pieces that fold, `move()` is what happens when he arrives,
  `notices` are the moments he turns to look at.
- **Things to touch.** Click or tap the signpost, orange trees, barrier,
  suitcase, papers, scanner, whiteboard, laptops, workbench or robot. Each
  answers in its own way, and he looks at it.
- **Light keeps the time of the story** (`src/three/daylight.ts`): a low morning at
  the start, noon half way, evening at the workbench, sunrise behind him at the
  end. He and the scenery share it.
- **Nothing draws while nothing moves.** The scenery stops once a stop has
  settled. It gives up sharpness, then shadows, when frames get slow, and hands
  over to the line drawings if they crawl.

## How he moves

There are no animation clips in the model. `src/three/avatar/` moves the
skeleton in code:

- `locomotion.ts` plans footsteps from the distance travelled and solves the
  legs with inverse kinematics, so his feet stay planted at any scroll speed.
  Fast scrolling turns the walk into a jog.
- `gestures.ts` holds each gesture as a list of timed beats: a pose, where he
  looks, whether he is talking or smiling. To change what he does in a chapter,
  edit its beats there.
- `face.ts` drives blinks, brows, speech and the eyelids; `rig.ts` combines
  everything each frame; `stage.ts` owns the light, floor and camera.

The stills in `public/images/avatar/` are frames of the same animation, taken
at the times in `src/components/story/stills.ts`. The live character starts
from that exact frame, so the swap doesn't show. **After changing the model, a
gesture, the light or the last stop (the share images show it), render them
again** (see the README).

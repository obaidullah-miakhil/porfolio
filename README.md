# Obaidullah Miakhil: portfolio

The website at [obaidullah.online](https://obaidullah.online), for PhD applications (September 2027) and AI/ML engineering roles. The home page is a story you scroll through, led by a 3D character. Research, Projects and CV are regular pages. Everything is available in English, Pashto, Dari and Urdu.

## Run it

Needs Node.js 22 (see `.nvmrc`).

```bash
npm ci
npm run dev          # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run build` | Production build, then checks that no gradients slipped into the design |
| `npm start` | Serves the build |
| `npm run typecheck` | TypeScript |
| `npm test` | Checks the content, that linked files exist, and that every language has every text |
| `npm run smoke` | Checks every page and linked file on a running site (`TEST_URL` changes the address) |
| `npm run analyze` | Bundle size report |

## Change the content

| What | Where |
|---|---|
| Papers, jobs, education, skills, certificates, repositories, websites | `src/content/profile.ts` |
| Student projects | `src/content/supervisedProjects.ts` |
| Home story and all interface text | `messages/en.json`, `ps.json`, `fa.json`, `ur.json` (keep the same keys in all four) |
| Academic CV and résumé | `public/cv/`, keeping the file names |
| Certificates | `public/certificates/`, linked from `profile.ts` |
| Client website screenshots | `public/projects/`, then set `desktopImage` in `profile.ts`. Without one the site shows a plain card |

Student registration numbers in `supervisedProjects.ts` are removed before anything is sent to the browser. Keep it that way.

## How it is built

- **Next.js 16, React 19, TypeScript**, static pages in `app/[locale]/`. `next-intl` handles languages; Pashto, Dari and Urdu are right to left.
- **Plain CSS** in `src/styles/`: `globals.css` (colours, type, header, footer), `story.css` (home), `pages.css` (other pages). Tailwind is there for a few small utilities.
- **three.js** draws the character and the world around him on the home page, only when the device has a graphics card to do it with. `src/three/StoryAvatar.tsx` and `src/three/avatar/` are him; `src/three/StoryWorld.tsx` and `src/three/world/` are the scenery, built in code from cut card, with one file per stop in `world/stops/`. Everyone else gets posed stills and line drawings. Add `?3d=1` to the address to insist on 3D, or `?poster=1` to see the page without it.
- **The head scan** on the Research page (`src/components/page/HeadScan.tsx`, shapes in `src/lib/headscan.ts`, 3D in `src/three/scan/`) shows how a model can learn from one label per scan. The head and the weights are made up, and it says so on the page.
- **The simulation** on the Research page (`src/components/page/ConfidenceSimulation.tsx`, logic in `src/lib/confidence.ts`) uses made-up scans to show how a model can pass uncertain cases to a radiologist. It says so on the page.
- **The story** is explained in [`docs/STORY.md`](docs/STORY.md): chapters, design rules, how he moves.

### Design rules

- One theme: paper `#F4F1EA`, ink `#141413`, and one orange `#F04400`. Small orange text uses `#B03600`, which is dark enough to read.
- One typeface, Bricolage Grotesque, with Vazirmatn for Arabic script. Both are self-hosted; the Vazirmatn file holds only Arabic letters.
- No gradients. The build fails if one appears.
- Motion respects "reduce motion", and every page works with a keyboard.

### Replace the character

Any Avaturn or Ready Player Me style export with ARKit face shapes should work. Compress it first:

```bash
npx @gltf-transform/cli optimize in.glb public/models/avatar.glb --compress meshopt --simplify false \
  --join false --flatten false --instance false --palette false --texture-compress webp --texture-size 1024
```

The current file is smaller than that command makes it: face shapes that `src/three/avatar/face.ts` doesn't use were removed. If you animate a new face shape there, start again from the original export (in the git history as `src/three/3d_avatar/model.glb`).

Then render the stills, share images and icons again. Do the same after changing a gesture, the light, or the name and role lines in `messages/`:

```bash
npm install --no-save esbuild playwright && npx playwright install chromium
node scripts/render-assets/index.mjs
```

## Deploy

The site is set up for Vercel. Once this repository is connected to the Vercel project (Settings → Git), every push to `main` is built and published. If it isn't connected, publish with `npx vercel --prod`. Settings (see `.env.example`):

- `NEXT_PUBLIC_SITE_URL`: `https://obaidullah.online`
- `GITHUB_TOKEN`: optional, raises the GitHub API limit for repository stars
- `NEXT_PUBLIC_GSC_VERIFICATION`: optional, for Google Search Console

Only the production deployment can be indexed by search engines; previews are marked `noindex`. The `www` address redirects to the main one.

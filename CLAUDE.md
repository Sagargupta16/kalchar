# CLAUDE.md

> Stacks on the workspace root `CLAUDE.md`, which loads by itself. Only what the code does not show.

Portfolio site for Megha Seth, traditional folk artist, live at <https://kalchar.co.in/>. Public pages are built from Neon at build time; `/admin` and `/api` run on the server. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) is the full picture (index in [docs/README.md](docs/README.md)).

## Run and check

```sh
pnpm install
pnpm dev:preview         # http://localhost:3010, fixtures, /admin without sign-in, nothing saves
pnpm dev                 # http://localhost:3000, needs .env.local
pnpm lint
pnpm typecheck
pnpm typecheck:scripts
pnpm typecheck:tests
pnpm test                # unit tests, no secrets
pnpm test:operations     # operational scripts, no secrets
pnpm test:e2e:fixtures   # browser suite as CI runs it, no secrets; slow, CI splits it over five jobs
pnpm health              # read-only check of the production site
```

- Treat `.env.local` as production: its `DATABASE_URL` is the live Neon branch (noted 2026-10-24). Saving in `/admin` under `pnpm dev`, `db:migrate`, `db:seed` or a script writes to the live catalog. `db:images` overwrites seed image keys in the bucket it points at, so treat that as live too. Use `dev:preview` to look at UI.
- `db:push` is for a throwaway database only. A schema change is a committed SQL migration (`pnpm db:generate`), and `db:seed` is a one-time bootstrap that refuses a populated database.

## Deploy

- Vercel project `kalchar`: `main` goes to production, `dev` to preview. Other branches show "Canceled by Ignored Build Step", which is expected. DNS is on Cloudflare, which proxies in front of Vercel.
- Feature branches (`feat/*`, `fix/*`) and Renovate PRs target `dev`. A release is a `dev` to `main` PR titled `release: promote dev to main (a to b)`, merged with a merge commit and never squashed, so `dev` stays an ancestor of `main`. Then tag the merge commit `vX.Y.Z` and push the tag.
- A deploy runs no migrations. Apply a migration to production before the code that needs it reaches `main`.
- Pages are static: rows written by a script show only after a redeploy or an admin save.
- Variables are listed in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). The daily staging cleanup workflow uses the `R2_*` repository secrets.

## Code rules

- Public pages read the catalog only through `lib/data.ts`. Writes live in the `app/admin/` actions.
- Each admin action checks the maintainer session itself (`runAdminAction`, or `requireMaintainer` inside its own try) and returns failures as data, because Next hides thrown messages in production. `submitLead`, the enquiry form, is public by design.
- Actions call `revalidateEntity` from `lib/revalidate.ts`, never `revalidatePath`. Register a new page that reads an entity there.
- Image bytes never travel through a server action: Vercel rejects bodies over about 4.5 MB. The browser PUTs to R2 with a ticket from `upload-actions.ts` (needs bucket CORS, `pnpm r2:cors`) and submits only the staging key.
- Artworks and events share `processImageVariants`; do not copy the sharp/R2 loop. Browsers load images from same-origin `/media/`, metadata and server code use the `R2_*` builders in `lib/image-base.ts`.
- The shop is a filter over artworks (`isForSale`), there is no products table. `hidden` pieces never appear publicly: only `/admin` calls `getAdminArtworks()`.
- Deleting a piece or photo keeps its published images in R2 on purpose, for recovery.
- Keep files under 500 lines.
- Tailwind scans prose too: a class-shaped example in `CHANGELOG.md`, `CLAUDE.md` or a comment can break `next dev` with a 500 while the build stays green. Describe the class in words.

## Rules here

- No ` -- ` in user-facing copy (JSX strings, metadata, dropdown options, `data/*.json`); code comments may keep it.
- Voice is first-person plural ("we'll get back to you"). The artist's own first-person copy in `data/site.json` is not rewritten.
- The footer's bottom strip stays in any rework: copyright, admin link, "Developed by" credit. It has been dropped before and asked back.
- Motion runs whatever the OS reduced-motion setting says; `lib/motion.test.ts` holds that. Visual direction is otherwise open and bold is welcome. Design for phone width first, since most visitors arrive from WhatsApp and Instagram.
- Instagram imports: each artwork once, with its best photo chosen by eye. Only her own work (read the caption), no event whose only image is a reel cover or a text slide, and every import starts as not for sale.
- Every PR adds a `CHANGELOG.md` entry and bumps `package.json`: patch for a typo, link, image or new artwork, minor for a new section, content-model change or stack swap, major reserved.
- One open PR per target branch, bot PRs included.

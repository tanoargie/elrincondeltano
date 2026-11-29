# Reading UX — Sort, Dates, Next/Prev, Reading Time

Date: 2026-11-28
Status: Approved

## Goal

Improve how readers browse and move through the blog, with no new npm dependencies:

1. Newest-first ordering on the index page.
2. Publication date on each post preview card.
3. "Next / previous post" navigation at the bottom of each post.
4. Estimated reading time on each post.

## Current State

- `src/pages/index.tsx` queries `allMdx` with no `sort`, so card order is whatever Gatsby returns.
- `src/components/postPreview.tsx` renders only title / subtitle / tags — no date.
- `src/templates/post.tsx` has a "← Volver" back link but no next/previous navigation, and its metadata row shows `date` and `tags` but no reading time.
- `frontmatter.date` is a free-text string in `ddd, D MMM YYYY` form (e.g. `Mon, 28 Sep 2026`), so it cannot be sorted lexicographically — this spec standardizes it to ISO `YYYY-MM-DD`.

## Decisions

- **`frontmatter.date` becomes a plain ISO `YYYY-MM-DD` string** — the 16 MDX files are edited to ISO dates, and sorting is done directly on `frontmatter.date` (ISO sorts lexicographically). A schema customization pins `date` to `String` so Gatsby doesn't infer it as a `Date` scalar (which would timezone-shift the rendered date and the RSS feed).
- **Reading time** = `ceil(word count / 200)`, minimum 1, computed from the raw MDX body (frontmatter stripped). It is an estimate, not exact.
- **Dates are displayed as-is** (no locale reformatting) — out of scope.

## Design

### 1. `gatsby-node.ts` — schema + build-time field + page context

- `createSchemaCustomization` pins `MdxFrontmatter.date` to `String` so Gatsby doesn't infer it as a `Date` scalar (which would timezone-shift the rendered date and the RSS feed).
- `exports.onCreateNode`, for `Mdx` nodes only, uses `createNodeField` to attach `timeToRead` (`Int`) — word count of `rawBody` (frontmatter block removed) ÷ 200, ceiling, min 1.

In `createPages`, query `allMdx(sort: { fields: [frontmatter___date, frontmatter___title], order: [DESC, ASC] })` and pass each page's nearest neighbours into `context` as `newer` / `older` (`{ slug, title }` or `null`).

### 2. `src/pages/index.tsx`

- Add `sort: { fields: [frontmatter___date, frontmatter___title], order: [DESC, ASC] }` to the `allMdx` query.
- Add `date` to the `frontmatter` selection.

### 3. `src/components/postPreview.tsx` + `src/utils/types.ts`

- Add `date: string` to the `Post` type.
- Render the date on the card as small muted text (next to the title/subtitle).

### 4. `src/templates/post.tsx`

- Accept `pageContext` (`{ newer, older }`).
- Metadata row: `date · X min de lectura` (reading time from `fields.timeToRead`), keeping tags.
- Bottom navigation: `← Anterior` (older post) and `Siguiente →` (newer post), each linking to `/content/<slug>`, omitted when there is no neighbour.

## Out of Scope

- Locale date reformatting, tag pages, RSS feed ordering, reading time on cards, drop caps, reading-progress bar.

## Verification

- `npm run typecheck` passes.
- Cloudflare Pages build succeeds (`NODE_VERSION=22`, existing overridden build command).
- User visually checks: `river` (`Mon, 28 Sep 2026`) appears first on the index; cards show dates; next/prev links appear at the bottom of posts; reading time appears on the post metadata row.

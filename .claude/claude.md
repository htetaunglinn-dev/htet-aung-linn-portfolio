# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Dev Commands

```bash
npm run dev      # Dev server with Turbopack
npm run build    # Production build with Turbopack
npm run start    # Start production server
npm run lint     # ESLint (flat config, next/core-web-vitals + next/typescript)
```

No test framework is configured. Verify changes with `npm run build`.

## Architecture

**Stack:** Next.js 15 (App Router, Turbopack), React 19, TypeScript 5, Tailwind CSS 4, React Icons

**Single-page portfolio site** — all content lives in one route (`app/page.tsx`) which is a Client Component (`'use client'`). There are no API routes or server-side data fetching.

### Key files

- `app/page.tsx`: the whole page (hero, work, projects, about, tools, contact, footer)
- `app/layout.tsx`: SEO metadata, JSON-LD, Geist and Geist Mono fonts
- `app/work-data.const.ts`, `app/project-data.const.ts`: jobs and projects shown on the page
- `app/globals.css`: design tokens and shared classes (`shell`, `section`, `panel`, `button`, `link`, `drift-in`)
- `app/components/universe/`: the fixed three.js backdrop that flies forward with scroll, ending at the crystal planet in the footer
- `app/components/`: `Navigation`, `WorkList`, `Reveal`, `SmoothScroll`, `SecureExternalLink`, `CosmosBackground` (fallback without WebGL)
- `next.config.ts`: allows remote images from `res.cloudinary.com/htetaunglinn-dev`

### Component patterns

- External links must use `SecureExternalLink`
- Images must use `next/image`
- The universe holds still for reduced motion and falls back to CSS when WebGL is missing; keep both working

## Design System

Quiet type over a living universe. The backdrop carries the drama, so the content stays plain.

- **Dark only:** background `#08090b`, headings and key words white, other text `--soft` `#b3b7c1`
- **Accent:** `--accent` `#8fabff`, for small details only
- **Type:** Geist for everything, Geist Mono for dates and tech lists
- **Surface:** one `panel` style for text-heavy blocks; no glowing cards or extra 3D in the content
- **Copy:** short, plain sentences

## Adding New Sections

1. Add `<section id="section-name" className="section shell">` in `app/page.tsx`
2. Put `drift-in` on its blocks so they arrive with the scroll
3. Add a link in `Navigation.tsx` if it belongs in the menu, and an entry in `sitemap.ts`

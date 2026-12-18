# Al-Hijāz Foundation

**Building Foundations · Bridging Journeys**

Portfolio source snapshot of [alhijazfoundation.org](https://alhijazfoundation.org), an educational and community services website introducing Islamic learning for adults and new Muslims, Hifdh, Nikāh and other Islamic services.

## Project overview

- Responsive, data-driven website with 36 routes, including a course directory, programme detail pages, service pages and founder profile.
- UK-English content, accessible navigation, keyboard focus, reduced-motion support and responsive motion effects.
- Self-hosted Cinzel and Marcellus WOFF2 fonts, optimised WebP artwork, and supplied brand assets.
- Page-specific metadata, canonical URLs, sitemap and structured organisation/course data.
- Cloudflare Worker-compatible server with static page generation and an isolated enquiry database schema.
- Public enquiry submissions are currently disabled; the published site uses clickable official email contacts. Payments and student authentication are not enabled.

## Architecture

| Path | Purpose |
| --- | --- |
| `src/` | Shared page templates, data-driven content, font configuration and Worker handler |
| `assets/` | Logos, images, fonts, font licences, CSS and client-side JavaScript |
| `scripts/` | Build, local development, regression tests and artifact validation |
| `drizzle/` | Database schema (no personal data or production records) |
| `.openai/hosting.json` | Generic hosting configuration; a production project identifier is intentionally excluded |

## Running locally

Requires Node.js 22.13+ (Node 24 recommended), npm and Bash. No external dependencies are needed.

```bash
npm run build
npm test
npm run validate
npm run dev
```

The development server uses an isolated, in-memory SQLite database; the terminal prints the local URL. No production permissions or credentials are needed.

## Production and scope

This repository is a portfolio source snapshot, not an automatic deployment pipeline. Changes here do not deploy to the live domain. A real deployment requires its own hosting project and database binding.

The source was captured on 18 December 2026 from the live project's version 7. The original project identifier, repository credentials, operational secrets, database contents and Git history are excluded. All runtime source files and deployed assets are included.

## Rights and credits

The Al-Hijāz Foundation name, logo, illustrations and website content are included for portfolio demonstration; this repository does not grant a licence to use the organisation's branding or content. Font licences are provided under `assets/*-OFL.txt`. Illustrative photography was generated for the website and is not represented as documentary photography of actual students, staff or exact locations.

Source code is shared for review as a portfolio project; no general open-source licence is granted.

# SIVA Landing

Marketing site for SIVA, built with Next.js App Router, React and Tailwind CSS.

## Run

From the repository root:

```powershell
npm run dev:landing
```

The site runs at `http://localhost:3000`.

## Build

```powershell
npm run build --workspace apps/landing
```

The production output is written to `apps/landing/.next`.

## Deploy

Deploy `apps/landing` to Vercel with:

- Root directory: `apps/landing`
- Build command: `npm run build`

The site is statically prerendered and includes metadata, OpenGraph, JSON-LD, `sitemap.xml`, `robots.txt`, and `llms.txt`. Set `NEXT_PUBLIC_SITE_URL` to the production origin (defaults to `https://siva.originstack.co`). Download buttons link to the latest GitHub Release by default. Set `NEXT_PUBLIC_WINDOWS_DOWNLOAD_URL` and `NEXT_PUBLIC_MAC_DOWNLOAD_URL` to override them.

# SEO and performance

## Search metadata

The static fallback metadata is in `index.html`; `src/App.jsx` updates title, description, canonical URL, Open Graph title/description/URL and Twitter title/description as routes change. The verified public origin is `https://aeromed-xi.vercel.app`. `public/robots.txt` allows public catalogue pages and excludes account/admin/API paths. `public/sitemap.xml` lists the homepage, About page and medicine catalogue. A minimal `WebSite` JSON-LD record identifies only the verified site name and URL.

The application does not currently emit structured data. No organization address, contact number, clinical claim or delivery-service claim was invented to populate schema markup. React-rendered pages use semantic headings; the About concept illustration has an accessible figure label. The app is a client-rendered SPA, so route-specific metadata depends on crawler JavaScript rendering.

## Measured build payload

The local Vite production build completed successfully. Its reported outputs were:

| Output | Raw size | Gzip size |
|---|---:|---:|
| HTML | 2.08 kB | 0.66 kB |
| CSS | 130.15 kB | 24.52 kB |
| JavaScript | 398.11 kB | 112.82 kB |

The generated `dist/` directory was about 3.3 MB. It includes a 1.15 MB `archive.zip` and image files; the application source currently references only `/images/drone-flight.webp` from `public/images/`. The concept image is about 39 kB. The archive and unused public images are copied into the output but are not part of the initial page's JS/CSS payload; confirm whether they need to remain publicly deployed before relocating them.

## Core Web Vitals and runtime measurements

LCP, INP and CLS were not measured. No browser binary, Playwright/Puppeteer or Lighthouse package was available in the environment. Build time and bundle size are verified measurements, not substitutes for real-device performance or Core Web Vitals.

API latency and database query timings were not measured against a safe isolated deployment. Medicine list requests are capped at 50; database indexes cover common medicine search fields, order customer/status/date and cart relations.

## Verification and future work

Run `npm run build`, inspect the generated asset sizes, and validate `public/robots.txt` and `public/sitemap.xml`. For a complete release review, measure real mobile/desktop LCP/INP/CLS with Lighthouse or Web Vitals in a browser, inspect product-query plans on a non-production DB, and decide whether unused static assets should be published.


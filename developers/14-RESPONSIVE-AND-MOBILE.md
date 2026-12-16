# Responsive and mobile

## Implementation

The site uses viewport-relative layouts and breakpoint rules in `src/responsive.css`, `src/home.css`, `src/index.css` and `src/admin.css`. The configured breakpoints include 1100, 1023, 900, 800, 700, 639, 600, 560 and 420 pixels depending on the component. The global minimum layout width is 320 pixels. Navigation, admin menus, product/catalogue layouts and cart controls have responsive rules; interactive targets generally have minimum dimensions around 44 pixels.

The About page has a mobile layout and CSS/JS behavior for `prefers-reduced-motion`. Reduced motion skips the intro sequence and presents the complete content immediately.

## Verification status

No Chromium/Chrome/Firefox binary, Playwright, Puppeteer or Lighthouse installation was available. Therefore the requested 320, 360, 375, 390, 430, tablet and desktop viewports were not browser-tested. CSS was statically inspected and the production build/lint passed, but those checks do not prove absence of clipping, overlap or touch issues.

## How to verify in a browser

Open the deployed or local site in browser devtools and test widths 320, 360, 375, 390, 430, tablet and desktop. Exercise navigation menus, catalogue search/cards, registration/login, OTP dialogs, password reset, cart/checkout, orders, admin screens and About animation. Repeat About with reduced motion enabled and inspect horizontal overflow and keyboard focus.

## Limitations

No automated viewport regression suite currently exists. Add Playwright tests only after browser tooling is intentionally introduced and configured; do not treat a successful Vite build as mobile validation.


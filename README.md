# Jerry Nnamdi Offorka — Interactive Digital Portfolio
A static, mobile-first personal portfolio with an orbital homepage, four visual worlds, two parallel professional careers, six approved project case studies, three printable CVs and an enquiry composer.

## Architecture
- Home: `index.html`, `css/home.css`, `js/home.js`.
- Shared interior pages: `css/style.css`, `css/portfolio.css`, `css/worlds.css`, `js/main.js`, `js/world-switcher.js`.
- Career routes: `careers.html`, `technology.html`, `human-development.html`.
- Booking: `booking.html`, `js/booking-paid.js`, `booking-confirmation.html`. Existing Paystack links are service-specific. Static confirmation is not payment verification.
- Jerry+: `functions/index.js`, `firebase.json`; source for the existing Firebase HTTP function. Do not expose or commit credentials.
- Offline cache: `sw.js`. Public discovery: `sitemap.xml`, `robots.txt`. Privacy: `privacy.html`.

## Checks
Run `node --test tests/*.test.cjs` with Node 22. The GitHub Actions release checks also exercise Chromium desktop/mobile and WebKit mobile emulation using the local static site; external payment and AI services are not invoked. See `PRODUCTION_CHECKLIST.md` for deployment, actual device, payment, AI and SEO acceptance steps.

The repository is public. Do not add private CV documents, secret keys, unapproved client records, identifiable school participant data or confidential internal reports. Consult `DESIGN-STANDARD.md` for owner-approved design and content requirements.

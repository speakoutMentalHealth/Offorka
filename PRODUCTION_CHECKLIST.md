# Portfolio production acceptance — v19
## Implemented in the review branch
- Preserve the approved orbital home, four worlds, two careers and six selected case studies.
- Unique titles, descriptions, canonical URLs and social metadata; sitemap and robots discovery.
- Local-only enquiry preparation with consent-based email/WhatsApp handoff.
- Existing service-specific payment links; confirmation page does not falsely assert payment success.
- Jerry+ origin allowlist, input and content-type checks, timeout, secret binding, non-storing response request, bounded output and best-effort per-instance rate ceilings.
- Privacy information, noindex for payment confirmation and superseded/admin scaffold.
- Offline cache refreshed; static test and browser acceptance harness.

## Required after merge
1. Confirm GitHub Pages deployment for main and custom domain. Inspect the latest Pages build and HTTPS at https://offorka.speakoutmentalhealth.org/; verify DNS if unavailable. Submit /sitemap.xml in the verified Google Search Console property; indexing/ranking is not guaranteed.
2. Run `node --test tests/*.test.cjs`. Review the GitHub Actions Portfolio release checks (browser tests use a local server, emulated devices and mocked external services, not the deployed site). Fix failures before release.
3. Use physical iPhone and Android plus desktop: open each of the four worlds, refresh, close/reopen, select a fixed world, pause/resume motion, use the orbital controls, keyboard/menu and all career links. Check text contrast and clipping in day/night appearances, 200% zoom, landscape and a 360px viewport. Validate real Lighthouse/Core Web Vitals; do not infer scores from source changes.
4. Check all six project case studies and approved public URLs; add only authentic screenshots and consented evidence. Check actual credential documentation. No fabricated screenshot or certificate publication.
5. Verify the three existing Paystack products in the owner dashboard: correct amounts, NGN currency, intended legal recipient, settlement account, success redirect and refund process. Verify calendars and booking availability. No real transaction is required here. The static confirmation page cannot validate transactions or enforce paid-only calendar access. Confirm payment manually before accepting appointment requests until server-side verification is implemented. Keep professional earnings separate from SpeakOut organizational funds.
6. Deploy Jerry+ only from a checkout of the merged branch in the authorized Firebase project and with an existing approved API budget. Node 22 runtime; existing 1st-gen function name and region preserved. From repository root, using authenticated Firebase CLI:
   - `firebase use speaakout-portal`
   - If OPENAI_API_KEY is not already provisioned in Secret Manager, run `firebase functions:secrets:set OPENAI_API_KEY --project speaakout-portal` and enter the existing key securely at the CLI prompt. Never place it in source, chat or front-end files.
   - `firebase deploy --only functions:askJerry --project speaakout-portal`
   - Verify preflight, invalid origin, one harmless portfolio question, both career answers and failure handling. Check actual cloud configuration and billing/usage controls. The process-local guard and Origin header are not authentication or a guaranteed cross-instance spending cap; process restarts reset limits. Configure provider usage alerts and an appropriate project quota or authenticated/shared limiter before broadly promoting AI.
7. Print each CV to PDF on a real device and check page breaks and readability. Confirm the privacy notice accurately describes deployed configuration and applicable policies.
8. Approve release only after real-device and deployment checks, payment routing and AI verification. Record test date, device, result, evidence and owner.

## Evidence limitations
The public portfolio domain and candidate project, Paystack and calendar URLs could not be opened through the available browsing environment. MindCheck and SpeakOut returned older indexed page content. No live payment, Firebase deployment, Search Console submission or physical-device acceptance has been performed. 

---
name: release-pwa
description: Safely test, bump cache version, and publish updates to the London Ledger GitHub Pages PWA. Use whenever modifying index.html, manifest.json, or sw.js before committing or pushing.
---

# Release PWA Workflow

Follow these steps whenever updating frontend files (`index.html`, `manifest.json`, `sw.js`):

1. **Verify `localStorage` compatibility:** Confirm key `'london_ledger_v1'` and existing state shape remain backward-compatible (write a safe merge/migration if adding nested fields).
2. **Check no secrets leaked:** Confirm `index.html`, `manifest.json`, and `sw.js` contain no real `API_TOKEN`, Google Sheet IDs, or Apps Script `/exec` URLs.
3. **Bump `CACHE_NAME` in `sw.js`:** Increment the version suffix (e.g., `london-ledger-v1` -> `london-ledger-v2`) so iPhone standalone PWAs pick up the new version cleanly.
4. **Verify mobile UI (390x844):** Open `index.html` in the browser preview (or `/browser`), check all 3 tabs (`記帳 Add`, `統計 Insights`, `錢包 Wallet`), both scopes (`個人 Personal` / `共用 Shared`), and confirm zero console errors.
5. **Review diff & ask before pushing:** Show a concise summary of changes and `git status`, verify only frontend files (and safe rules/docs) are staged, wait for user approval before `git commit` and `git push origin main`.
6. **Post-push reminder:** Tell the user GitHub Pages takes ~1–2 minutes to deploy, then force-close and reopen the Ledger PWA on iPhone once or twice while online to load the new Service Worker cache.

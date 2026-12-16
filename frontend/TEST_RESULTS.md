# Integration verification

Tested in the Linux execution environment with Python 3.12, pinned
backend dependencies, Node 24, Vite 6 and headless Chromium.

- npm run build: PASS
- Original FastAPI smoke test: four real predictions returned HTTP 200.
- Vite proxied GET /api/health: PASS
- Playwright browser test using the supplied real fastText binary: PASS
  - API connected status
  - blank input disables submission
  - example input loads and Network classification displays
  - model score matches the actual API response (0.418614, displayed 41.86%)
  - clear resets input and result
  - invalid punctuation-only ticket returns API validation message
  - second real prediction: Hardware
  - 390px mobile viewport has no horizontal overflow
  - no uncaught page errors

Mac-specific commands are supplied in FRONTEND_INTEGRATION.md; execution on
the user's Mac has not been separately tested. Results establish integration,
not real-world classification accuracy.

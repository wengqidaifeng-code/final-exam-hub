# Final Exam Hub（期末自习室）— Repository Mandatory Rules

All human contributors and AI coding agents working on this repository MUST follow these non-negotiable project requirements:

## 1. Actionable Release Announcements (Mandatory on Every Update)
- Every user-facing feature (`feat`), important bug fix (`fix`), or significant content/question-bank update (`data`) MUST prepend a new release entry at index `0` of `RELEASE_ANNOUNCEMENTS` in `src/core/announcements.js`.
- Every announcement MUST include:
  - Unique `id`, semantic `version` (`vX.Y.Z`), `date` (`YYYY-MM-DD`), `title`, `summary`, `highlights`, and **at least one executable `actions` button** (from `VALID_ACTION_TYPES`: `install_pwa`, `reload_latest`, `navigate`, `open_scicalc`, `precache_offline`, `open_sync`, `open_domain_notice`) so users both know what changed and can immediately operate/try it.
- Sync `package.json` `"version"` so `v${pkg.version} === RELEASE_ANNOUNCEMENTS[0].version`. This is enforced by `npm run validate`.

## 2. Keep Repository Information Up to Date (Mandatory)
- Whenever features, subjects, question/card counts, PWA assets, or workflows change, update `README.md` and `CONTRIBUTING.md` in the same PR/commit so repository documentation never drifts from the live app.

## 3. Data Safety, PWA & Compliance Guardrails
- Never change `storageKey` of launched subjects or `id` of existing questions.
- Keep `public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable-512.png`, `public/apple-touch-icon.png`, and `public/manifest.webmanifest` intact so Desktop/Mobile PWA installation works seamlessly (regenerate PNGs via `python scripts/generate_pwa_icons.py` if `public/icon.svg` changes).
- Never commit copyrighted raw materials (`.pdf`, `.doc`, `.docx`, `.ppt`, `.pptx`, `.zip`, `.rar`, `.mp4`) or local personal paths.
- Before finishing any change, always run and pass:
  1. `npm run validate`
  2. `npm test`
  3. `npm run build`

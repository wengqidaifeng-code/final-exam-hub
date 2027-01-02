# Final Exam Hub（期末自习室）— Repository Mandatory Rules

All human contributors and AI coding agents working on this repository MUST follow these non-negotiable project requirements:

## 1. Release Cadence & Actionable Announcements (Batch Updates — Do Not Spam)
- **Threshold-based releasing (anti-spam guardrail)**: Do **NOT** bump `package.json` version or publish a new announcement for minor bug fixes, small UI tweaks, doc/rule edits, worker/infra hotfixes, single-question errata, or small patches. Frequent version bumps and announcement popups hurt user experience.
- Only cut a new semantic version (`vX.Y.Z`) and prepend a new entry at index `0` of `RELEASE_ANNOUNCEMENTS` in `src/core/announcements.js` when **accumulated user-facing changes reach a meaningful milestone**, i.e. any of:
  - A major new feature or capability (e.g., new core module, native client milestone, major study workflow);
  - A new subject added or substantial question-bank expansion (e.g., **>= 20** new questions/cards or a full chapter/exam paper added);
  - **>= 3–5** accumulated notable fixes/improvements bundled into one milestone release;
  - Or the user explicitly requests cutting a release / publishing an announcement.
- Whenever a new release **is** cut:
  - Run `npm run release:check` first to verify accumulated changes meet the release threshold (or document explicit maintainer request).
  - Prepend a new entry at index `0` of `RELEASE_ANNOUNCEMENTS` with unique `id`, semantic `version` (`vX.Y.Z`), `date` (`YYYY-MM-DD`), `title`, `summary`, `highlights`, and **at least one executable `actions` button** (from `VALID_ACTION_TYPES`: `install_pwa`, `reload_latest`, `navigate`, `open_scicalc`, `precache_offline`, `open_sync`, `open_domain_notice`, `open_native_tools`, `open_audio_recite`) so users both know what changed and can immediately operate/try it. Use `silent: true` if a maintenance release should appear in the changelog without auto-popping a modal on launch.
  - Sync `package.json` `"version"` and `src-tauri/tauri.conf.json` `"version"` so `v${pkg.version} === RELEASE_ANNOUNCEMENTS[0].version`. This is enforced by `npm run validate`.
- For routine small fixes/hotfixes that do **not** meet the release threshold: keep `package.json` `"version"`, `src-tauri/tauri.conf.json` `"version"`, and `RELEASE_ANNOUNCEMENTS` unchanged (so users are not interrupted by redundant update popups).
- **Web vs Native release decoupling**: Web-only content/UI/Worker fixes deploy silently to Cloudflare Pages/Workers on `main` without pushing a `v*` tag; only push a `v*` tag (triggering `.github/workflows/release-apps.yml` native installer builds) when a milestone release is ready.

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

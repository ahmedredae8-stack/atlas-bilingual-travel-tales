# Complete Tourism Today

## What to build
- Replace the starter screen with a distinctive Arabic/English travel magazine branded “السياحة اليوم” (English: “Tourism Today”), with device-language detection, a direct language switch, editorial motion, and the existing destination photography.
- Add public story and writer pages, including localized content, search/filtering, sharing, and author profiles.
- Complete `/studio` as a role-aware editorial desk: sign-in, article list and editor, bilingual templates, secure image/link entry, drafts, publishing/scheduling, author profile, team roles, and editable magazine identity.
- Reuse the existing Cloud tables, permission checks, private media bucket, and signed-image flow; do not change the database schema or expose drafts publicly.

## Validation
- Run the existing routing and publishing-permission tests, then verify the public and studio screens at desktop and mobile widths.
- Exercise the key public reading flow and, where a valid editor session is available, a draft save-and-readback flow.
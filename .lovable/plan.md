# Complete Tourism Today’s editorial studio

## User experience

- Complete the Arabic/English public story and writer pages, including story details, author profiles, related stories, and unique sharing metadata.
- Add a gentle rotating cover-image sequence and present the existing magazine mark clearly without a white tile; use the current supplied brand assets rather than inventing a replacement logo.
- Build one editorial studio for account access, join requests, article drafting, review, publishing, media, identity, profiles, team roles, and per-story visit totals.
- Include at least 20 practical writing and editorial controls: bilingual fields, automatic slug, excerpts, category, structured paragraphs/headings/quotes/images/links, block ordering and removal, templates, cover and inline media, captions and alt text, secure upload, live preview, word count, reading-time estimate, SEO fields, featured selection, draft saving, review approval/rejection, scheduling, publishing, archiving, status filters, and article search.
- Keep the manager role responsible for team and magazine settings; editors can review and publish; writers can edit their own drafts. Keep the existing initial-admin email assignment and prevent self-promotion.
- Add privacy-conscious article visit totals visible to the editorial team only; keep uploaded media private.
- Provide concise guidance on professional ad placements and realistic advertising sources after the feature work.

## Implementation

- Reuse the current TanStack Start routes, shared auth provider, magazine copy, existing design tokens, local travel images, and private media bucket.
- Add a studio route and focused UI for the article list, editor, media selection, review queue, identity/profile, team, and analytics.
- Add or update server functions and database policies for membership requests, role enforcement, review actions, and visit totals; use only the database selected by the user.
- Keep the provided secret key out of source, browser code, logs, and chat; the project is currently attached to a different Lovable Cloud database, so hold migrations and database writes until the user confirms the target.
- Preserve bilingual navigation and Arabic RTL behavior, and use existing local imagery for the motion treatment.

## Technical details

- Any new application tables must be created through the Lovable database migration tool with explicit GRANTs, RLS, minimal public access, and no new private keys in application code.
- Server-side writes must authenticate and authorize the caller independently of route visibility; only role-authorized editorial actions may publish or manage team membership.
- Visit tracking stores article/time totals without collecting visitor identity; public writes cannot read the resulting analytics.
- Add tests for concrete role and review rules, then validate the editor and public reading flow in the preview.
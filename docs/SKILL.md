---
name: twilight-context
description: Use this skill when working on the Twilight project to reload the current architecture, development scope, API docs, and schema constraints before making backend or frontend changes, and to remember updating docs after each implementation.
---

# Twilight Context

Use this skill for any non-trivial task in `/Users/leon/twilight`, especially when the conversation context has become thin or stale.

## Load Order
1. Read `/Users/leon/twilight/AGENTS.md`
2. Read `/Users/leon/twilight/docs/architecture.md`
3. Read `/Users/leon/twilight/docs/development.md`
4. Read only the domain-specific docs needed for the task:
   - auth: `/Users/leon/twilight/docs/api/auth.md`
   - user/profile/badge: `/Users/leon/twilight/docs/api/user.md`, `/Users/leon/twilight/docs/api/badge.md`
   - novel: `/Users/leon/twilight/docs/api/novel.md`
   - chapter: `/Users/leon/twilight/docs/api/chapter.md`
   - comment: `/Users/leon/twilight/docs/api/comment.md`
   - like: `/Users/leon/twilight/docs/api/like.md`
   - payment/money/refund: `/Users/leon/twilight/docs/api/payment.md`
   - auth hardening checklist: `/Users/leon/twilight/docs/auth-finish-checklist.md` when working on production auth gaps
5. Read `/Users/leon/twilight/prisma/schema.prisma` before changing persistence, validators, ownership checks, auth/session flows, money rules, or response shapes.
6. Read only the source files you will edit plus closely related files in the same module.

## Always Preserve
- Keep the layered architecture from `docs/architecture.md`.
- Controllers use `helper functions + object literal export`.
- `asyncHandler` belongs in routes, not inside controller methods.
- Services and repositories follow the same object-literal pattern instead of classes/DI.
- Request validation uses `zod` validators and inferred types instead of DTO classes.
- Shared user-facing mapping and badge shaping stay centralized in `/Users/leon/twilight/src/modules/user/user.mapper.ts`.
- The current project phase prioritizes working end-to-end flows over production-hardening details.
- Chapter purchases consume `freeMoney` before `chargedMoney`.
- Referral reward policy and current feature scope should follow the docs, not chat memory.

## Working Pattern
1. Reconstruct the task from `architecture.md` and `development.md` before editing code.
2. Load the exact API doc for the touched module before changing routes, validators, controllers, services, or response fields.
3. Cross-check `schema.prisma` before changing database queries, migrations, money/accounting logic, or enum-driven behavior.
4. If docs, schema, and code disagree in a behaviorally important way, call it out before implementing.
5. After code changes, immediately update the related docs in `/Users/leon/twilight/docs/` so the next context reload reflects the new truth.
6. If memory feels unreliable mid-task, restart from the Load Order instead of depending on prior chat context.

## Minimum Doc Update Rule
- Update `/Users/leon/twilight/docs/architecture.md` when architecture rules, module boundaries, or completed feature scope changes.
- Update `/Users/leon/twilight/docs/development.md` when development stage, priorities, or implemented-vs-deferred status changes.
- Update the matching `/Users/leon/twilight/docs/api/*.md` file when request/response behavior, endpoint semantics, or policies change.

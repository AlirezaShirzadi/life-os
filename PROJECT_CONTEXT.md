# LifeOS handoff

The goal is a private personal planner and searchable procedural reference. Phase 1 includes a dashboard, schedules, history, favorites, Markdown notes and articles, command copying, trash, timezone and appearance. See README for commands, src for UI and persistence, tests for regression coverage, supabase/migrations for SQL and .github/workflows for release.

Public site target is https://alirezashirzadi.github.io/life-os/. Check Actions and the live site before claiming release. Hosted migrations are applied. Confirm owner enrollment before claiming live login. See DEPLOYMENT.md. Device records do not automatically move to cloud. Avoid storing actual personal information in public examples or issues.

Read DATABASE.md and ARCHITECTURE.md before changing persistence. ROADMAP.md tracks pending work. Preserve existing records and use forward-compatible migrations.

The current UI uses an alpine landscape, blue controls, responsive navigation and independent RTL and calendar settings. Launcher.tsx searches the owner's in-memory snapshot and opens the existing editor. Inline task entry uses the selected ISO date and calendar. The redesign needs no database migration.

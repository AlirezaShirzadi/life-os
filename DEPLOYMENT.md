# LifeOS release and owner provisioning

GitHub Actions publishes dist after the main branch passes lint, tests, build and Playwright checks. The Pages shell and publishable Supabase key are public. Never store passwords, database connection strings, secret API keys, access tokens or exports in Git. Keep every project on this Pages origin trusted because browser storage is shared across paths.

## Server setup

1. In a dedicated Supabase project, disable public sign-ups, anonymous sign-in and third-party login. Keep them disabled. Before binding the owner verify auth.users is empty.
2. Apply the three SQL migrations in order once. In this deployment these were applied on 23 December 2026. The third migration associates the first confirmed account with the configured internal alias to the one owner UUID. Other users cannot claim the owner slot. Use a different alias for forks and override both VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY via GitHub Actions repository variables for your own project.
3. In Supabase Authentication → Users → Add user → Create new user enter the exact internal alias specified in migration 003, choose a unique password privately and enable Auto Confirm User. The alias is an internal identifier, with no inbox. Never send mail to it. Login uses only the part before @ and the password.
4. Check the life_owner row, sign in to the site and verify an item across reload and a second device. Sign out on shared devices. Password recovery requires the Supabase project administrator. Use an administrative password update for that UUID. Preserve the existing user and never reset the database.
5. To roll back, preserve owner enforcement. Do not republish the older device-only entry point. Use reviewed forward migrations.

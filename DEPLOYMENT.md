# Deployment

GitHub Pages source is GitHub Actions. A push to main or manual run builds the site and runs tests. Only dist is published. Public source and compiled assets must contain no personal records.

## Enable cloud storage

1. Use a dedicated Supabase project. Disable new sign-ups in Authentication. Create and confirm the single owner's email account in Authentication → Users. Keep credentials outside Git.
2. Run both SQL files from supabase/migrations in filename order once via SQL Editor. In a separate private SQL session replace the placeholder with that user's actual UUID and execute the following.

```sql
insert into public.life_owner(user_id) values ('<owner-uuid>');
```

3. Set the Auth Site URL and allow the exact password recovery redirect https://alirezashirzadi.github.io/life-os/ (including final slash). Use a dedicated origin if other projects on this Pages host are untrusted. Browser storage is shared across paths on the same origin.
4. Under repository Settings → Secrets and variables → Actions → Variables, set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (sb_publishable_ prefix). These are visible in the site. Never use a secret key, service role or database password. Run LifeOS Pages manually after changing variables.
5. Check login, recovery, task creation and refresh on two devices. Sign out on each. Verify unauthenticated access is denied. Test with disposable records before relying on cloud sync.

To roll back code, revert the affected commit then rerun the workflow. Preserve database tables and backups. Apply reviewed forward migrations separately.

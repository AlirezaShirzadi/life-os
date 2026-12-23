# LifeOS

[Open LifeOS](https://alirezashirzadi.github.io/life-os/) · [Builds](https://github.com/AlirezaShirzadi/life-os/actions)

LifeOS is a private planner behind a public sign-in page. Sign in with your owner username and password. Use the language button for فارسی or English. Settings stores the interface language, appearance, time zone and calendar. Open Calendar on the dashboard to choose a day. In the task editor click the start date to use the same calendar.

**First sign-in** If you have old browser data, open Settings → Import previous device data in that same browser before changing preferences or creating entries. This copies the local records to an empty cloud workspace and preserves their original copy. Old IndexedDB data remains readable to anyone with that browser profile. JSON backups are private. Never commit them or store credentials in notes.

See [server setup](DEPLOYMENT.md).

## Development

Use Node 24. Run `npm ci`, then `npm run dev` and open the printed URL with /life-os/. Run `npm run lint`, `npm test`, `npm run build`, then `npx playwright install chromium` and `npx playwright test`. The test server uses port 4173.

See [project context](PROJECT_CONTEXT.md) and [roadmap](ROADMAP.md).

To transfer device data, export from Settings, then sign in and restore the JSON from Settings before creating any cloud data or changing preferences. Check your records before deleting any local copies. Restore never merges into existing data.

## Daily shortcuts

Type in the task field and press Enter to save a task for the selected date. Choose New task for priority and repeat settings. Use Ctrl+K or ⌘K to search across tasks, notes, guides and commands or start a new item. Enter opens the top match. Escape closes the dialog. On phones, More opens the full navigation.

Inside the editor Ctrl+S or ⌘S saves. Escape asks before discarding changed content.

# LifeOS

[Open LifeOS](https://alirezashirzadi.github.io/life-os/) · [Builds](https://github.com/AlirezaShirzadi/life-os/actions)

Plan a day, track recurring tasks, write Markdown runbooks and notes, and copy saved commands. Open the device workspace on a trusted browser to get started. Pick a day, use the plus beside Tasks, choose a repeat schedule and save. Use Knowledge base → New article for procedure templates. Star an item to move it to the top. Trash supports restore.

**Storage matters.** Device mode uses IndexedDB on this browser profile. It survives refresh, but clearing site data can erase everything. Leaving device mode does not lock or erase it. Export private JSON from Settings regularly. Do not commit exports or store secrets. Cloud sign-in is available only on builds configured following [deployment](DEPLOYMENT.md). Workspaces are separate.

## Development

Use Node 24. Run `npm ci`, then `npm run dev` and open the printed URL with /life-os/. Run `npm run lint`, `npm test`, `npm run build`, then `npx playwright install chromium` and `npx playwright test`. The test server uses port 4173.

See [project context](PROJECT_CONTEXT.md) and [roadmap](ROADMAP.md).

To transfer device data, export from Settings, then sign in and restore the JSON from Settings before creating any cloud data or changing preferences. Check your records before deleting any local copies. Restore never merges into existing data.

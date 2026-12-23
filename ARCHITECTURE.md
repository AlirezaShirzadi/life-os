# Architecture

React and TypeScript run in Vite under /life-os/. Tailwind utilities and CSS variables provide responsive themes. Radix Dialog manages modal focus. Auth gates the Supabase workspace and keeps device mode explicit. Workspace loads a snapshot on focus, writes and a 30-second timer. Editor handles explicit saves and Markdown preview with raw HTML and remote images disabled. Command text is copied, never run.

model.ts evaluates calendar dates without shifting through local DST. Missing monthly or yearly dates are skipped. Once-only tasks past their date surface as overdue. Storage uses IndexedDB or Supabase with version-checked updates. There is no offline replay queue. Failed changes require attention before closing.

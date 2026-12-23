# Data model

life_owner allows one UUID referencing auth.users. Only administration can insert. The authenticated role can read its own matching row. life_items holds task schedules, articles, notes, commands and one preference row. The owner foreign key and row policies limit creation to the configured owner. Settings store the IANA zone in category and theme in body. version detects competing edits. removed flags soft deletion.

life_history appends completion and undo events. The composite owner and item reference prevents cross-owner targeting. Latest change by timestamp and UUID determines completion per scheduled day. Events keep their original dates when a series changes. Device storage uses matching items and history object stores, without an authentication boundary.

Use versioned migrations. The embedded Postgres test supplies stand-ins for auth.uid and auth.users. It cannot certify a hosted Auth or PostgREST configuration.

Migration 003 adds language and calendar, upgrades restore for earlier exports and binds the confirmed internal alias to the owner UUID. Keep sign-ups disabled. The protected owner table controls access independently of UI state.

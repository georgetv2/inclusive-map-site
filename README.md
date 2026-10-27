# Inclusive Map website

Private source repository for the PHP/cPanel map website at https://inclusivemap.app/.
The Android/iOS application is maintained separately in inclusive-map-mobile.

## Repository boundary

This is a credential-free source snapshot exported from `public/maps` in the
local inclusionhub workspace. It includes PHP endpoints, admin UI, JavaScript,
CSS, views, static artwork, course content and schema migrations.

It excludes live database credentials, API keys, SMTP credentials, manager
password hashes, personal JSON snapshots, database dumps, logs, backups and
user uploads. These must be provisioned independently on a local/test server.
This repository is not a database or uploaded-media backup.

The current backend reads registered legacy JSON store names through
`app/Data/MapsStore.php`, which maps them to MySQL tables. The name users.json
in PHP code does not mean the current users are read from a public JSON file.
Do not restore old JSON snapshots as a replacement for the database.

## Shared UI and code organization

Drawer headings and actions use shared markup in `views/public/app-shell.php`,
behavior in `js/drawer/drawer-header.js`, and styles in
`assets/css/drawer-header-shared.css`.
The common button styles are in `assets/css/components.css`, with color tokens
in `assets/css/base-layout.css`. Extend these shared rules when building a new
panel instead of creating a separate header or button system. Keep text white on
blue buttons and active blue tabs.

Drawer navigation is in `js/drawer/drawer-core.js`, companion interactions in
`js/drawer/drawer-companion.js`, and place filters and accessibility indicators
in `js/map/place-filters.js` and `js/map/place-access.js` respectively. Preserve
the script order in `index.php` because these scripts share browser globals.
Use named `MapsStore` collections where available, retaining existing database
semantics and authorization checks.

## Runtime setup

Provide the private `.maps_db.php` expected by `app/Database/Connection.php`.
Its returned array requires `dsn`, `user` and `password`. Use an isolated test
database for development; do not attach a contributor's environment to the
live user database.

Provide private AI/Turnstile/push configuration where the relevant helpers
expect it. SMTP credentials are read from `.inclusive_map_smtp.php` outside
the web root, with SMTP_HOST, SMTP_USER and SMTP_PASS environment variables as
fallback. The PHP file returns an array with `host`, `port`, `user`, `password`
and `secure`. Supply test settings separately; never commit that file.

Browser JavaScript routes AI requests through the server. The active AI scanner
uses the existing ElevenLabs voice endpoint and falls back to browser speech if
that service is unavailable. Older scanner code may still refer to
`google-tts.php`; do not assume that the legacy Google TTS service is enabled.

## Contributing and publishing

Work in a separate branch and open a pull request. Review/test and merge the
change before deploying reviewed files to cPanel/SFTP. Pushing or merging in
GitHub does not automatically deploy to the website. No GitHub Actions deploy
workflow or server credentials are configured here.

Before applying repository code to production, account for its private SMTP
configuration and legacy-key removals; do not blindly overwrite live config or
copy test data to the server. Keep schema changes separate and explicitly review
them before running migrations.

Initial export: 27 October 2026. The private repository contains source code,
not the actual account/chat/mission database contents.

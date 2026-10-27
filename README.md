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

Nine hardcoded Google API-key occurrences were removed from exported legacy
JavaScript and replaced with CONFIGURE_SERVER_SIDE_API_KEY. Do not replace
these with production secrets in browser code. Current server-side AI endpoints
must be configured independently. The export did not change the live website.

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

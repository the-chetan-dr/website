# Render demo for dpin-uptime

Copy this deploy folder beside apps and packages. Keep local development commands unchanged. Use one Render Node web service with a blank root directory. Set the build command to `bash deploy/build.sh` and the start command to `bash deploy/start.sh`. Use one instance. The scripts require a fresh Render checkout. Do not run prepare.mjs in your working tree.

## Settings
- Set NODE_VERSION to 22 and BUN_VERSION to 1.3.14.
- Use a separate empty Neon PostgreSQL database for DATABASE_URL (direct URL including TLS options). Startup applies the repository's migrations. Never use a database containing unrelated data.
- Set NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY from the same Clerk development instance. Rotate any exposed secret before deploying. Set OWNER_CLERK_ID to the user_ identifier of your own account from Clerk Users. Sign in with that same account on the Render URL.
- Set PRIVATE_KEY to the validator's JSON byte array, including the square brackets. Use a fresh unfunded demo key. Do not commit these settings. Render supplies PORT and RENDER_EXTERNAL_URL.
- Optional MONITOR_URLS replaces the default list. Use exact comma-separated public HTTPS URLs you trust, without credentials or custom ports. Defaults are https://example.com/,https://httpbin.org/status/500,https://www.youtube.com/. Redirects are not followed. Only 200 counts as good. Removing a URL does not delete its history.

## Test
Visit the Render homepage. Sign in, open /dashboard and add https://example.com and https://httpbin.org/status/500. Wait two minutes and refresh. Check Render logs for the validator's HTTP codes. A 403 on the API means the account or origin differs. A 401 means the session was missing or could not be verified. Use the original onrender.com hostname. Free services sleep, so gaps are expected. Stop local services if sharing a database.

## What changes on Render
The build script edits the disposable checkout for the uploaded code100x/dpin-uptime layout. It adds missing types and dependencies, selects updated Next 15.5, React 19 and Clerk 6 packages, and routes /api/v1 to Express over loopback. The API verifies the Clerk session against your instance's public keys and restricts access to the owner. The hub and validator run alongside Next and Express. Startup exits if a child process stops. This is a single-instance demo. Monitor memory, check history size, and database usage before leaving it running. If upstream code changes, review prepare.mjs before redeploying.

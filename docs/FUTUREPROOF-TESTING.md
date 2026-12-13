# Retired Futureproof test installation

The temporary Futureproof companion at `/Testing` was removed on 2026-10-31.
The compiled snapshot, test API handler, server modules, and app routing are retired.
`/Testing` and its former app routes now return the host's normal 404 response.

Keep `public/Testing/sw.js` and its no-store header available so previously installed
service workers can update, clear only Futureproof/scoped Workbox caches, unregister,
and reload controlled pages. Device-local attendee saves and external databases are
not deleted. Offline installations receive retirement when they reconnect and update.

The independent Futureproof source workspace is unchanged.

## Festival-hosted 2026 edition

Verified November 7, 2026. The festival kept both routes online after the October 28–30 Vancouver event. The festival controls their availability. The Shadewater Labs project descriptions remain useful if either route is retired.

| Project | Festival URL | Shadewater Labs record |
| --- | --- | --- |
| Futureproof Festival Companion | [Open the companion](https://www.futureproof.website/app/) | [Futureproof](https://shadewaterlabs.com/projects#futureproof) |
| FishMail | [Open FishMail](https://www.futureproof.website/app/fish-mail/) | [FishMail](https://shadewaterlabs.com/projects#fishmail) |

The companion includes the searchable programme, speaker profiles, and a personal schedule. The programme is accessible while signed out. FishMail is the companion's interactive aquarium and private messaging feature. Signed-in attendees choose a fish, find another attendee, and send a note that travels across the ocean before reaching the recipient's inbox.

## Shadewater Labs FishMail demo

[The public demo](https://shadewaterlabs.com/fishmail) reuses the former testing application's FishMail interface and storage code. The separate Neon event row is `shadewater-fishmail-demo-v1`. The first request creates it if needed using the existing server credentials and schema. The browser uses the same polling model as the former FishMail view. The legacy Ably key stays server side.

The FishMail API permits guest joining, fish selection, private messages, recovery, and the ocean display. It uses its own cookie and excludes festival announcements, operator routes, and shared chat. The festival's original URLs above are retained here as a historical reference.

The generated client is in `public/fishmail`. It was built from a staged copy of the local Futureproof Companion source with only the FishMail and Big Ocean routes, the demo API path, and guest controls. The project card images use a signed-out programme screenshot in dark mode and the restored aquarium populated with fictional local test fish.

### Rebuilding the guest interface

The [guest source patch](../scripts/fishmail-guest.patch) applies to the November 6 staged FishMail demo. Its unmodified Vite build produces `index-R8lSfCii.js` and `index-QjCnVq-9.css`. Keep the festival application separate.

1. In a fresh copy of that staged source with the matching dependencies, run `git apply --ignore-space-change --check <path-to-patch>` and then `git apply --ignore-space-change <path-to-patch>`. Skip this step when building from the already patched source.
2. Run `node node_modules/vite/bin/vite.js build` there. Copy the resulting assets into `public/fishmail/assets` and update the script and stylesheet filenames in `public/fishmail/index.html`. Keep the website’s metadata and no-script fallback. Remove superseded bundles after checking the references.
3. Build the website and run `npx playwright test tests/browser/fishmail-join.spec.mjs --workers=2`. The tests intercept the FishMail API locally. They cover pending, unavailable, malformed, open and code-required access responses, plus the first view of Big Ocean on short and rotated screens.

Joining requires a resolved access policy. A failed check offers a retry and leaves recovery available. The signed-out Big Ocean layout reserves the toolbar’s actual height, including wrapped controls. The full aquarium retains its original layout after sign-in.

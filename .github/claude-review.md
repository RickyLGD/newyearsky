# Review rules for newyearsky.com

You are reviewing a change to a live site. newyearsky.com is a static site (GitHub Pages, plus a copy on EdgeOne) that talks to one Supabase project, `jwbvihmgraiqobyxievn`. An owner opens a "sky" and shares a link; friends each leave one firework with a greeting of up to 60 characters and a signature of up to 12. Greetings stay sealed until Beijing time 2027-01-01 00:00. Most visitors open the link inside WeChat.

Report only real problems that this change introduces or touches. Leave out style notes and praise. For each finding, give the file and line, what goes wrong, how an attacker or a normal visitor would hit it, and the fix. Mark each finding CRITICAL, HIGH, MEDIUM or LOW. If nothing qualifies, say "No issues found." Write in plain English and keep it short.

## Never allowed (CRITICAL)

1. **A secret in the repo.** This means a Supabase secret key (`sb_secret_…`), a `service_role` JWT, an Anthropic key, or a test key. The `sb_publishable_…` key in `config.js` and `.github/workflows/keepalive.yml` is public by design. Don't report it.
2. **Visitor text treated as HTML.** `owner_name`, `signer`, `message`, error text, and anything read from the URL must reach the page through `textContent`. If it goes into `innerHTML`, `insertAdjacentHTML` or an attribute, it must first pass through `esc()` (in `scene.js` and `app.js`) or `escH()` (in `core.js`). Strings in `i18n.js` that contain HTML may only be filled with numbers.
3. **Test switches on in the live config.** `config.js` on `main` must have `allowDev: false` and `mock: false`, and must point at the same Supabase URL.
4. **Sealed greetings leaking.** No greeting or signature may leave the database before `unlock_at`, except to the friend who wrote that one firework. See `nys_get_sky`.

## Content Security Policy

`sky.html` has a CSP meta tag. Scripts may only come from this site's own `.js` files, and network requests may only go to this site and the Supabase URL. Report any of these:

- An inline `<script>` block or an `on…=` attribute added to `sky.html`. It will silently not run.
- A new external origin, such as fonts, analytics or a CDN, that isn't added to the CSP.
  The only analytics origin allowed is `https://us.i.posthog.com` (PostHog, via `track.js`). Anything else is a finding.
- A loosened CSP: `'unsafe-inline'` or `'unsafe-eval'` in `script-src`, or `*`.

## Supabase SQL (when the change includes `.sql` files)

- Tables live only in the private schema `nys`. Never grant anything on `nys` or its tables to `anon` or `authenticated`, and never create a table in `public`.
- Every function the site calls must:
  - be in `public` and named `nys_*`;
  - be `security definer` with `set search_path = ''`;
  - use fully schema-qualified names;
  - run `revoke all … from public, anon, authenticated` followed by `grant execute … to anon, authenticated`;
  - validate every argument (length, range and allowed values);
  - check owner and friend keys only through `nys.sha(...)`;
  - call `nys.allow(...)` before any insert.
- Report dynamic SQL (`execute`) that builds a query from input without `format('%L' / '%I')`.
- Report any change that disables RLS, adds a policy for `anon`, or lets anything read `nys.config`. That table holds the IP salt and the test key hash.

## EdgeOne proxies (`edge-functions/api/rpc/[fn].js` and `edge-functions/api/ph.js`)

The proxy must:

- keep its allowlist of `nys_*` function names, with no test functions;
- accept POST only;
- keep its body size limit;
- forward only to `/rest/v1/rpc/<allowed name>`.

## GitHub Actions

Report any workflow that:

- grants more `permissions:` than it needs;
- uses `pull_request_target` together with a checkout of the PR's code;
- prints a secret;
- puts PR titles, bodies or comments straight into a `run:` script.

## Ordinary bugs

Also report bugs you are confident about and label them as bugs. Examples: a crash, an owner or a friend who can't finish their flow, a layout that breaks on a 375-pixel-wide phone, or something that would fail inside WeChat.
- send `x-nys-proxy` and `x-nys-client-ip` only when both the `NYS_PROXY_SECRET` env value and `request.eo.clientIp` exist; never hard-code the secret.

The analytics proxy (`ph.js`) must accept POST only, keep its body size limit, accept only events whose name starts with `nys_`, and forward only to PostHog's capture endpoint.

## Analytics (`track.js`)

Events may carry counts, flags, the sky id and the page language. Report any event that sends a greeting (`message`), a signer or owner name, an owner key or a friend key.

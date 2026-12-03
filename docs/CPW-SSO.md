# CPW SSO sign-in and HTTPS deployment

Same model as `opt_delivery` and `rolebased_memo`: CPW authenticates the person, and Shokz Serial links the
CPW profile email to **one existing local user** with the same `user_table.email` (trimmed, case-insensitive).
SSO never creates users or changes roles; `admin` / `user` stay local.

## Flow
1. With `CPW_SSO_ENABLED=true`, `/login` shows **Sign in with CPW SSO**, a plain link to `CPW_SSO_LOGIN_URL`
   (default `https://id-sso-cpw-prod.istudio.store/`). The username/password form stays available.
2. The CPW portal sends the person back to `/api/auth/cpw/callback?code=…`.
3. The callback exchanges the code (`POST {CPW_SSO_API_URL}/v1/auth/token`, with this app's client secret and
   registered redirect URI) and reads `GET {CPW_SSO_API_URL}/v1/profile`.
4. If the email matches exactly one user, a signed 12-hour session is created and the user lands on `/`.
   Otherwise the user goes to `/login?ssoError=notlinked` (no matching user) or `?ssoError=failed`.
   Only a short reason is logged, never codes, tokens or profile data.

CPW is portal-initiated and does not echo a state we issued, so the callback cannot bind the response to the
browser (same trade-off as opt_delivery / memo).

## Sessions
The `auth` cookie is an HMAC-SHA256 signed token (`SESSION_SECRET`) holding username, role and expiry
(`lib/session.ts`). `middleware.ts` verifies it for every page and API route. The readable `user` / `role`
cookies are display copies only. Changing `SESSION_SECRET` signs everyone out.

Admin-only (enforced in middleware): `/signup`, `/import-jobs`, `/product-master` and the APIs
`signup`, `import-jobs`, `template-import-jobs`, `upload-product`, `delete-job`, `export-jobs`.

## Linking users
Set `user_table.email` to the person's CPW work email, for example:
```sql
UPDATE user_table SET email = 'name@copperwired.co.th' WHERE username = 'name';
```
Users without an email can still use username and password.

## CPW Admin registration (its own Application)
| Field | Value |
| --- | --- |
| Redirect URI / OIDC redirect URI | `https://claim-shokz.copperwired.co.th/api/auth/cpw/callback` |
| Logout redirect URI | `https://claim-shokz.copperwired.co.th/login` |
| Client URI | `https://claim-shokz.copperwired.co.th` |
| Grant / response type | `authorization_code` / `code` |
| Scopes | `openid`, `profile.read` (email allow-listed) |
| Role conditions / webhook | empty (roles stay local) |

## Production env (`.env`, private)
```dotenv
APP_ORIGIN=https://claim-shokz.copperwired.co.th
SESSION_SECRET=<openssl rand -base64 48>
COOKIE_SECURE=false   # false so the plain-HTTP :8082 address keeps working
CPW_SSO_ENABLED=true
CPW_SSO_LOGIN_URL=https://id-sso-cpw-prod.istudio.store/
CPW_SSO_API_URL=https://id-core-cpw-prod.istudio.store
CPW_SSO_CLIENT_ID=<claim-shokz client id>
CPW_SSO_CLIENT_SECRET=<claim-shokz client secret>
CPW_SSO_REDIRECT_URI=https://claim-shokz.copperwired.co.th/api/auth/cpw/callback
```
Env changes need only `docker compose up -d` (no rebuild). Missing or invalid SSO configuration shows
"CPW SSO is unavailable" and leaves username/password login working.

## HTTPS (nginx on the host)
`deploy/nginx-claim-shokz.conf` terminates TLS with the wildcard `*.copperwired.co.th` certificate
(`/etc/ssl/copperwired/`, expires 2027-01-07) and proxies to the app on `127.0.0.1:3002`.
Install steps are at the top of that file.

The old `http://10.16.103.105:8082` address (`shokzdb.conf`) is kept as plain HTTP to the same app, so
`COOKIE_SECURE=false`: with Secure cookies the browser would drop the login cookie on :8082. Passwords and
session cookies sent via :8082 are unencrypted; CPW SSO works only on the HTTPS address.

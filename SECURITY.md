# Security policy

## Reporting

Do not put exploitable details, credentials, private profiles or personal
evidence in a public issue. Repository maintainers must configure a private
security-reporting route before production use; this repository does not
fabricate one. GitHub private vulnerability reporting may be used if enabled.

## Implemented controls

- Argon2id password hashes and generic login/recovery failures.
- Expiring, single-use, SHA-256-hashed reset tokens.
- A recovery request is answered before the account is looked up, so the reply
  never waits for the lookup, the token or the mail server. This does not make
  account existence secret: sign-up reports an address already in use, login
  takes longer for an existing account, and the lookup done after a reply can
  briefly delay other requests.
- A reset token is stored in the same transaction that finds the account, so
  it is never issued to a new account that SQLite gave a deleted account's ID.
- Every email send is abandoned after 30 seconds. Decision emails never contain
  moderation feedback or the moderator's identity.
- Server-side SQLite sessions with HTTP-only, SameSite=Lax cookies and Secure
  cookies in production.
- Synchronizer-token CSRF protection on state-changing API requests.
- A limit of 300 API requests a minute per IP address, counted before the
  session or CSRF token is checked, and stricter limits on sign-up, login,
  recovery, password change, account deletion and data export endpoints.
- Password changes and account deletion require the current password; a
  password change signs out every other session.
- Each session is bound to an HMAC of the account's current password hash,
  checked on every authenticated request. A password change, password reset or
  account deletion therefore ends other sessions, even if a request still in
  progress writes its session back. A session never carries over to a new
  account that SQLite gives a deleted account's ID.
- Server-side validation and owner checks on every profile mutation.
- Server-only roles and ownership; request bodies cannot assign either.
- Moderator-only review and audit endpoints that verify the current database
  role on every privileged request.
- Moderation decisions name the reviewed revision and a SHA-256 hash of its
  content, and are refused unless the current draft matches both. Unreviewed
  text cannot be published, even if the profile was deleted and recreated with
  the same IDs.
- Separate approved and draft revisions; public queries require an approved
  revision.
- Plain-text DOM rendering, allow-listed URL schemes and no server-side URL
  fetching or unrestricted uploads.
- Helmet security headers, bounded JSON bodies, bounded pagination and
  parameterized SQL.
- Production configuration fails closed without HTTPS base URL and a strong
  session secret.

## Operator responsibilities

Use Node.js 24 security updates, run `npm audit --omit=dev`, terminate HTTPS,
restrict database/backups, rotate secrets, configure SMTP securely, monitor
logs without recording tokens, and test restore procedures. Set `TRUST_PROXY=1`
only behind one trusted reverse proxy. Never enable `DEV_RECOVERY_LOG` in
production.

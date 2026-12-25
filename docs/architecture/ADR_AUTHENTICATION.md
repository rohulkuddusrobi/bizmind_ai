# ADR: Authentication and Browser Session

Status: Approved baseline.

Access JWTs are short-lived and held only in frontend memory. Refresh tokens are random, stored hashed in `refresh_tokens`, rotated on every refresh and grouped by family. Reuse revokes the family. Refresh and logout use Secure, HttpOnly, SameSite cookies and CSRF protection. CORS is an explicit configured-origin allowlist.

The backend must not put tenant, role or permissions in an authorization-trusting token claim. Membership is resolved per request. Password-reset requests remain neutral and must not reveal account existence. Email delivery and reset-completion endpoints remain a documented API gate until approved.

Migration impact: custom user and refresh-token tables are part of the initial migration set. Changing `AUTH_USER_MODEL` later is not supported.

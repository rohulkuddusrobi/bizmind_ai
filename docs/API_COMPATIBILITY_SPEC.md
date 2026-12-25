# BizMind AI — API Compatibility Specification

## Stable contract

Base path is `/api/v1` with no trailing slash. Success responses retain `{success:true,data,meta?}` and errors retain `{success:false,error:{code,message,details?}}`. Existing frontend `ApiError`, service interfaces and TypeScript object names remain the compatibility baseline.

Authentication uses a bearer access token supplied by the in-memory token provider. Refresh/logout use the approved cookie and CSRF flow. Tenant IDs in URLs select a candidate tenant; the backend verifies active membership.

## Serialization

- UUIDs: lower-case strings.
- Money: fixed two-decimal strings, never JSON numbers.
- Calendar dates: `YYYY-MM-DD`, interpreted in the business timezone.
- Timestamps: ISO-8601 UTC with `Z`.
- Booleans: JSON booleans.
- Lists: existing pagination envelope and metadata.

## Required compatibility corrections before endpoint wiring

- Invited `BusinessMember.user` is nullable; `invited_email` is returned.
- Import results must define skipped and failed counters.
- Refund states and idempotency behavior must be documented.
- Product/category deactivation must be distinguished from hard deletion.
- Uploads return metadata or short-lived download URLs, never private storage paths.

No TypeScript type is to be silently changed. Any required frontend change must identify the exact file and be approved separately.

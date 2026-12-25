# ADR: Multi-tenancy and Memberships

Status: Approved baseline.

Users may belong to multiple businesses. Membership states are `invited`, `active`, `suspended` and `revoked`; invited rows may have nullable `user_id` and must retain `invited_email`. Invitation tokens are stored only as hashes.

Each protected request authenticates first, resolves an active membership for the URL business, checks capability, scopes every query, then applies ownership rules. Invalid or unauthorized tenant objects must not reveal cross-tenant existence. Composite parent uniqueness and tenant-safe foreign keys prevent cross-tenant references; they do not replace request authorization.

The invited-member response must use a nullable user summary plus `invited_email`. This is a required compatibility correction because the current TypeScript shape assumes a user for all member rows.

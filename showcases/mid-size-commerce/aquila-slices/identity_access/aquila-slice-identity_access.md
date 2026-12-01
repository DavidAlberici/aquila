---
slice: identity_access
summary: "Root authentication and merchant access control boundary managing user accounts, OIDC/passwordless login, and delegating JWT sessions and RBAC."
parent: null
children: [session_tokens, team_permissions]
calls:
  - slice: session_tokens
    symbols: [issueSessionToken, revokeSessionToken]
  - slice: team_permissions
    symbols: [checkMerchantPermission]
  - slice: customer_notifications
    symbols: [sendTransactionalEmail]
libraries: [postgres_client, observability_kit, ui_primitives]
db_prefix: ident_
policy:
  preset: locked
  instructions:
    - "Security-critical slice: never weaken password hashing, MFA enforcement, or OIDC state verification without explicit Security Lead sign-off."
---

# Aquila Slice: `identity_access`

## Domain & Intent
Owns canonical user identity records (`ident_users`, `ident_oauth_links`) and serves as the single verification boundary for both shopper sign-in and merchant console authorization. Delegates short-lived JWT storage to `session_tokens` and fine-grained merchant RBAC matrices to `team_permissions`.

## Capabilities
- **Authenticate Account** (`capabilities/authenticate_account.md`) — Passwordless magic-link / OIDC login, account security settings UI, and request principal verification.
- **Authorize Merchant Action** (`capabilities/authorize_merchant_action.md`) — Guard helper verifying merchant role claims for back-office operations.
- *(Delegated to child slice `session_tokens`)* — JWT issuance, refresh rotation, and device revocation.
- *(Delegated to child slice `team_permissions`)* — Merchant team role assignments and permission matrix evaluation.

## Database
### `ident_users`
- `id` (uuid): Primary key
- `email` (text): Unique normalized lowercase email address
- `display_name` (text): Shopper or staff display name
- `account_type` (text): `shopper` | `merchant_staff`
- `mfa_enabled` (boolean): Whether TOTP MFA is enrolled
- `created_at` (timestamptz): Registration timestamp

### `ident_oauth_links`
- `id` (uuid): Primary key
- `user_id` (uuid): References `ident_users.id`
- `provider` (text): `google` | `apple` | `okta_sso`
- `external_subject` (text): Immutable IdP `sub` claim

## Non-Functional Requirements
- **Security:** Constant-time token comparison, CSRF `state` + PKCE on OIDC callbacks, rate-limit login attempts to 10/min per IP.
- **Latency:** `verifyRequestPrincipal` must complete in `< 8ms` p99 via signed JWT verification.
- **Auditability:** Every sign-in, MFA challenge, and lockout event emits a structured security log via `observability_kit`.

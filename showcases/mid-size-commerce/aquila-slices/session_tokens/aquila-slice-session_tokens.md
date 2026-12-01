---
slice: session_tokens
summary: "Child slice of identity_access owning refresh-token rotation, device session metadata, and immediate token revocation lists."
parent: identity_access
children: []
calls: []
libraries: [postgres_client, observability_kit]
db_prefix: sessi_
policy:
  preset: migration-gated
  instructions:
    - "Never store raw refresh tokens in PostgreSQL; persist SHA-256 hashes only."
---

# Aquila Slice: `session_tokens`

## Domain & Intent
Encapsulates JWT signing key rotation, refresh-token family tracking (for replay detection), and active device listing under `identity_access`.

## Capabilities
- **Manage JWT Sessions** (`capabilities/manage_jwt_sessions.md`) — Issue, rotate, and revoke access/refresh token pairs.

## Database
### `sessi_refresh_tokens`
- `id` (uuid): Primary key
- `user_id` (uuid): Owning user identifier (logical reference, no cross-slice FK)
- `token_hash` (text): Unique SHA-256 digest of refresh secret
- `family_id` (uuid): Rotation family identifier for replay detection
- `expires_at` (timestamptz): Absolute expiration timestamp
- `revoked_at` (timestamptz): Nullable revocation timestamp

## Non-Functional Requirements
- Access tokens expire in 15 minutes; refresh tokens expire in 30 days with sliding rotation.
- Detecting reuse of a previously rotated token immediately revokes the entire `family_id`.

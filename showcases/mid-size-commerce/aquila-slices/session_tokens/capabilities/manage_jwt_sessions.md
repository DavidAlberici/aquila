---
capability: manage_jwt_sessions
title: "Issue, Rotate & Revoke JWT Sessions"
slice: session_tokens
summary: "Creates ES256-signed access tokens and rotating refresh token families with replay-attack invalidation."
purposes:
  - account-authentication
exports: [issueSessionToken, revokeSessionToken, rotateRefreshToken]
calls: []
---

# Capability: Issue, Rotate & Revoke JWT Sessions

## Flow & Payloads
- `issueSessionToken({ userId, accountType, deviceLabel })` -> `{ accessToken, refreshToken, sessionId }`.
- `rotateRefreshToken(rawToken)` verifies hash in `sessi_refresh_tokens`, marks old row consumed, and issues a fresh pair in the same `family_id`.
- `revokeSessionToken(sessionId)` sets `revoked_at = now()`.

## Rules & Edge Cases
- Presenting an already-rotated token triggers family-wide revocation and emits a `security.token_replay` warning metric.

## Interface & Host Glue
- Internal child slice called exclusively by `identity_access`.

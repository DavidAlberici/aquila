---
capability: authenticate_account
title: "Authenticate Account & Verify Principal"
slice: identity_access
summary: "Handles shopper and merchant sign-in flows, magic-link email dispatch, account security UI, and stateless request principal verification."
purposes:
  - account-authentication
exports: [LoginPage, AccountSettingsPage, authenticateUser, verifyRequestPrincipal]
calls:
  - slice: session_tokens
    symbols: [issueSessionToken, revokeSessionToken]
  - slice: customer_notifications
    symbols: [sendTransactionalEmail]
---

# Capability: Authenticate Account & Verify Principal

## Flow & Payloads
1. Shopper or merchant opens `/login` (`LoginPage`) and submits `{ email, mode: 'magic_link' | 'oidc' }`.
2. For `magic_link`, `authenticateUser` generates a single-use 15-minute token hash and invokes `customer_notifications.sendTransactionalEmail` with the verification URL.
3. Upon callback verification, `identity_access` upserts `ident_users`, calls `session_tokens.issueSessionToken`, and sets `HttpOnly; Secure; SameSite=Lax` cookies.
4. Downstream slices call `verifyRequestPrincipal(authHeader)` to resolve `{ userId, accountType, sessionId }`.

## Rules & Edge Cases
- Never reveal whether an email address is registered during magic-link requests; always return `202 Accepted`.
- Revoking a session from `AccountSettingsPage` calls `session_tokens.revokeSessionToken` and immediately invalidates refresh rotation.

## Interface & Host Glue
- Exported React pages mounted in host glue at `/login` and `/account/security`.
- Exported backend functions: `authenticateUser(input)`, `verifyRequestPrincipal(token): Promise<Principal | null>`.

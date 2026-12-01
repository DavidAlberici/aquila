---
library: auth_crypto
summary: "FIPS-compliant JWT signing, Argon2 hashing, and KMS envelope encryption."
scope: backend
libraries: [telemetry_core]
exports: [signJwt, verifyJwt, hashSecret, encryptEnvelope]
policy:
  preset: locked
  instructions: []
---

# Aquila Library: `auth_crypto`

## Purpose
FIPS-compliant JWT signing, Argon2 hashing, and KMS envelope encryption.

## Exposed API & Usage
Exports: `signJwt`, `verifyJwt`, `hashSecret`, `encryptEnvelope`.

## Non-Functional Requirements
- Strictly domain-agnostic; zero imports from `aquila-slices/`.
- Covered by automated unit and contract tests.

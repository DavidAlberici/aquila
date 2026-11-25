// @aquila-library aquila_schema

/**
 * Canonical Aquila specification version supported by this schema.
 */
export const AQUILA_VERSION = '0.2.20261125' as const;

/**
 * Supported per-slice / per-library AI delegation policy presets.
 */
export const POLICY_PRESETS = [
  'fully-automated',
  'migration-gated',
  'plan-gated',
  'locked',
] as const;

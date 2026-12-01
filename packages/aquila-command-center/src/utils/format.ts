import type { AquilaSlice } from '../types/aquila';

const UPPER_ACRONYMS = new Set([
  'api',
  'db',
  'ui',
  'ux',
  'sso',
  'rbac',
  'abac',
  'ai',
  'ml',
  'po',
  'pos',
  'id',
  'ids',
  'jwt',
  'oidc',
  'saml',
  'scim',
  'mfa',
  'sms',
  'pdf',
  'csv',
  'sql',
  'url',
  'http',
  'sdk',
  'cli',
  'sla',
  'kpi',
  'erp',
  'crm',
  'psp',
  'sku',
  'vat',
]);

export function formatEntityTitle(slug: string, explicitTitle?: string | null): string {
  if (explicitTitle && explicitTitle.trim()) return explicitTitle.trim();
  return String(slug || '')
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => {
      const lower = w.toLowerCase();
      if (UPPER_ACRONYMS.has(lower)) return lower.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(' ');
}

export function getSliceDisplayTitle(slice: AquilaSlice | undefined | null, fallbackName?: string): string {
  if (slice) return formatEntityTitle(slice.slice, slice.title);
  return formatEntityTitle(fallbackName || '');
}

export function truncateLabel(text: string, maxChars: number): string {
  const clean = text.trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`;
}

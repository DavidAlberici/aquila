// Minimal declarative host glue stub for Aquila Command Center discovery.
import { TenantControlPage } from '@slices/tenant_control';
import { BillingEnginePage } from '@slices/billing_engine';
import { SupplyOrchestratorPage } from '@slices/supply_orchestrator';
import { AnalyticsHubPage } from '@slices/analytics_hub';
import { PartnerGatewayPage } from '@slices/partner_gateway';
import { ComplianceVaultPage } from '@slices/compliance_vault';

export const routes = [
  { path: '/tenants', component: TenantControlPage },
  { path: '/tenants/workflows', component: TenantControlPage },
  { path: '/billing', component: BillingEnginePage },
  { path: '/billing/workflows', component: BillingEnginePage },
  { path: '/supply-chain', component: SupplyOrchestratorPage },
  { path: '/supply-chain/workflows', component: SupplyOrchestratorPage },
  { path: '/analytics', component: AnalyticsHubPage },
  { path: '/analytics/workflows', component: AnalyticsHubPage },
  { path: '/partners', component: PartnerGatewayPage },
  { path: '/partners/workflows', component: PartnerGatewayPage },
  { path: '/compliance', component: ComplianceVaultPage },
  { path: '/compliance/workflows', component: ComplianceVaultPage },
];

// Minimal declarative host glue stub for Aquila Command Center discovery (no runtime code required).
import { LoginPage, AccountSettingsPage } from '@slices/identity_access';
import { CatalogGridPage, ProductDetailPage } from '@slices/product_catalog';
import { CheckoutPage, OrderConfirmationPage } from '@slices/order_checkout';
import { BillingPortalPage } from '@slices/billing_payments';
import { ShipmentTrackerPage } from '@slices/shipping_fulfillment';
import { NotificationPreferencesPage } from '@slices/customer_notifications';

export const routes = [
  { path: '/login', component: LoginPage },
  { path: '/account/security', component: AccountSettingsPage },
  { path: '/catalog', component: CatalogGridPage },
  { path: '/catalog/:sku', component: ProductDetailPage },
  { path: '/checkout', component: CheckoutPage },
  { path: '/orders/:orderId', component: OrderConfirmationPage },
  { path: '/billing/invoices', component: BillingPortalPage },
  { path: '/shipments/:trackingCode', component: ShipmentTrackerPage },
  { path: '/settings/notifications', component: NotificationPreferencesPage },
];

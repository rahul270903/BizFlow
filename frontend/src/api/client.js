/**
 * BizFlow Centralized API Client
 * Supports AbortController cancellation, Bearer JWT injection,
 * and an in-memory prefetch cache for zero-jank route transitions.
 */

const API_BASE_URL = 'http://127.0.0.1:8000/api';

// Lightweight in-memory GET cache (TTL 15s) for instant tab/route switches
const responseCache = new Map();
const CACHE_TTL_MS = 15000;

export function invalidateApiCache(prefix = '') {
  if (!prefix) {
    responseCache.clear();
    return;
  }
  for (const key of responseCache.keys()) {
    if (key.startsWith(prefix)) {
      responseCache.delete(key);
    }
  }
}

export async function apiRequest(
  endpoint,
  { method = 'GET', body = null, token = null, signal = null, useCache = false } = {}
) {
  if (method === 'GET' && useCache) {
    const cached = responseCache.get(endpoint);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return cached.data;
    }
  }

  const headers = {
    'Content-Type': 'application/json',
  };

  const authToken = token || localStorage.getItem('bizflow_access_token');
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const config = {
    method,
    headers,
    signal,
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && endpoint !== '/auth/login/') {
      localStorage.removeItem('bizflow_access_token');
      localStorage.removeItem('bizflow_refresh_token');
      localStorage.removeItem('bizflow_user');
    }
    const firstFieldError =
      typeof data === 'object' && data !== null && !data.detail && !data.error
        ? Object.values(data).flat()[0]
        : null;
    throw new Error(data.detail || data.error || firstFieldError || `Request failed (${response.status})`);
  }

  if (method === 'GET') {
    responseCache.set(endpoint, { ts: Date.now(), data });
  } else {
    // Mutating requests invalidate related cached GETs
    invalidateApiCache();
  }

  return data;
}

export const commonAPI = {
  getKPIs: (opts) => apiRequest('/common/dashboard-kpis/', opts),
};

export const authAPI = {
  login: (username, password) =>
    apiRequest('/auth/login/', {
      method: 'POST',
      body: { username, password },
    }),
  getMe: (token) =>
    apiRequest('/auth/me/', {
      method: 'GET',
      token,
    }),
};

export const settingsAPI = {
  updateMe: (data) =>
    apiRequest('/auth/me/', {
      method: 'PATCH',
      body: data,
    }),
  changePassword: (data) =>
    apiRequest('/auth/change-password/', {
      method: 'POST',
      body: data,
    }),
  getPermissionsMatrix: (opts) => apiRequest('/auth/permissions-matrix/', opts),
  getUsers: (opts) => apiRequest('/users/', opts),
  createUser: (data) =>
    apiRequest('/users/', {
      method: 'POST',
      body: data,
    }),
  updateUser: (id, data) =>
    apiRequest(`/users/${id}/`, {
      method: 'PATCH',
      body: data,
    }),
};

export const crmAPI = {
  getLeads: (opts) => apiRequest('/crm/leads/', opts),
  createLead: (leadData) =>
    apiRequest('/crm/leads/', {
      method: 'POST',
      body: leadData,
    }),
  convertLead: (leadId, conversionData) =>
    apiRequest(`/crm/leads/${leadId}/convert/`, {
      method: 'POST',
      body: conversionData,
    }),
  getCustomers: (opts) => apiRequest('/crm/customers/', opts),
  getOpportunities: (opts) => apiRequest('/crm/opportunities/', opts),
};

export const inventoryAPI = {
  getProducts: (opts) => apiRequest('/inventory/products/', opts),
  createProduct: (data) =>
    apiRequest('/inventory/products/', {
      method: 'POST',
      body: data,
    }),
  adjustStock: (productId, delta, notes) =>
    apiRequest(`/inventory/products/${productId}/adjust-stock/`, {
      method: 'POST',
      body: { quantity_delta: delta, notes },
    }),
  getSuppliers: (opts) => apiRequest('/inventory/suppliers/', opts),
  createSupplier: (data) =>
    apiRequest('/inventory/suppliers/', {
      method: 'POST',
      body: data,
    }),
  getStockMovements: (opts) => apiRequest('/inventory/stock-movements/', opts),
};

export const purchasingAPI = {
  getPurchaseOrders: (opts) => apiRequest('/purchasing/purchase-orders/', opts),
  createPurchaseOrder: (data) =>
    apiRequest('/purchasing/purchase-orders/', {
      method: 'POST',
      body: data,
    }),
  submitPurchaseOrder: (poId) =>
    apiRequest(`/purchasing/purchase-orders/${poId}/submit/`, {
      method: 'POST',
    }),
  receiveGoods: (poId, data) =>
    apiRequest(`/purchasing/purchase-orders/${poId}/receive-goods/`, {
      method: 'POST',
      body: data,
    }),
  getPurchaseReceipts: (opts) => apiRequest('/purchasing/purchase-receipts/', opts),
};

export const salesAPI = {
  getSalesOrders: (opts) => apiRequest('/sales/sales-orders/', opts),
  createSalesOrder: (data) =>
    apiRequest('/sales/sales-orders/', {
      method: 'POST',
      body: data,
    }),
  confirmSalesOrder: (orderId) =>
    apiRequest(`/sales/sales-orders/${orderId}/confirm/`, {
      method: 'POST',
    }),
  dispatchShipment: (orderId, data) =>
    apiRequest(`/sales/sales-orders/${orderId}/dispatch-shipment/`, {
      method: 'POST',
      body: data,
    }),
  getShipments: (opts) => apiRequest('/sales/shipments/', opts),
};

export const billingAPI = {
  getInvoices: (opts) => apiRequest('/billing/invoices/', opts),
  generateInvoice: (salesOrderId) =>
    apiRequest('/billing/invoices/generate-from-order/', {
      method: 'POST',
      body: { sales_order_id: salesOrderId },
    }),
  recordPayment: (invoiceId, data) =>
    apiRequest(`/billing/invoices/${invoiceId}/record-payment/`, {
      method: 'POST',
      body: data,
    }),
  getPayments: (opts) => apiRequest('/billing/payments/', opts),
};

/**
 * Prefetch data for a target view on hover/focus so tab transitions feel instantaneous.
 */
export function prefetchView(viewKey) {
  const opts = { useCache: true };
  switch (viewKey) {
    case 'dashboard':
      commonAPI.getKPIs(opts).catch(() => {});
      break;
    case 'crm':
      crmAPI.getLeads(opts).catch(() => {});
      crmAPI.getCustomers(opts).catch(() => {});
      crmAPI.getOpportunities(opts).catch(() => {});
      break;
    case 'inventory':
      inventoryAPI.getProducts(opts).catch(() => {});
      inventoryAPI.getSuppliers(opts).catch(() => {});
      inventoryAPI.getStockMovements(opts).catch(() => {});
      break;
    case 'purchasing':
      purchasingAPI.getPurchaseOrders(opts).catch(() => {});
      purchasingAPI.getPurchaseReceipts(opts).catch(() => {});
      break;
    case 'sales':
      salesAPI.getSalesOrders(opts).catch(() => {});
      salesAPI.getShipments(opts).catch(() => {});
      break;
    case 'billing':
      billingAPI.getInvoices(opts).catch(() => {});
      billingAPI.getPayments(opts).catch(() => {});
      break;
    case 'settings':
      settingsAPI.getPermissionsMatrix(opts).catch(() => {});
      break;
    default:
      break;
  }
}

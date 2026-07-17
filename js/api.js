/**
 * api.js — Fetch wrapper for Django REST API
 * Base URL: http://127.0.0.1:8000/api
 */

const API_BASE = 'http://127.0.0.1:8000/api';

const api = {
  async get(endpoint) {
    const res = await fetch(`${API_BASE}${endpoint}`);
    if (!res.ok) throw new Error(`API Error ${res.status}`);
    return res.json();
  },

  async post(endpoint, data) {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw Object.assign(new Error(`API Error ${res.status}`), { data: err });
    }
    return res.json();
  },

  // ── Products ──
  getProducts(params = {}) {
    const q = new URLSearchParams(params).toString();
    return this.get(`/products/${q ? '?' + q : ''}`);
  },
  getProduct(slug) {
    return this.get(`/products/${slug}/`);
  },
  getRelatedProducts(slug) {
    return this.get(`/products/${slug}/related/`);
  },
  getFeaturedProducts() {
    return this.get('/products/featured/');
  },

  // ── Categories ──
  getCategories() {
    return this.get('/categories/');
  },

  // ── Orders ──
  createOrder(orderData) {
    return this.post('/orders/', orderData);
  },
  getOrder(orderNumber) {
    return this.get(`/orders/${orderNumber}/`);
  },

  // ── Stats ──
  getStats() {
    return this.get('/stats/');
  },
};

export default api;

/**
 * api.js — Static fetch wrapper for GitHub Pages
 */

const api = {
  async getProducts(params = {}) {
    const res = await fetch('/data/products.json');
    if (!res.ok) throw new Error(`API Error ${res.status}`);
    let products = await res.json();
    return products;
  },

  async getProduct(slug) {
    const products = await this.getProducts();
    const product = products.find(p => p.slug === slug);
    if (!product) throw new Error('Product not found');
    return product;
  },

  async getRelatedProducts(slug) {
    const products = await this.getProducts();
    const product = products.find(p => p.slug === slug);
    if (!product) return [];
    return products.filter(p => p.category === product.category && p.slug !== slug).slice(0, 4);
  },

  async getFeaturedProducts() {
    const products = await this.getProducts();
    return products.filter(p => p.badge === 'Best Seller' || p.badge === 'Pro').slice(0, 4);
  },

  async getCategories() {
    const res = await fetch('/data/categories.json');
    if (!res.ok) throw new Error(`API Error ${res.status}`);
    return res.json();
  },

  // ── Orders (Mocked for static site) ──
  async createOrder(orderData) {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Generate a random order number
    const orderNumber = 'ORD-' + Math.floor(100000 + Math.random() * 900000);
    
    // Save to localStorage so we can display it on the success page
    const order = { ...orderData, order_number: orderNumber, created_at: new Date().toISOString() };
    localStorage.setItem(`order_${orderNumber}`, JSON.stringify(order));
    
    return order;
  },

  async getOrder(orderNumber) {
    const orderData = localStorage.getItem(`order_${orderNumber}`);
    if (!orderData) throw new Error('Order not found');
    return JSON.parse(orderData);
  },

  // ── Stats ──
  async getStats() {
    return {
      products: 500,
      customers: 500000,
      rating: 4.9
    };
  }
};

export default api;

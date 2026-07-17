/**
 * cart.js — Shopping cart manager (India Edition — ₹ INR)
 */

const CART_KEY = 'nextech_cart';
export const FREE_THRESHOLD = 499;   // ₹499 free delivery
export const SHIPPING_FEE   = 79;    // ₹79 standard delivery
export const GST_RATE        = 0.18; // 18% GST

export const Cart = {
  get() {
    try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
    catch { return []; }
  },

  save(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    Cart._dispatch();
  },

  add(product, quantity = 1) {
    const items = Cart.get();
    const existing = items.find(i => i.id === product.id);
    if (existing) {
      existing.quantity = Math.min(existing.quantity + quantity, product.stock || 99);
    } else {
      items.push({
        id: product.id,
        name: product.name,
        slug: product.slug,
        price: parseFloat(product.price),
        compare_price: product.compare_price ? parseFloat(product.compare_price) : null,
        image: product.image,
        category_name: product.category_name || '',
        stock: product.stock || 99,
        quantity,
      });
    }
    Cart.save(items);
  },

  updateQuantity(productId, quantity) {
    const items = Cart.get();
    const item = items.find(i => i.id === productId);
    if (!item) return;
    if (quantity <= 0) { Cart.remove(productId); return; }
    item.quantity = Math.min(quantity, item.stock || 99);
    Cart.save(items);
  },

  remove(productId) {
    Cart.save(Cart.get().filter(i => i.id !== productId));
  },

  clear() {
    localStorage.removeItem(CART_KEY);
    Cart._dispatch();
  },

  count()    { return Cart.get().reduce((s, i) => s + i.quantity, 0); },
  subtotal() { return Cart.get().reduce((s, i) => s + i.price * i.quantity, 0); },
  shipping() { const sub = Cart.subtotal(); return sub === 0 ? 0 : sub >= FREE_THRESHOLD ? 0 : SHIPPING_FEE; },
  tax()      { return Cart.subtotal() * GST_RATE; },
  total()    { return Cart.subtotal() + Cart.shipping() + Cart.tax(); },

  _dispatch() {
    window.dispatchEvent(new CustomEvent('cartUpdated', { detail: { count: Cart.count() } }));
  },

  toOrderItems() {
    return Cart.get().map(i => ({
      product_id: i.id,
      name: i.name,
      price: i.price,
      image: i.image,
      quantity: i.quantity,
    }));
  },
};

// ── Toast Notification ──
export function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const icons = { success: '✓', error: '✕', info: 'ℹ' };
  toast.innerHTML = `<span class="toast-icon">${icons[type] || icons.info}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('removing');
    toast.addEventListener('animationend', () => toast.remove());
  }, 3000);
}

// ── Update nav badge ──
export function updateCartBadge() {
  const count = Cart.count();
  document.querySelectorAll('.cart-badge').forEach(el => {
    el.textContent = count;
    el.style.display = count > 0 ? 'flex' : 'none';
  });
}

// ── Stars ──
export function renderStars(rating) {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(empty);
}

// ── Indian Rupee format: ₹1,09,999 ──
export function formatPrice(value) {
  const num = Math.round(parseFloat(value));
  return '₹' + num.toLocaleString('en-IN');
}

window.addEventListener('cartUpdated', updateCartBadge);
document.addEventListener('DOMContentLoaded', updateCartBadge);

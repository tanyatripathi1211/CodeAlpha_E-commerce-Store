/**
 * cart-page.js — Shopping cart page logic
 */
import { Cart, showToast, updateCartBadge, formatPrice, FREE_THRESHOLD, SHIPPING_FEE } from './cart.js';

function init() {
  setupNavbar();
  renderCart();
  setupEvents();

  window.addEventListener('cartUpdated', renderCart);
}

function setupNavbar() {
  window.addEventListener('scroll', () => {
    document.getElementById('navbar')?.classList.toggle('scrolled', window.scrollY > 50);
  });
}

function renderCart() {
  const items = Cart.get();
  const count = Cart.count();

  document.getElementById('cart-count-title').textContent =
    count > 0 ? `(${count} ${count === 1 ? 'item' : 'items'})` : '';

  if (items.length === 0) {
    document.getElementById('empty-cart').classList.remove('hidden');
    document.getElementById('cart-content').classList.add('hidden');
    return;
  }

  document.getElementById('empty-cart').classList.add('hidden');
  document.getElementById('cart-content').classList.remove('hidden');

  renderItems(items);
  renderSummary();
}

function renderItems(items) {
  document.getElementById('cart-items').innerHTML = items.map(item => `
    <article class="cart-item" data-id="${item.id}" aria-label="${item.name}">
      <div class="cart-item-image">
        <img src="${item.image}" alt="${item.name}" loading="lazy" />
      </div>
      <div class="cart-item-info">
        <div class="cart-item-category">${item.category_name}</div>
        <div class="cart-item-name">
          <a href="./product.html?slug=${item.slug}" style="color:inherit">${item.name}</a>
        </div>
        <div class="cart-item-price">${formatPrice(item.price)} each</div>
      </div>
      <div class="qty-stepper" aria-label="Quantity" role="group">
        <button class="qty-btn" data-action="minus" data-id="${item.id}" aria-label="Decrease quantity">−</button>
        <span class="qty-value" id="qty-${item.id}" aria-live="polite">${item.quantity}</span>
        <button class="qty-btn" data-action="plus" data-id="${item.id}" aria-label="Increase quantity">+</button>
      </div>
      <div class="cart-item-total" aria-label="Item total">${formatPrice(item.price * item.quantity)}</div>
      <button class="cart-item-remove" data-id="${item.id}" aria-label="Remove ${item.name} from cart">🗑</button>
    </article>
  `).join('');

  // Attach event handlers
  document.querySelectorAll('.qty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id);
      const item = Cart.get().find(i => i.id === id);
      if (!item) return;
      const delta = btn.dataset.action === 'plus' ? 1 : -1;
      Cart.updateQuantity(id, item.quantity + delta);
      updateCartBadge();
    });
  });

  document.querySelectorAll('.cart-item-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id);
      const item = Cart.get().find(i => i.id === id);
      Cart.remove(id);
      updateCartBadge();
      if (item) showToast(`${item.name} removed from cart`, 'info');
    });
  });
}

function renderSummary() {
  const subtotal = Cart.subtotal();
  const shipping = Cart.shipping();
  const tax = Cart.tax();
  const total = Cart.total();
  const count = Cart.count();

  document.getElementById('summary-count').textContent = count;
  document.getElementById('summary-subtotal').textContent = formatPrice(subtotal);
  document.getElementById('summary-shipping').textContent =
    shipping === 0 ? '🎉 Free!' : formatPrice(shipping);
  document.getElementById('summary-tax').textContent = formatPrice(tax);
  document.getElementById('summary-total').textContent = formatPrice(total);

  // Free shipping progress bar
  const remaining = Math.max(0, FREE_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_THRESHOLD) * 100);
  const barText = document.getElementById('shipping-bar-text');
  const progressFill = document.getElementById('shipping-progress');

  if (remaining > 0) {
    barText.innerHTML = `Add <strong>${formatPrice(remaining)}</strong> more for <strong style="color:var(--accent-green)">Free Shipping</strong>`;
  } else {
    barText.innerHTML = `🎉 You've unlocked <strong style="color:var(--accent-green)">Free Shipping!</strong>`;
  }
  progressFill.style.width = `${progress}%`;
}

function setupEvents() {
  document.getElementById('clear-cart-btn')?.addEventListener('click', () => {
    if (confirm('Clear your entire cart?')) {
      Cart.clear();
      updateCartBadge();
      showToast('Cart cleared', 'info');
    }
  });
}

init();

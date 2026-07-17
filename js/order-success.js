/**
 * order-success.js — Order confirmation page
 */
import api from './api.js';
import { formatPrice } from './cart.js';

async function init() {
  const orderNumber = new URLSearchParams(location.search).get('order');

  if (!orderNumber) {
    showError();
    return;
  }

  try {
    const order = await api.getOrder(orderNumber);
    renderOrder(order);
  } catch (e) {
    showError();
  }
}

function renderOrder(order) {
  document.getElementById('loading-state').classList.add('hidden');
  document.getElementById('success-state').classList.remove('hidden');

  document.getElementById('order-email').textContent = order.email;
  document.getElementById('order-number').textContent = order.order_number;

  const statusEl = document.getElementById('order-status');
  statusEl.textContent = order.status.charAt(0).toUpperCase() + order.status.slice(1);

  // Items
  document.getElementById('order-items').innerHTML = order.items.map(item => `
    <div style="display:flex;gap:12px;align-items:center;padding:12px 0;border-bottom:1px solid var(--border);">
      <div style="width:56px;height:56px;background:var(--bg-surface);border-radius:var(--radius);display:flex;align-items:center;justify-content:center;flex-shrink:0;padding:6px;overflow:hidden;">
        <img src="${item.product_image}" alt="${item.product_name}" style="max-height:44px;object-fit:contain;" loading="lazy" />
      </div>
      <div style="flex:1;">
        <div style="font-weight:600;font-size:.9rem;">${item.product_name}</div>
        <div style="font-size:.8rem;color:var(--text-muted);">
          ${formatPrice(item.price)} × ${item.quantity}
        </div>
      </div>
      <div style="font-weight:700;">${formatPrice(item.line_total)}</div>
    </div>
  `).join('');

  // Totals
  document.getElementById('order-subtotal').textContent = formatPrice(order.subtotal);
  document.getElementById('order-shipping').textContent =
    parseFloat(order.shipping) === 0 ? '🎉 Free' : formatPrice(order.shipping);
  document.getElementById('order-tax').textContent = formatPrice(order.tax);
  document.getElementById('order-total').textContent = formatPrice(order.total);

  // Address
  document.getElementById('shipping-address').innerHTML = `
    ${order.first_name} ${order.last_name}<br>
    ${order.address}<br>
    ${order.city}, ${order.state} ${order.zip_code}<br>
    ${order.country}
  `;
}

function showError() {
  document.getElementById('loading-state').classList.add('hidden');
  document.getElementById('error-state').classList.remove('hidden');
}

init();

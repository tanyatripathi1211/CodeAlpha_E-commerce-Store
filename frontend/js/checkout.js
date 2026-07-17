/**
 * checkout.js — Indian Checkout page logic
 */
import api from './api.js';
import { Cart, showToast, formatPrice } from './cart.js';

function init() {
  setupNavbar();
  setupPaymentToggle();

  const items = Cart.get();
  if (items.length === 0) {
    document.getElementById('empty-redirect').classList.remove('hidden');
    return;
  }

  document.getElementById('checkout-content').classList.remove('hidden');
  renderOrderPreview();
  setupCardFormatting();

  document.getElementById('place-order-btn').addEventListener('click', placeOrder);
}

function setupNavbar() {
  window.addEventListener('scroll', () => {
    document.getElementById('navbar')?.classList.toggle('scrolled', window.scrollY > 60);
  });
}

// ── Payment method toggle ──
function setupPaymentToggle() {
  const options = document.querySelectorAll('.cod-option');
  options.forEach(lbl => {
    const radio = lbl.querySelector('input[type="radio"]');
    if (!radio) return;
    lbl.addEventListener('click', () => {
      options.forEach(o => o.classList.remove('selected'));
      lbl.classList.add('selected');
      // Show/hide card or UPI details
      const cardDiv = document.getElementById('card-details');
      const upiDiv  = document.getElementById('upi-details');
      if (cardDiv) cardDiv.classList.toggle('hidden', radio.value !== 'card');
      if (upiDiv)  upiDiv.style.display = radio.value === 'card' ? 'none' : '';
    });
  });
}

function renderOrderPreview() {
  const items = Cart.get();

  document.getElementById('order-items-preview').innerHTML = items.map(item => `
    <div style="display:flex;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid var(--border);">
      <div style="width:56px;height:56px;background:var(--bg-surface);border-radius:var(--radius);display:flex;align-items:center;justify-content:center;flex-shrink:0;overflow:hidden;padding:6px;">
        <img src="${item.image}" alt="${item.name}" style="max-height:44px;object-fit:contain;" loading="lazy"/>
      </div>
      <div style="flex:1;min-width:0;">
        <div style="font-size:.85rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${item.name}</div>
        <div style="font-size:.8rem;color:var(--text-muted)">Qty: ${item.quantity}</div>
      </div>
      <div style="font-weight:700;font-size:.9rem;flex-shrink:0;">${formatPrice(item.price * item.quantity)}</div>
    </div>
  `).join('');

  const sub    = Cart.subtotal();
  const ship   = Cart.shipping();
  const tax    = Cart.tax();
  const total  = Cart.total();

  document.getElementById('co-subtotal').textContent = formatPrice(sub);
  document.getElementById('co-shipping').textContent = ship === 0 ? '🎉 Free' : formatPrice(ship);
  document.getElementById('co-tax').textContent = formatPrice(tax);
  document.getElementById('co-total').textContent = formatPrice(total);
}

// ── Form validation (Indian rules) ──
function validateForm() {
  const fields = [
    { id: 'first-name', errId: 'err-first-name', check: v => v.trim().length >= 2 },
    { id: 'last-name',  errId: 'err-last-name',  check: v => v.trim().length >= 2 },
    { id: 'email',      errId: 'err-email',       check: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) },
    { id: 'phone',      errId: 'err-phone',       check: v => /^[6-9]\d{9}$/.test(v.replace(/\s/g, '')) },
    { id: 'address',    errId: 'err-address',     check: v => v.trim().length >= 10 },
    { id: 'city',       errId: 'err-city',        check: v => v.trim().length >= 2 },
    { id: 'state',      errId: 'err-state',       check: v => v.trim().length >= 2 },
    { id: 'zip',        errId: 'err-zip',         check: v => /^[1-9][0-9]{5}$/.test(v.trim()) },
  ];

  let valid = true;
  fields.forEach(({ id, errId, check }) => {
    const input = document.getElementById(id);
    const err   = document.getElementById(errId);
    const ok    = check(input?.value || '');
    input?.classList.toggle('error', !ok);
    err?.classList.toggle('visible', !ok);
    if (!ok) valid = false;
  });
  return valid;
}

// ── Place order ──
async function placeOrder() {
  if (!validateForm()) {
    showToast('Please fill in all required fields correctly.', 'error');
    document.querySelector('.form-control.error')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  const btn     = document.getElementById('place-order-btn');
  const loading = document.getElementById('order-loading');
  btn.classList.add('hidden');
  loading.classList.remove('hidden');

  // Determine payment method label
  const payMethod = document.querySelector('input[name="payment"]:checked')?.value || 'upi';
  const payLabels = { upi: 'UPI', card: 'Card', cod: 'Cash on Delivery' };

  const orderData = {
    first_name: document.getElementById('first-name').value.trim(),
    last_name:  document.getElementById('last-name').value.trim(),
    email:      document.getElementById('email').value.trim(),
    phone:      '+91' + document.getElementById('phone').value.trim(),
    address:    document.getElementById('address').value.trim(),
    city:       document.getElementById('city').value.trim(),
    state:      document.getElementById('state').value,
    zip_code:   document.getElementById('zip').value.trim(),
    country:    document.getElementById('country').value || 'India',
    notes:      (document.getElementById('notes').value.trim() || '') + (payMethod ? ` | Payment: ${payLabels[payMethod]}` : ''),
    items:      Cart.toOrderItems(),
  };

  try {
    const order = await api.createOrder(orderData);
    Cart.clear();
    window.location.href = `/order-success.html?order=${order.order_number}`;
  } catch (e) {
    loading.classList.add('hidden');
    btn.classList.remove('hidden');
    showToast('Failed to place order. Please try again.', 'error');
    console.error(e);
  }
}

// ── Card / UPI field formatting ──
function setupCardFormatting() {
  document.getElementById('card-number')?.addEventListener('input', (e) => {
    let v = e.target.value.replace(/\D/g, '').slice(0, 16);
    e.target.value = v.replace(/(.{4})/g, '$1 ').trim();
  });
  document.getElementById('card-expiry')?.addEventListener('input', (e) => {
    let v = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (v.length >= 3) v = v.slice(0, 2) + ' / ' + v.slice(2);
    e.target.value = v;
  });
  // PIN code: digits only
  document.getElementById('zip')?.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
  });
  // Phone: digits only
  document.getElementById('phone')?.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
  });
}

init();

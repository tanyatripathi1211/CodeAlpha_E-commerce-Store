/**
 * product-detail.js — Product detail page logic
 */
import api from './api.js';
import { Cart, showToast, updateCartBadge, renderStars, formatPrice } from './cart.js';

let product = null;
let quantity = 1;

async function init() {
  setupNavbar();

  const slug = new URLSearchParams(location.search).get('slug');
  if (!slug) {
    showError();
    return;
  }

  try {
    product = await api.getProduct(slug);
    renderProduct(product);
    loadRelated(slug);
  } catch (e) {
    showError();
  }
}

function setupNavbar() {
  window.addEventListener('scroll', () => {
    document.getElementById('navbar')?.classList.toggle('scrolled', window.scrollY > 50);
  });
}

function renderProduct(p) {
  // Hide loading, show detail
  document.getElementById('loading-state').classList.add('hidden');
  document.getElementById('product-detail').classList.remove('hidden');

  // SEO
  document.getElementById('page-title').textContent = `${p.name} — Tripathi Store`;
  document.getElementById('page-description').setAttribute('content', p.description.slice(0, 160));

  // Breadcrumb
  document.getElementById('breadcrumb-category').textContent = p.category?.name || 'Products';
  document.getElementById('breadcrumb-product').textContent = p.name;

  // Image
  const img = document.getElementById('product-main-image');
  img.src = p.image;
  img.alt = p.name;

  // Info
  document.getElementById('detail-category').textContent = p.category?.name || '';
  document.getElementById('detail-name').textContent = p.name;

  const stars = document.getElementById('detail-stars');
  stars.textContent = renderStars(p.rating);
  stars.setAttribute('aria-label', `${p.rating} out of 5 stars`);
  document.getElementById('detail-review-count').textContent = `${p.rating} (${p.review_count.toLocaleString()} reviews)`;

  const stockBadge = document.getElementById('detail-stock-badge');
  if (p.in_stock) {
    stockBadge.textContent = `✓ In Stock (${p.stock})`;
    stockBadge.style.cssText = 'background:var(--accent-green-light);color:var(--accent-green);font-size:.8rem;font-weight:600;padding:3px 10px;border-radius:var(--radius-full)';
  } else {
    stockBadge.textContent = '✕ Out of Stock';
    stockBadge.style.cssText = 'background:var(--accent-red-light);color:var(--accent-red);font-size:.8rem;font-weight:600;padding:3px 10px;border-radius:var(--radius-full)';
  }

  document.getElementById('detail-price').textContent = formatPrice(p.price);

  if (p.compare_price) {
    const compare = document.getElementById('detail-compare');
    compare.textContent = formatPrice(p.compare_price);
    compare.style.display = 'inline';
    if (p.discount_percent) {
      const savings = document.getElementById('detail-savings');
      const saved = (parseFloat(p.compare_price) - parseFloat(p.price)).toFixed(2);
      savings.textContent = `Save $${saved} (${p.discount_percent}% off)`;
      savings.style.display = 'inline-flex';
    }
  }

  // Description
  document.getElementById('detail-description').textContent = p.description;

  // Specs
  const specsList = document.getElementById('specs-list');
  const lines = (p.specs || '').split('\n').filter(Boolean);
  specsList.innerHTML = lines.map(line =>
    `<li>${line.replace(/^[•\-]\s*/, '')}</li>`
  ).join('');

  // Reviews (mock)
  renderReviews(p);

  // Disable add-to-cart if OOS
  const addBtn = document.getElementById('btn-add-cart');
  if (!p.in_stock) {
    addBtn.disabled = true;
    addBtn.textContent = 'Out of Stock';
  }
}

function renderReviews(p) {
  const mockReviews = [
    { name: 'Alex M.', rating: 5, date: '2025-03-10', text: 'Absolutely incredible quality. Exceeded every expectation. Worth every penny.' },
    { name: 'Sarah K.', rating: 5, date: '2025-02-28', text: 'Arrived fast, packaging was pristine. The product itself is stunning.' },
    { name: 'James R.', rating: 4, date: '2025-02-15', text: 'Excellent product overall. Minor learning curve but totally worth it.' },
  ];

  document.getElementById('reviews-content').innerHTML = `
    <div style="display:flex;flex-direction:column;gap:20px;">
      ${mockReviews.map(r => `
        <div style="padding:20px;background:var(--bg-surface);border-radius:var(--radius);border:1px solid var(--border);">
          <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
            <strong>${r.name}</strong>
            <span style="font-size:.8rem;color:var(--text-muted)">${r.date}</span>
          </div>
          <div style="color:var(--accent-gold);margin-bottom:8px;">★★★★${r.rating === 5 ? '★' : '☆'}</div>
          <p style="font-size:.9rem;line-height:1.6">${r.text}</p>
        </div>
      `).join('')}
    </div>
  `;
}

function showError() {
  document.getElementById('loading-state').classList.add('hidden');
  document.getElementById('error-state').classList.remove('hidden');
}

// ── Tabs ──
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');
    document.getElementById(`tab-${btn.dataset.tab}`)?.classList.add('active');
  });
});

// ── Quantity ──
document.getElementById('qty-minus')?.addEventListener('click', () => {
  if (quantity > 1) {
    quantity--;
    document.getElementById('qty-value').textContent = quantity;
  }
});
document.getElementById('qty-plus')?.addEventListener('click', () => {
  const max = product?.stock || 99;
  if (quantity < max) {
    quantity++;
    document.getElementById('qty-value').textContent = quantity;
  }
});

// ── Add to Cart ──
document.getElementById('btn-add-cart')?.addEventListener('click', () => {
  if (!product) return;
  Cart.add(product, quantity);
  showToast(`${product.name} added to cart!`, 'success');
  updateCartBadge();

  const btn = document.getElementById('btn-add-cart');
  btn.innerHTML = '✓ Added to Cart!';
  btn.style.background = 'var(--accent-green)';
  setTimeout(() => {
    btn.innerHTML = '🛒 Add to Cart';
    btn.style.background = '';
  }, 2000);
});

// ── Buy Now ──
document.getElementById('btn-buy-now')?.addEventListener('click', (e) => {
  if (!product) return;
  Cart.add(product, quantity);
  updateCartBadge();
});

// ── Related Products ──
async function loadRelated(slug) {
  try {
    const items = await api.getRelatedProducts(slug);
    if (!items.length) {
      document.getElementById('related-section').style.display = 'none';
      return;
    }

    const { renderStars, formatPrice } = await import('./cart.js');
    document.getElementById('related-grid').innerHTML = items.map(p => `
      <article class="product-card" aria-label="${p.name}">
        <div class="card-image">
          <img src="${p.image}" alt="${p.name}" loading="lazy" />
        </div>
        <div class="card-body">
          <div class="card-category">${p.category_name || ''}</div>
          <h3 class="card-name">${p.name}</h3>
          <div class="card-price">
            <span class="price-current">${formatPrice(p.price)}</span>
            ${p.compare_price ? `<span class="price-compare">${formatPrice(p.compare_price)}</span>` : ''}
          </div>
          <a href="./product.html?slug=${p.slug}" class="btn-add-cart" style="text-align:center;display:flex;justify-content:center;">View Product</a>
        </div>
      </article>
    `).join('');
  } catch {
    document.getElementById('related-section').style.display = 'none';
  }
}

init();

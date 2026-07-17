/**
 * products.js — Home page: fetch & render product listing
 */
import api from './api.js';
import { Cart, showToast, updateCartBadge, renderStars, formatPrice } from './cart.js';

// ── State ──
let allProducts = [];
let categories = [];
let activeCategory = 'all';
let searchQuery = '';
let sortOrder = '-created_at';

// ── DOM ──
const grid = document.getElementById('products-grid');
const emptyState = document.getElementById('empty-state');
const pills = document.getElementById('category-pills');
const sortSelect = document.getElementById('sort-select');
const navSearch = document.getElementById('nav-search-input');
const clearBtn = document.getElementById('clear-search-btn');
const statProducts = document.getElementById('stat-products');

// ── Init ──
async function init() {
  setupNavbar();
  await Promise.all([loadCategories(), loadProducts()]);
  handleURLParams();
}

function setupNavbar() {
  window.addEventListener('scroll', () => {
    document.getElementById('navbar')?.classList.toggle('scrolled', window.scrollY > 50);
  });
}

// ── Load categories ──
async function loadCategories() {
  try {
    categories = await api.getCategories();
    renderCategoryPills();
  } catch (e) {
    console.error('Failed to load categories', e);
  }
}

function renderCategoryPills() {
  // Clear existing dynamic pills
  pills.querySelectorAll('[data-category]:not([data-category="all"])').forEach(el => el.remove());

  categories.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'pill';
    btn.dataset.category = cat.slug;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', 'false');
    btn.innerHTML = `${cat.icon} ${cat.name} <span style="opacity:.6;font-size:.75rem">(${cat.product_count})</span>`;
    btn.id = `pill-${cat.slug}`;
    btn.addEventListener('click', () => setCategory(cat.slug));
    pills.appendChild(btn);
  });
}

function setCategory(slug) {
  activeCategory = slug;
  pills.querySelectorAll('.pill').forEach(p => {
    const isActive = p.dataset.category === slug;
    p.classList.toggle('active', isActive);
    p.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });
  renderProducts();
}

// ── Load products ──
async function loadProducts() {
  showSkeletons();
  try {
    const data = await api.getProducts({ ordering: sortOrder });
    allProducts = data.results || data;
    if (statProducts) statProducts.textContent = `${allProducts.length}+`;
    renderProducts();
  } catch (e) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">⚠️</div><h3 class="empty-title">Connection Error</h3><p class="empty-text">Make sure the Django server is running on port 8000.</p><code style="font-size:.8rem;color:var(--text-muted)">cd backend && python3 manage.py runserver</code></div>`;
    console.error(e);
  }
}

// ── Filter & render ──
function renderProducts() {
  let filtered = [...allProducts];

  if (activeCategory !== 'all') {
    filtered = filtered.filter(p => {
      const catName = (p.category_name || '').toLowerCase();
      return catName === activeCategory || catName.replace(/\s+/g, '-') === activeCategory;
    });
  }

  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(p =>
      p.name.toLowerCase().includes(q) ||
      (p.category_name || '').toLowerCase().includes(q)
    );
  }

  // Sort
  if (sortOrder === 'price') filtered.sort((a, b) => a.price - b.price);
  else if (sortOrder === '-price') filtered.sort((a, b) => b.price - a.price);
  else if (sortOrder === '-rating') filtered.sort((a, b) => b.rating - a.rating);
  else filtered.sort((a, b) => b.id - a.id);

  if (filtered.length === 0) {
    grid.innerHTML = '';
    emptyState?.classList.remove('hidden');
  } else {
    emptyState?.classList.add('hidden');
    grid.innerHTML = filtered.map(renderCard).join('');
    attachCardHandlers();
  }
}

function renderCard(product) {
  const discount = product.discount_percent;
  const badgeClass = {
    'Sale': 'badge-sale',
    'New': 'badge-new',
    'Best Seller': 'badge-bestseller',
    'Pro': 'badge-pro',
  }[product.badge] || 'badge-new';

  return `
    <article class="product-card" data-id="${product.id}" aria-label="${product.name}">
      <div class="card-image">
        ${product.badge ? `<span class="card-badge ${badgeClass}">${product.badge}</span>` : ''}
        <button class="card-wishlist" aria-label="Add to wishlist" data-wish="${product.id}">♡</button>
        <img src="${product.image}" alt="${product.name}" loading="lazy" width="175" height="175" />
      </div>
      <div class="card-body">
        <div class="card-category">${product.category_name || ''}</div>
        <h3 class="card-name">${product.name}</h3>
        <div class="card-rating">
          <span class="stars" aria-label="${product.rating} stars">${renderStars(product.rating)}</span>
          <span class="rating-text">${product.rating} (${product.review_count.toLocaleString()})</span>
        </div>
        <div class="card-price">
          <span class="price-current">${formatPrice(product.price)}</span>
          ${product.compare_price ? `<span class="price-compare">${formatPrice(product.compare_price)}</span>` : ''}
          ${discount ? `<span class="price-discount">-${discount}%</span>` : ''}
        </div>
        <div class="card-actions">
          <button class="btn-add-cart" data-id="${product.id}" aria-label="Add ${product.name} to cart">
            🛒 Add to Cart
          </button>
          <a href="./product.html?slug=${product.slug}" class="btn-view" aria-label="View ${product.name} details">
            Details
          </a>
        </div>
      </div>
    </article>
  `;
}

function showSkeletons() {
  grid.innerHTML = Array(8).fill(`
    <div class="skeleton-card" aria-hidden="true">
      <div class="skeleton skeleton-image"></div>
      <div class="skeleton-body">
        <div class="skeleton skeleton-line short"></div>
        <div class="skeleton skeleton-line medium"></div>
        <div class="skeleton skeleton-line"></div>
        <div class="skeleton skeleton-line short" style="margin-top:16px;height:36px;border-radius:8px;"></div>
      </div>
    </div>
  `).join('');
}

// ── Card event handlers ──
function attachCardHandlers() {
  grid.querySelectorAll('.btn-add-cart').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      const id = parseInt(btn.dataset.id);
      const product = allProducts.find(p => p.id === id);
      if (!product) return;

      btn.classList.add('adding');
      btn.textContent = '✓ Added!';
      Cart.add(product);
      showToast(`${product.name} added to cart!`, 'success');
      updateCartBadge();

      setTimeout(() => {
        btn.classList.remove('adding');
        btn.innerHTML = '🛒 Add to Cart';
      }, 1500);
    });
  });

  grid.querySelectorAll('.card-wishlist').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.textContent = btn.textContent === '♡' ? '♥' : '♡';
      btn.style.color = btn.textContent === '♥' ? 'var(--accent-red)' : '';
    });
  });
}

// ── Sort ──
sortSelect?.addEventListener('change', () => {
  sortOrder = sortSelect.value;
  renderProducts();
});

// ── Search ──
navSearch?.addEventListener('input', () => {
  searchQuery = navSearch.value.trim();
  renderProducts();
});

// ── Clear ──
clearBtn?.addEventListener('click', () => {
  searchQuery = '';
  navSearch && (navSearch.value = '');
  setCategory('all');
});

// ── URL params (e.g., ?category=audio) ──
function handleURLParams() {
  const params = new URLSearchParams(location.search);
  const cat = params.get('category');
  if (cat) setCategory(cat);
}

init();

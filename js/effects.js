/**
 * effects.js — Scroll animations, 3D effects & Indian UX enhancements
 * Imports on every page — handles parallax, reveal, card tilt, particles
 */

// ═══════════════════════════════════════════════
// 1. SCROLL PROGRESS BAR
// ═══════════════════════════════════════════════
function initScrollProgress() {
  const bar = document.getElementById('scroll-progress');
  if (!bar) return;
  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    bar.style.width = `${pct}%`;
  }, { passive: true });
}

// ═══════════════════════════════════════════════
// 2. INTERSECTION OBSERVER — SCROLL REVEAL
// ═══════════════════════════════════════════════
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

function initReveal() {
  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
}

// ═══════════════════════════════════════════════
// 3. 3D CARD TILT EFFECT
// ═══════════════════════════════════════════════
function initCardTilt(card) {
  if (card.dataset.tiltInit) return;
  card.dataset.tiltInit = 'true';

  card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;  // -0.5 to 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5;

    card.style.transition = 'transform 0.08s ease, box-shadow 0.08s ease';
    card.style.transform = `
      perspective(900px)
      rotateX(${(-y * 10).toFixed(2)}deg)
      rotateY(${(x * 10).toFixed(2)}deg)
      translateY(-6px)
      scale(1.015)
    `;
    card.style.boxShadow = `
      ${(x * -18).toFixed(0)}px ${(y * -18).toFixed(0)}px 40px rgba(0,102,204,0.18),
      ${(x * 6).toFixed(0)}px ${(y * 6).toFixed(0)}px 12px rgba(0,0,0,0.06)
    `;

    // Specular highlight on image
    const img = card.querySelector('.card-image');
    if (img) {
      img.style.background = `radial-gradient(circle at ${(x + 0.5) * 100}% ${(y + 0.5) * 100}%, rgba(255,255,255,0.18), var(--bg-surface) 60%)`;
    }
  });

  card.addEventListener('mouseleave', () => {
    card.style.transition = 'transform 0.6s cubic-bezier(0.23,1,0.32,1), box-shadow 0.6s ease';
    card.style.transform = '';
    card.style.boxShadow = '';
    const img = card.querySelector('.card-image');
    if (img) img.style.background = '';
  });
}

// Watch for dynamically added cards (products loaded async from API)
const cardMO = new MutationObserver(() => {
  document.querySelectorAll('.product-card:not([data-tilt-init])').forEach(initCardTilt);
});

function initAllCards() {
  document.querySelectorAll('.product-card').forEach(initCardTilt);
  const grid = document.getElementById('products-grid') || document.getElementById('related-grid');
  if (grid) cardMO.observe(grid, { childList: true });
}

// ═══════════════════════════════════════════════
// 4. PARALLAX HERO IMAGE
// ═══════════════════════════════════════════════
function initParallax() {
  const heroImg = document.getElementById('hero-product-img');
  const orbs = document.querySelectorAll('.hero-3d-orb');
  if (!heroImg && !orbs.length) return;

  window.addEventListener('scroll', () => {
    const s = window.scrollY;
    if (heroImg) {
      heroImg.style.transform = `translateY(${s * 0.1}px) scale(1.02)`;
    }
    orbs.forEach((orb, i) => {
      orb.style.transform = `translateY(${s * (0.06 + i * 0.03)}px)`;
    });
  }, { passive: true });
}

// ═══════════════════════════════════════════════
// 5. ANIMATED COUNTERS
// ═══════════════════════════════════════════════
function initCounters() {
  const counters = document.querySelectorAll('[data-counter]');
  counters.forEach(el => {
    const target = parseFloat(el.dataset.counter);
    const suffix = el.dataset.suffix || '';
    const prefix = el.dataset.prefix || '';
    const duration = 2200;

    const counterObs = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      counterObs.unobserve(el);
      let startTime = null;
      const animate = ts => {
        if (!startTime) startTime = ts;
        const p = Math.min((ts - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3); // ease-out cubic
        const val = Math.floor(eased * target);
        el.textContent = `${prefix}${val.toLocaleString('en-IN')}${suffix}`;
        if (p < 1) requestAnimationFrame(animate);
      };
      requestAnimationFrame(animate);
    }, { threshold: 0.6 });

    counterObs.observe(el);
  });
}

// ═══════════════════════════════════════════════
// 6. STAGGERED PRODUCT GRID ENTRANCE
// ═══════════════════════════════════════════════
function initProductGridEntrance() {
  const gridObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const cards = entry.target.querySelectorAll('.product-card');
      cards.forEach((card, i) => {
        setTimeout(() => {
          card.style.opacity = '1';
          card.style.transform = 'translateY(0) scale(1)';
        }, i * 70);
      });
      gridObs.unobserve(entry.target);
    });
  }, { threshold: 0.05 });

  const initGridAnim = (grid) => {
    const cards = grid.querySelectorAll('.product-card');
    cards.forEach(card => {
      if (!card.style.opacity || card.style.opacity === '1') {
        card.style.opacity = '0';
        card.style.transform = 'translateY(28px) scale(0.97)';
        card.style.transition = 'opacity 0.5s ease, transform 0.55s cubic-bezier(0.16,1,0.3,1)';
      }
    });
    gridObs.observe(grid);
  };

  document.querySelectorAll('.products-grid').forEach(grid => {
    // Watch for dynamic content
    const mo = new MutationObserver(() => initGridAnim(grid));
    mo.observe(grid, { childList: true });
  });
}

// ═══════════════════════════════════════════════
// 7. FLOATING PARTICLES IN HERO
// ═══════════════════════════════════════════════
function initHeroParticles() {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  // Saffron + blue particles for Indian feel
  const palette = [
    'rgba(96,180,255,0.35)',
    'rgba(255,153,51,0.3)',
    'rgba(255,255,255,0.18)',
    'rgba(19,136,8,0.2)',
  ];
  for (let i = 0; i < 10; i++) {
    const p = document.createElement('div');
    const sz = Math.random() * 14 + 4;
    p.className = 'hero-particle';
    p.style.cssText = `
      width:${sz}px; height:${sz}px;
      background:${palette[i % palette.length]};
      left:${Math.random() * 90}%;
      top:${Math.random() * 75 + 10}%;
      --duration:${(Math.random() * 4 + 3).toFixed(1)}s;
      --delay:${(Math.random() * 4).toFixed(1)}s;
    `;
    hero.appendChild(p);
  }
}

// ═══════════════════════════════════════════════
// 8. HERO 3D FLOAT CARD (badge overlay in hero)
// ═══════════════════════════════════════════════
function initHero3DCard() {
  const hero = document.querySelector('.hero');
  const heroImg = document.querySelector('.hero-image');
  if (!heroImg) return;

  // Add a floating glassmorphism info card next to the hero product image
  const card = document.createElement('div');
  card.className = 'hero-float-card reveal';
  card.innerHTML = `
    <div class="hero-float-icon">🏆</div>
    <div>
      <div style="font-weight:700;font-size:.85rem;color:white;">Best Seller</div>
      <div style="font-size:.75rem;color:rgba(255,255,255,.7);">4.8★ · 1,247 reviews</div>
    </div>
  `;
  heroImg.appendChild(card);

  // Deal badge
  const deal = document.createElement('div');
  deal.className = 'hero-deal-badge';
  deal.innerHTML = `<span style="font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.5px;">Today's Deal</span><br><span style="font-size:1.1rem;font-weight:800;">Up to 30% Off</span>`;
  heroImg.appendChild(deal);
}

// ═══════════════════════════════════════════════
// 9. SMOOTH SCROLL for anchor links
// ═══════════════════════════════════════════════
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

// ═══════════════════════════════════════════════
// 10. SECTION HEADER 3D PERSPECTIVE ON SCROLL
// ═══════════════════════════════════════════════
function initSectionDepth() {
  const sectionHeaders = document.querySelectorAll('.section-header');
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.style.animation = 'sectionEntry 0.7s cubic-bezier(0.16,1,0.3,1) forwards';
        obs.unobserve(e.target);
      }
    });
  }, { threshold: 0.3 });
  sectionHeaders.forEach(h => obs.observe(h));
}

// ═══════════════════════════════════════════════
// INIT ALL
// ═══════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  initScrollProgress();
  initReveal();
  initParallax();
  initCounters();
  initHeroParticles();
  initHero3DCard();
  initSmoothScroll();
  initSectionDepth();
  initProductGridEntrance();

  // Card tilt — init immediately for static cards, also watch for dynamic
  setTimeout(initAllCards, 300);
});

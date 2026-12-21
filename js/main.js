(() => {
  const loadClientReviewLayer = () => {
    if (!document.getElementById('clientReviewStyles')) {
      const stylesheet = document.createElement('link');
      stylesheet.id = 'clientReviewStyles';
      stylesheet.rel = 'stylesheet';
      stylesheet.href = 'css/client-review.css?v=15';
      document.head.appendChild(stylesheet);
    }

    if (!document.getElementById('clientReviewScript')) {
      const script = document.createElement('script');
      script.id = 'clientReviewScript';
      script.src = 'js/client-review.js?v=4';
      script.defer = true;
      document.head.appendChild(script);
    }
  };

  if (document.head) loadClientReviewLayer();
  else document.addEventListener('DOMContentLoaded', loadClientReviewLayer, { once: true });
})();

/**
 * main.js — Shared UI logic for For You Skin Bar
 * Handles mobile menu, nav effects, scroll reveal, newsletter, and global event delegation
 */
document.addEventListener('DOMContentLoaded', () => {

  // ── Mobile Menu Drawer ──
  const mobileMenuDrawer = document.getElementById('mobileMenuDrawer');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const closeMobileMenuBtn = document.getElementById('closeMobileMenuBtn');
  const cartOverlay = document.getElementById('cartOverlay');

  function openMobileMenu() {
    if (mobileMenuDrawer) mobileMenuDrawer.classList.add('open');
    if (cartOverlay) cartOverlay.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeMobileMenu() {
    if (mobileMenuDrawer) mobileMenuDrawer.classList.remove('open');
    // Only hide overlay if cart drawer is also closed
    const cartDrawer = document.getElementById('cartDrawer');
    if (cartOverlay && (!cartDrawer || !cartDrawer.classList.contains('open'))) {
      cartOverlay.classList.add('hidden');
    }
    document.body.style.overflow = '';
  }

  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener('click', openMobileMenu);
  }
  if (closeMobileMenuBtn) {
    closeMobileMenuBtn.addEventListener('click', closeMobileMenu);
  }

  // Overlay click closes both mobile menu and cart
  if (cartOverlay) {
    cartOverlay.addEventListener('click', () => {
      closeMobileMenu();
      if (window.cartManager) window.cartManager.closeDrawer();
    });
  }

  // ── Nav Glass Effect on Scroll ──
  const nav = document.querySelector('.glass-nav');
  if (nav) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 20) {
        nav.classList.add('shadow-md');
      } else {
        nav.classList.remove('shadow-md');
      }
    }, { passive: true });
  }

  // ── Safe Scroll Reveal Animation ──
  // This animation system does not rewrite page structure or move images/forms.
  // It only adds lightweight classes and reveals content as it enters the viewport.
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const supportsObserver = 'IntersectionObserver' in window;

  function isSafeAnimationTarget(el) {
    return el &&
      !el.closest('#cartDrawer') &&
      !el.closest('#mobileMenuDrawer') &&
      !el.closest('script') &&
      !el.closest('style');
  }

  // Check if an element is currently in the viewport (with the same margin as the observer)
  function isElementInViewport(el) {
    const rect = el.getBoundingClientRect();
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
    const bottomMargin = viewportHeight * 0.08; // matches rootMargin: '0px 0px -8% 0px'
    return rect.top < (viewportHeight - bottomMargin) && rect.bottom > 0 && rect.height > 0;
  }

  // Observe an element and immediately reveal it if it's already in the viewport.
  // This prevents the race condition where dynamically inserted content stays invisible
  // because the IntersectionObserver's async initial check doesn't fire reliably.
  function observeAndRevealIfVisible(el) {
    scrollObserver.observe(el);
    // Fallback: after a frame, check if the element is already in the viewport
    requestAnimationFrame(() => {
      if (!el.classList.contains('revealed') && isElementInViewport(el)) {
        el.classList.add('revealed');
        scrollObserver.unobserve(el);
      }
    });
  }

  function prepareScrollAnimations(root = document) {
    if (prefersReducedMotion) return;

    const panels = root.querySelectorAll ? root.querySelectorAll('main section, main > div') : [];
    panels.forEach((el) => {
      if (!isSafeAnimationTarget(el)) return;
      if (!el.classList.contains('scroll-reveal') && !el.classList.contains('reveal-panel')) {
        el.classList.add('scroll-reveal');
      }
      observeAndRevealIfVisible(el);
    });

    const cardSelectors = [
      '.product-card',
      '.value-card',
      '.ingredient-card-about',
      '.ingredient-card',
      '.trust-item',
      '.faq-item',
      '.reward-card',
      '.blog-card',
      '#blogPreview > a',
      '#shopGrid > *',
      '#productGrid > *'
    ].join(',');

    const cards = root.querySelectorAll ? root.querySelectorAll(cardSelectors) : [];
    cards.forEach((el) => {
      if (!isSafeAnimationTarget(el)) return;
      el.classList.add('reveal-card');
      const siblings = Array.from(el.parentElement ? el.parentElement.children : []);
      const index = Math.max(0, siblings.indexOf(el));
      el.style.setProperty('--reveal-delay', `${Math.min(index * 70, 420)}ms`);
      observeAndRevealIfVisible(el);
    });
  }

  const scrollObserver = supportsObserver
    ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            scrollObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.06, rootMargin: '0px 0px -8% 0px' })
    : null;

  if (prefersReducedMotion || !supportsObserver) {
    document.querySelectorAll('.scroll-reveal, .reveal-card, .reveal-panel').forEach((el) => {
      el.classList.add('revealed');
    });
  } else {
    document.body.classList.add('animations-ready');
    prepareScrollAnimations(document);

    const mainEl = document.querySelector('main');
    if (mainEl && 'MutationObserver' in window) {
      const mutationObserver = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === 1) {
              prepareScrollAnimations(node);
              if (node.parentElement) prepareScrollAnimations(node.parentElement);
            }
          });
        });
      });
      mutationObserver.observe(mainEl, { childList: true, subtree: true });
    }
  }

  // ── Newsletter Form ──
  const newsletterForm = document.getElementById('newsletterForm');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = newsletterForm.querySelector('input[type="email"]');
      const email = input.value.trim().toLowerCase();
      if (email) {
        const btn = newsletterForm.querySelector('button');
        const originalText = btn.innerHTML;
        btn.disabled = true;
        try {
          if (window.trackEvent) window.trackEvent('newsletter_signup', { email });
          window.ForyouAnalytics?.generateLead('newsletter');
          const response = await fetch('/api/newsletter/subscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, source: 'footer' })
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(result.error || 'Newsletter signup could not be saved.');
          btn.innerHTML = 'Done';
          btn.classList.add('bg-green-600');
          input.value = '';
        } catch (error) {
          console.warn(error.message);
          btn.innerHTML = 'Retry';
          btn.classList.add('bg-red-700');
        } finally {
          setTimeout(() => {
            btn.innerHTML = originalText;
            btn.classList.remove('bg-green-600', 'bg-red-700');
            btn.disabled = false;
          }, 2000);
        }
      }
    });
  }

  // ── Global Add to Cart (Event Delegation) ──
  document.addEventListener('click', async (e) => {
    const addBtn = e.target.closest('[data-add-to-cart]');
    if (addBtn && window.cartManager) {
      if (window.loadProductsData) await window.loadProductsData();
      if (window.productsData) {
        const id = String(addBtn.dataset.addToCart);
        const product = window.productsData.find(p => String(p.id) === id);
        if (product) {
          window.cartManager.addItem(product);
          // Button feedback
          addBtn.style.transform = 'scale(0.95)';
          setTimeout(() => addBtn.style.transform = '', 200);
        }
      }
    }
  });

  // ── Highlight active nav link ──
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.glass-nav a, #mobileMenuDrawer a').forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPage) {
      link.classList.add('text-amber-800');
      link.classList.remove('text-stone-700');
    }
  });

});

// ── Global Helper Functions ──
window.showGlow = function(el) {
  el.style.transform = 'scale(0.95)';
  setTimeout(() => el.style.transform = '', 200);
};

window.handleAddToCart = async function(id, btnElement) {
  if (window.cartManager) {
    if (window.loadProductsData) await window.loadProductsData();
    if (window.productsData) {
      const product = window.productsData.find(p => String(p.id) === String(id));
      if (product) {
        window.cartManager.addItem(product);
        if (btnElement) window.showGlow(btnElement);
      }
    }
  }
};

// Open WhatsApp with a custom message
window.openWhatsApp = function(message) {
  window.ForyouAnalytics?.whatsappClick(window.location.pathname);
  const url = `https://wa.me/18763094374?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank');
};

// The merchant's saved announcement takes precedence over discount codes.
async function loadDynamicBanner() {
  const banner = document.querySelector('div[class*="bg-amber-900/90"]');
  if (!banner || !window.supabase) return;
  try {
    const { data, error } = await window.supabase
      .from('store_settings').select('value').eq('key', 'announcement_text').maybeSingle();
    if (error) throw error;
    if (typeof data?.value !== 'string' || !data.value.trim()) return;
    banner.dataset.customAnnouncement = 'true';
    // Text only: admin-entered announcements must never be interpreted as HTML.
    banner.textContent = data.value.replace(/\*\*([^*]+)\*\*/g, '$1');
  } catch (error) {
    console.warn('Announcement unavailable:', error.message);
  }
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', loadDynamicBanner, { once: true });
} else {
  loadDynamicBanner();
}

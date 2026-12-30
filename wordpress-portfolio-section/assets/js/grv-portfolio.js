/**
 * GRV Portfolio Slider & Animated Water Footer (Vanilla JS, Zero jQuery)
 * Edit GRV_PORTFOLIO_PROJECTS below to update all cards in one place.
 */
(function () {
  'use strict';

  /* ========================================================================
     1. PROJECT DATA PLACEHOLDERS — Edit your projects & images here
     ======================================================================== */
  const GRV_PORTFOLIO_PROJECTS = [
    {
      category: 'SHOPIFY',
      year: '2026',
      title: 'All Modern Rugs',
      subtitle: 'Australian E-Commerce · Shopify',
      description: 'Custom-tailored Shopify storefront featuring responsive collection filtering and fast checkout.',
      chips: ['Shopify', 'Liquid', 'JavaScript'],
      domain: 'allmodernrugs.com.au',
      caseStudyUrl: '#case-all-modern-rugs',
      liveUrl: 'https://allmodernrugs.com.au/',
      image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80'
    },
    {
      category: 'WORDPRESS',
      year: '2026',
      title: 'The Drone Guy',
      subtitle: 'Aerial Media & Services · WordPress',
      description: 'Full-featured WordPress website with custom layouts, media showcase, and lead generation.',
      chips: ['WordPress', 'PHP', 'JavaScript'],
      domain: 'thedroneguynetwork.com',
      caseStudyUrl: '#case-drone-guy',
      liveUrl: 'https://thedroneguynetwork.com/',
      image: 'https://images.unsplash.com/photo-1508614589041-895b88991e3e?auto=format&fit=crop&w=800&q=80'
    },
    {
      category: 'LARAVEL',
      year: '2026',
      title: 'AFS Joints',
      subtitle: 'Industrial Engineering · Laravel',
      description: 'Robust Laravel web application engineered with structured product architecture and clean MVC logic.',
      chips: ['Laravel', 'PHP', 'MySQL'],
      domain: 'afsjoints.com',
      caseStudyUrl: '#case-afs-joints',
      liveUrl: 'http://afsjoints.com/',
      image: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=800&q=80'
    },
    {
      category: 'MOBILE API',
      year: '2026',
      title: 'NovaCell',
      subtitle: 'Mobile App Backend · REST API',
      description: 'Production REST APIs powering the NovaCell mobile application with secure auth and low latency.',
      chips: ['REST API', 'Node.js', 'Backend'],
      domain: 'novacell.com',
      caseStudyUrl: '#case-novacell',
      liveUrl: 'http://novacell.com/',
      image: 'https://images.unsplash.com/photo-1551650975-87deedd944c3?auto=format&fit=crop&w=800&q=80'
    },
    {
      category: 'CRAFT CMS',
      year: '2026',
      title: 'Plescort',
      subtitle: 'Custom Content System · Craft CMS',
      description: 'Bespoke Craft CMS website built with modular Twig templates and crisp responsive styling.',
      chips: ['Craft CMS', 'Twig', 'PHP'],
      domain: 'plescort.com',
      caseStudyUrl: '#case-plescort',
      liveUrl: 'https://www.plescort.com/',
      image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80'
    },
    {
      category: 'SHOPIFY',
      year: '2026',
      title: 'SulforaPlus',
      subtitle: 'Health & Wellness · Shopify',
      description: 'High-converting wellness e-commerce store optimized for mobile shopping and subscriptions.',
      chips: ['Shopify', 'Liquid', 'UI/UX'],
      domain: 'sulforaplus.com',
      caseStudyUrl: '#case-sulforaplus',
      liveUrl: 'https://www.sulforaplus.com/',
      image: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=800&q=80'
    }
  ];

  /* ========================================================================
     2. INFINITE-LOOP PORTFOLIO SLIDER
     ======================================================================== */
  function initPortfolioSlider() {
    const track = document.getElementById('grv-slider-track');
    const viewport = document.querySelector('.grv-slider-viewport');
    const prevBtn = document.querySelector('.grv-prev-btn');
    const nextBtn = document.querySelector('.grv-next-btn');
    const dotsWrap = document.getElementById('grv-slider-dots');

    if (!track || !viewport || GRV_PORTFOLIO_PROJECTS.length === 0) return;

    const total = GRV_PORTFOLIO_PROJECTS.length;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isTouchOnly = window.matchMedia('(hover: none)').matches;

    function getVisibleCount() {
      if (window.innerWidth <= 640) return 1;
      if (window.innerWidth <= 1080) return 2;
      return 4;
    }

    function createCardHTML(p) {
      const chipsHTML = (p.chips || [])
        .map((chip) => `<span class="grv-chip">${chip}</span>`)
        .join('');

      return `
        <div class="grv-card-slot">
          <article class="grv-card">
            <div class="grv-card-preview">
              <img src="${p.image}" alt="${p.title} preview" loading="lazy" />
            </div>
            <div class="grv-card-body">
              <div>
                <div class="grv-card-top">
                  <span class="grv-badge">${p.category}</span>
                  <span class="grv-year">${p.year}</span>
                </div>
                <h3 class="grv-card-title">${p.title}</h3>
                <p class="grv-card-subtitle">${p.subtitle}</p>
                <p class="grv-card-desc">${p.description}</p>
                <div class="grv-chips">${chipsHTML}</div>
              </div>
              <div>
                <div class="grv-card-divider"></div>
                <div class="grv-card-footer">
                  <span class="grv-domain" title="${p.domain}">${p.domain}</span>
                  <div class="grv-card-actions">
                    <a href="${p.caseStudyUrl}" class="grv-btn-outline">View Case Study</a>
                    <a href="${p.liveUrl}" target="_blank" rel="noopener noreferrer" class="grv-btn-live">Live &#8599;</a>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </div>
      `;
    }

    // Clone head & tail items for seamless infinite one-by-one looping
    let visibleCount = getVisibleCount();
    let cloneCount = Math.min(visibleCount, total);
    let currentIndex = cloneCount;
    let isTransitioning = false;
    let autoplayTimer = null;

    function buildTrack() {
      visibleCount = getVisibleCount();
      cloneCount = Math.min(visibleCount, total);
      const headClones = GRV_PORTFOLIO_PROJECTS.slice(-cloneCount);
      const tailClones = GRV_PORTFOLIO_PROJECTS.slice(0, cloneCount);
      const items = [...headClones, ...GRV_PORTFOLIO_PROJECTS, ...tailClones];

      track.innerHTML = items.map(createCardHTML).join('');
      currentIndex = cloneCount;
      updatePosition(true);
      renderDots();

      // Touch tap-to-toggle preview (without breaking swipe)
      if (isTouchOnly) {
        track.querySelectorAll('.grv-card').forEach((card) => {
          card.addEventListener('click', (e) => {
            if (e.target.closest('a, button')) return;
            card.classList.toggle('is-preview-open');
          });
        });
      }
    }

    function getStepWidth() {
      const slot = track.querySelector('.grv-card-slot');
      if (!slot) return 0;
      const gap = parseFloat(getComputedStyle(track).gap) || 0;
      return slot.getBoundingClientRect().width + gap;
    }

    function updatePosition(instant) {
      const step = getStepWidth();
      if (instant || prefersReducedMotion) {
        track.classList.add('is-instant');
      } else {
        track.classList.remove('is-instant');
      }
      track.style.transform = `translate3d(${-currentIndex * step}px, 0, 0)`;
      if (instant) {
        // Force reflow so subsequent transitions animate smoothly
        void track.offsetWidth;
        track.classList.remove('is-instant');
      }
      updateDots();
    }

    function goTo(delta) {
      if (isTransitioning) return;
      isTransitioning = !prefersReducedMotion;
      currentIndex += delta;
      updatePosition(false);
    }

    track.addEventListener('transitionend', () => {
      isTransitioning = false;
      if (currentIndex >= total + cloneCount) {
        currentIndex = cloneCount;
        updatePosition(true);
      } else if (currentIndex < cloneCount) {
        currentIndex = total + cloneCount - 1;
        updatePosition(true);
      }
    });

    function renderDots() {
      if (!dotsWrap) return;
      dotsWrap.innerHTML = GRV_PORTFOLIO_PROJECTS.map(
        (_, i) => `<button type="button" class="grv-dot" data-dot="${i}" aria-label="Go to slide ${i + 1}"></button>`
      ).join('');
      dotsWrap.querySelectorAll('.grv-dot').forEach((dot) => {
        dot.addEventListener('click', () => {
          currentIndex = cloneCount + Number(dot.dataset.dot);
          updatePosition(false);
          restartAutoplay();
        });
      });
      updateDots();
    }

    function updateDots() {
      if (!dotsWrap) return;
      const realIdx = ((currentIndex - cloneCount) % total + total) % total;
      dotsWrap.querySelectorAll('.grv-dot').forEach((dot, i) => {
        dot.classList.toggle('is-active', i === realIdx);
      });
    }

    // Arrow Buttons & Keyboard Navigation
    prevBtn?.addEventListener('click', () => { goTo(-1); restartAutoplay(); });
    nextBtn?.addEventListener('click', () => { goTo(1); restartAutoplay(); });
    viewport.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { goTo(-1); restartAutoplay(); }
      if (e.key === 'ArrowRight') { goTo(1); restartAutoplay(); }
    });

    // Touch / Pointer Swipe Support
    let startX = 0;
    let isDragging = false;

    viewport.addEventListener('touchstart', (e) => {
      startX = e.touches[0].clientX;
      isDragging = true;
      stopAutoplay();
    }, { passive: true });

    viewport.addEventListener('touchend', (e) => {
      if (!isDragging) return;
      isDragging = false;
      const diff = e.changedTouches[0].clientX - startX;
      if (Math.abs(diff) > 45) {
        goTo(diff < 0 ? 1 : -1);
      }
      restartAutoplay();
    }, { passive: true });

    // Autoplay with Pause on Hover
    function startAutoplay() {
      if (prefersReducedMotion) return;
      stopAutoplay();
      autoplayTimer = setInterval(() => goTo(1), 4200);
    }

    function stopAutoplay() {
      if (autoplayTimer) clearInterval(autoplayTimer);
    }

    function restartAutoplay() {
      stopAutoplay();
      startAutoplay();
    }

    viewport.addEventListener('mouseenter', stopAutoplay);
    viewport.addEventListener('mouseleave', startAutoplay);

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (getVisibleCount() !== visibleCount) {
          buildTrack();
        } else {
          updatePosition(true);
        }
      }, 150);
    });

    buildTrack();
    startAutoplay();
  }

  /* ========================================================================
     3. ANIMATED WATER FOOTER CANVAS (Throttled + Offscreen Pause + Reduced Motion)
     ======================================================================== */
  function initWaterFooter() {
    const footer = document.getElementById('grv-water-footer');
    const canvas = document.getElementById('grv-water-canvas');
    if (!footer || !canvas) return;

    const ctx = canvas.getContext('2d');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let ripples = [];
    let pointerX = null;
    let pointerY = null;
    let isVisible = true;
    let rafId = null;
    let lastSpawn = 0;

    function resize() {
      width = canvas.width = footer.clientWidth;
      height = canvas.height = footer.clientHeight;
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    function spawnRipple(clientX, clientY, force) {
      const now = performance.now();
      if (!force && now - lastSpawn < 45) return; // Throttle mouse/touch events
      lastSpawn = now;

      const rect = footer.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      pointerX = x;
      pointerY = y;

      ripples.push({
        x,
        y,
        r: 6,
        maxR: 64 + Math.random() * 28,
        alpha: 0.5
      });
      if (ripples.length > 28) ripples.shift();
    }

    footer.addEventListener('mousemove', (e) => spawnRipple(e.clientX, e.clientY, false), { passive: true });
    footer.addEventListener('touchstart', (e) => {
      if (e.touches[0]) spawnRipple(e.touches[0].clientX, e.touches[0].clientY, true);
    }, { passive: true });
    footer.addEventListener('touchmove', (e) => {
      if (e.touches[0]) spawnRipple(e.touches[0].clientX, e.touches[0].clientY, false);
    }, { passive: true });
    footer.addEventListener('mouseleave', () => {
      pointerX = null;
      pointerY = null;
    });

    function drawFrame(t) {
      ctx.clearRect(0, 0, width, height);

      // Dark translucent water gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, 'rgba(11, 14, 20, 0.25)');
      bgGrad.addColorStop(0.55, 'rgba(15, 32, 48, 0.38)');
      bgGrad.addColorStop(1, 'rgba(7, 15, 24, 0.72)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Gentle ambient waves across the water surface
      const time = (t || 0) * 0.0016;
      const layers = [0.28, 0.56, 0.82];
      layers.forEach((lvl, idx) => {
        const baseY = height * lvl;
        ctx.beginPath();
        for (let x = 0; x <= width; x += 18) {
          let y = baseY + Math.sin(x * 0.012 + time + idx * 1.6) * (4 + idx * 1.2);
          if (pointerX !== null && pointerY !== null) {
            const dist = Math.hypot(x - pointerX, baseY - pointerY);
            if (dist < 130) {
              y += ((130 - dist) / 130) * 10 * Math.sin(dist * 0.07 - time * 3);
            }
          }
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = idx === 1 ? 'rgba(201, 162, 39, 0.16)' : 'rgba(147, 197, 253, 0.15)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });

      // Cursor glow & expanding ripples
      if (!prefersReducedMotion) {
        if (pointerX !== null && pointerY !== null) {
          const glow = ctx.createRadialGradient(pointerX, pointerY, 4, pointerX, pointerY, 95);
          glow.addColorStop(0, 'rgba(201, 162, 39, 0.18)');
          glow.addColorStop(0.5, 'rgba(56, 189, 248, 0.1)');
          glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(pointerX, pointerY, 95, 0, Math.PI * 2);
          ctx.fill();
        }

        ripples = ripples.filter((rp) => rp.alpha > 0.02 && rp.r < rp.maxR);
        for (const rp of ripples) {
          rp.r += 1.5;
          rp.alpha *= 0.95;

          ctx.strokeStyle = `rgba(186, 230, 253, ${rp.alpha})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.52, 0, 0, Math.PI * 2);
          ctx.stroke();

          if (rp.r > 14) {
            ctx.strokeStyle = `rgba(201, 162, 39, ${rp.alpha * 0.55})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(rp.x, rp.y, rp.r * 0.58, rp.r * 0.3, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      if (isVisible && !prefersReducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    }

    // Pause animation automatically when footer is off-screen
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          isVisible = entries[0].isIntersecting;
          if (isVisible && !prefersReducedMotion && !rafId) {
            rafId = requestAnimationFrame(drawFrame);
          } else if (!isVisible && rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
        },
        { threshold: 0.05 }
      );
      observer.observe(footer);
    }

    if (prefersReducedMotion) {
      drawFrame(0); // Render calm static water frame
    } else {
      rafId = requestAnimationFrame(drawFrame);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initPortfolioSlider();
    initWaterFooter();
  });
})();

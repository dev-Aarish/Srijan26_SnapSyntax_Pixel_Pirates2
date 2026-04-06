// ============================================================
// MIDNIGHT GALLERY — GLOBAL ANIMATION ENGINE
// ============================================================

gsap.registerPlugin(ScrollTrigger, CustomEase);

// Custom easing
CustomEase.create("luxe", "0.16, 1, 0.3, 1");
CustomEase.create("snap", "0.6, 0.05, 0.01, 0.9");

// ============================================================
// 1. MAGNETIC CURSOR
// ============================================================
function initCursor() {
  const cursor = document.getElementById('cursor');
  const cursorDot = document.getElementById('cursor-dot');
  if (!cursor || !cursorDot) return;

  // Inject a global style to nuke the real cursor on every element
  const styleTag = document.createElement('style');
  styleTag.textContent = '*, *::before, *::after { cursor: none !important; }';
  document.head.appendChild(styleTag);

  let mouseX = -200, mouseY = -200;
  let cursorScale = 1;

  // Start invisible — reveal on first move
  cursor.style.opacity = '0';
  cursorDot.style.opacity = '0';
  cursor.style.willChange = 'transform';
  cursorDot.style.willChange = 'transform';

  // Move both elements directly — no lerp, no GSAP, no delay
  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    cursor.style.transform = `translate(${mouseX}px, ${mouseY}px) translate(-50%, -50%) scale(${cursorScale})`;
    cursorDot.style.transform = `translate(${mouseX}px, ${mouseY}px) translate(-50%, -50%)`;
    cursor.style.opacity = '1';
  });

  document.addEventListener('mouseleave', () => { cursor.style.opacity = '0'; cursorDot.style.opacity = '0'; });
  document.addEventListener('mouseenter', () => { cursor.style.opacity = '1'; });

  function setScale(scale, bg, border) {
    cursorScale = scale;
    cursor.style.backgroundColor = bg || 'transparent';
    cursor.style.borderColor = border || 'rgba(255,255,255,0.5)';
    cursor.style.transform = `translate(${mouseX}px, ${mouseY}px) translate(-50%, -50%) scale(${scale})`;
  }

  document.querySelectorAll('a, button, .magnetic').forEach(el => {
    el.addEventListener('mouseenter', () => setScale(2, 'rgba(255,172,82,0.1)', '#ffac52'));
    el.addEventListener('mouseleave', () => setScale(1, 'transparent', 'rgba(255,255,255,0.5)'));
  });

  document.querySelectorAll('img, .cursor-view').forEach(el => {
    el.addEventListener('mouseenter', () => {
      setScale(2.8, 'rgba(255,172,82,0.12)', '#ffac52');
      cursorDot.textContent = 'VIEW';
      cursorDot.style.opacity = '1';
    });
    el.addEventListener('mousemove', (e) => {
      cursorDot.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`;
    });
    el.addEventListener('mouseleave', () => {
      setScale(1, 'transparent', 'rgba(255,255,255,0.5)');
      cursorDot.textContent = '';
      cursorDot.style.opacity = '0';
    });
  });
}

// ============================================================
// 2. PAGE LOADER
// ============================================================
function initLoader() {
  const loader = document.getElementById('page-loader');
  const loaderBar = document.getElementById('loader-bar');
  const loaderCount = document.getElementById('loader-count');
  if (!loader) return;

  // Set initial state
  if (loaderBar) loaderBar.style.width = '0%';
  if (loaderCount) loaderCount.textContent = '0%';

  let current = 0;   // what's displayed
  let target = 0;    // what we're animating toward

  // Smooth counter — runs every frame
  function tickCounter() {
    if (current < target) {
      current = Math.min(current + 1.5, target);
      if (loaderCount) loaderCount.textContent = Math.floor(current) + '%';
    }
    if (current < 100) requestAnimationFrame(tickCounter);
  }

  // Fake progress bar advances in bursts
  const interval = setInterval(() => {
    target = Math.min(target + Math.random() * 14 + 6, 95); // cap at 95 — window.load finishes it
    if (loaderBar) {
      loaderBar.style.transition = 'width 0.35s ease-out';
      loaderBar.style.width = target + '%';
    }
    requestAnimationFrame(tickCounter);
  }, 130);

  window.addEventListener('load', () => {
    clearInterval(interval);
    target = 100;
    if (loaderBar) {
      loaderBar.style.transition = 'width 0.25s ease-out';
      loaderBar.style.width = '100%';
    }
    // Finish counting to 100 then slide loader away
    const finishCount = setInterval(() => {
      current = Math.min(current + 2, 100);
      if (loaderCount) loaderCount.textContent = Math.floor(current) + '%';
      if (current >= 100) {
        clearInterval(finishCount);
        setTimeout(() => {
          gsap.to(loader, {
            yPercent: -100,
            duration: 1.2,
            ease: 'snap',
            delay: 0.2,
            onComplete: () => {
              loader.style.display = 'none';
              initPageAnimations();
            }
          });
        }, 200);
      }
    }, 16);
  });
}

// ============================================================
// 3. SMOOTH SCROLL VELOCITY EFFECT
// ============================================================
function initScrollVelocity() {
  let currentY = 0, targetY = 0, velocity = 0;
  const skewSetter = gsap.quickSetter('.skew-on-scroll', 'skewY', 'deg');
  const clamp = gsap.utils.clamp(-6, 6);

  ScrollTrigger.create({
    onUpdate: (self) => {
      const v = self.getVelocity() / 800;
      velocity = clamp(v);
      gsap.to({ v: velocity }, { v: 0, duration: 0.8, ease: 'power3', onUpdate: function() {
        skewSetter(this.targets()[0].v);
      }});
    }
  });
}

// ============================================================
// 4. TEXT SCRAMBLE EFFECT
// ============================================================
class TextScramble {
  constructor(el) {
    this.el = el;
    this.chars = '!<>-_\\/[]{}—=+*^?#ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    this.update = this.update.bind(this);
  }
  setText(newText) {
    const oldText = this.el.innerText;
    const length = Math.max(oldText.length, newText.length);
    const promise = new Promise(res => this.resolve = res);
    this.queue = [];
    for (let i = 0; i < length; i++) {
      const from = oldText[i] || '';
      const to = newText[i] || '';
      const start = Math.floor(Math.random() * 10);
      const end = start + Math.floor(Math.random() * 10);
      this.queue.push({ from, to, start, end });
    }
    cancelAnimationFrame(this.frameRequest);
    this.frame = 0;
    this.update();
    return promise;
  }
  update() {
    let output = '', complete = 0;
    for (let i = 0, n = this.queue.length; i < n; i++) {
      let { from, to, start, end, char } = this.queue[i];
      if (this.frame >= end) { complete++; output += to; }
      else if (this.frame >= start) {
        if (!char || Math.random() < 0.28) {
          char = this.chars[Math.floor(Math.random() * this.chars.length)];
          this.queue[i].char = char;
        }
        output += `<span class="text-primary/50">${char}</span>`;
      } else { output += from; }
    }
    this.el.innerHTML = output;
    if (complete === this.queue.length) { this.resolve(); }
    else { this.frameRequest = requestAnimationFrame(this.update); this.frame++; }
  }
}

// ============================================================
// 5. SPLIT TEXT ANIMATION HELPER
// ============================================================
function splitAndAnimate(selector, options = {}) {
  document.querySelectorAll(selector).forEach(el => {
    const text = el.textContent;
    const words = text.split(' ');
    el.innerHTML = words.map(w => `<span class="word-wrap" style="display:inline-block;overflow:hidden;"><span class="word" style="display:inline-block;">${w}</span></span>`).join(' ');

    const wordEls = el.querySelectorAll('.word');
    gsap.from(wordEls, {
      scrollTrigger: { trigger: el, start: options.start || 'top 85%' },
      yPercent: 110,
      duration: options.duration || 1,
      stagger: options.stagger || 0.06,
      ease: options.ease || 'luxe',
      ...options.from
    });
  });
}

// ============================================================
// 6. HORIZONTAL MARQUEE
// ============================================================
function initMarquee() {
  document.querySelectorAll('.marquee-track').forEach(track => {
    const items = track.innerHTML;
    track.innerHTML = items + items; // duplicate
    gsap.to(track, {
      x: '-50%',
      duration: 30,
      ease: 'none',
      repeat: -1
    });
  });
}

// ============================================================
// 7. COUNTER ANIMATION
// ============================================================
function initCounters() {
  document.querySelectorAll('[data-count]').forEach(el => {
    const target = parseInt(el.dataset.count);
    ScrollTrigger.create({
      trigger: el,
      start: 'top 80%',
      once: true,
      onEnter: () => {
        gsap.to({ val: 0 }, {
          val: target,
          duration: 2,
          ease: 'power2.out',
          onUpdate: function() {
            el.textContent = Math.floor(this.targets()[0].val) + (el.dataset.suffix || '');
          }
        });
      }
    });
  });
}

// ============================================================
// 8. PARALLAX IMAGES
// ============================================================
function initParallax() {
  document.querySelectorAll('[data-parallax]').forEach(el => {
    const speed = parseFloat(el.dataset.parallax) || 0.3;
    gsap.to(el, {
      yPercent: speed * 30,
      ease: 'none',
      scrollTrigger: {
        trigger: el.parentElement,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 1.5
      }
    });
  });
}

// ============================================================
// 9. CARD TILT EFFECT
// ============================================================
function initTilt() {
  document.querySelectorAll('.tilt-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = (y - centerY) / centerY * -8;
      const rotateY = (x - centerX) / centerX * 8;
      gsap.to(card, { rotateX, rotateY, transformPerspective: 1000, duration: 0.4, ease: 'power2.out' });
      // Shine effect
      const shine = card.querySelector('.card-shine');
      if (shine) {
        gsap.to(shine, { opacity: 0.12, x: x - centerX, y: y - centerY, duration: 0.3 });
      }
    });
    card.addEventListener('mouseleave', () => {
      gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.6, ease: 'elastic.out(1,0.5)' });
      const shine = card.querySelector('.card-shine');
      if (shine) gsap.to(shine, { opacity: 0, duration: 0.3 });
    });
  });
}

// ============================================================
// 10. NAV SCROLL BEHAVIOR
// ============================================================
function initNav() {
  const nav = document.querySelector('nav');
  if (!nav) return;

  let lastScroll = 0;

  ScrollTrigger.create({
    start: 'top -80',
    onUpdate: (self) => {
      const currentScroll = self.scroll();
      if (currentScroll > lastScroll && currentScroll > 200) {
        // scrolling down
        gsap.to(nav, { yPercent: -100, duration: 0.4, ease: 'power2.in' });
      } else {
        // scrolling up
        gsap.to(nav, { yPercent: 0, duration: 0.4, ease: 'power2.out' });
        if (currentScroll > 100) {
          gsap.to(nav, { backgroundColor: 'rgba(0,0,0,0.92)', backdropFilter: 'blur(32px)', duration: 0.3 });
        } else {
          gsap.to(nav, { backgroundColor: 'transparent', backdropFilter: 'blur(0px)', duration: 0.3 });
        }
      }
      lastScroll = currentScroll;
    }
  });
}

// ============================================================
// 11. LINE DRAW ANIMATION
// ============================================================
function initLineDraws() {
  document.querySelectorAll('.line-draw').forEach(el => {
    gsap.from(el, {
      scrollTrigger: { trigger: el, start: 'top 85%' },
      scaleX: 0,
      transformOrigin: 'left center',
      duration: 1.2,
      ease: 'luxe'
    });
  });
}

// ============================================================
// 12. SECTION NUMBER COUNTER
// ============================================================
function initSectionNumbers() {
  document.querySelectorAll('.section-number').forEach((el, i) => {
    gsap.from(el, {
      scrollTrigger: { trigger: el, start: 'top 80%' },
      textContent: 0,
      duration: 2,
      snap: { textContent: 1 },
      ease: 'power2.out'
    });
  });
}

// ============================================================
// PAGE-SPECIFIC ANIMATIONS
// ============================================================
function initPageAnimations() {
  // Staggered scroll reveals
  document.querySelectorAll('.scroll-reveal').forEach(el => {
    gsap.from(el, {
      scrollTrigger: { trigger: el, start: 'top 88%' },
      y: 60, opacity: 0, duration: 1.2, ease: 'luxe', clearProps: 'all'
    });
  });

  document.querySelectorAll('.section-reveal').forEach(el => {
    gsap.from(el, {
      scrollTrigger: { trigger: el, start: 'top 85%' },
      y: 40, opacity: 0, duration: 1, ease: 'luxe', clearProps: 'all'
    });
  });

  // Stagger children
  document.querySelectorAll('section').forEach(parent => {
    const items = parent.querySelectorAll('.stagger-reveal');
    if (items.length > 0) {
      gsap.from(items, {
        scrollTrigger: { trigger: parent, start: 'top 82%' },
        y: 50, opacity: 0, duration: 1, stagger: 0.12, ease: 'luxe', clearProps: 'all'
      });
    }
  });

  // Image reveals
  document.querySelectorAll('.img-reveal').forEach(el => {
    gsap.from(el, {
      scrollTrigger: { trigger: el, start: 'top 85%' },
      clipPath: 'inset(100% 0% 0% 0%)',
      duration: 1.4,
      ease: 'luxe',
      clearProps: 'all'
    });
  });

  initParallax();
  initLineDraws();
  initCounters();
  initTilt();
  initMarquee();
  initScrollVelocity();
  initNav();
}

// ============================================================
// INIT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  initCursor();
  initLoader();
});
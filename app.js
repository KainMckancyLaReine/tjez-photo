// TJEZ Photography — shared interactions (i18n + GSAP)
(function () {
  /* ---------- Nav background on scroll ---------- */
  const nav = document.querySelector('.nav');
  const onScroll = () => { if (nav) nav.classList.toggle('scrolled', window.scrollY > 40); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      toggle.classList.toggle('open');
      links.classList.toggle('open');
    });
    links.querySelectorAll('a').forEach(a =>
      a.addEventListener('click', () => {
        toggle.classList.remove('open');
        links.classList.remove('open');
      })
    );
  }

  /* ---------- Language toggle (NL / EN) ---------- */
  const i18nEls = document.querySelectorAll('[data-en]');
  function setLang(lang) {
    if (lang !== 'nl') lang = 'en';
    document.documentElement.lang = lang;
    i18nEls.forEach(el => {
      const v = el.dataset[lang];
      if (v != null) el.innerHTML = v;
    });
    document.querySelectorAll('.lang-toggle span[data-lang]').forEach(s => {
      s.classList.toggle('active', s.dataset.lang === lang);
    });
    try { localStorage.setItem('tjez-lang', lang); } catch (e) {}
  }
  let saved = 'en';
  try { saved = localStorage.getItem('tjez-lang') || 'en'; } catch (e) {}
  setLang(saved);

  const langBtn = document.getElementById('langToggle');
  if (langBtn) {
    langBtn.addEventListener('click', () => {
      const cur = document.documentElement.lang === 'nl' ? 'nl' : 'en';
      setLang(cur === 'en' ? 'nl' : 'en');
    });
  }

  /* ---------- Animations ---------- */
  const hasGSAP = window.gsap && window.ScrollTrigger;

  if (hasGSAP) {
    document.body.classList.add('gsap-on');
    gsap.registerPlugin(ScrollTrigger);

    // Hero text intro (staggered)
    const heroBits = gsap.utils.toArray('.hero-inner .eyebrow, .hero-inner h1, .hero-inner p');
    if (heroBits.length) {
      gsap.set(heroBits, { opacity: 0, y: 42 });
      gsap.to(heroBits, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', stagger: 0.12, delay: 0.25 });
    }

    // Scroll hint fade
    gsap.to('.scroll-hint', { opacity: 0, scrollTrigger: { trigger: '.hero', start: 'top top', end: '30% top', scrub: true } });

    // Hero background: intro zoom-out + gentle parallax as it scrolls away
    const heroBg = document.querySelector('.hero-bg');
    if (heroBg) {
      gsap.fromTo(heroBg, { scale: 1.18 }, { scale: 1.04, duration: 2.6, ease: 'power2.out' });
      gsap.to(heroBg, {
        yPercent: 16, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    }

    // Page-head (interior pages) intro
    const headBits = gsap.utils.toArray('.page-head .eyebrow, .page-head h1, .page-head p, .about-text > *, .contact-wrap > *');
    if (headBits.length) {
      gsap.set(headBits, { opacity: 0, y: 40 });
      gsap.to(headBits, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.1, delay: 0.15 });
    }

    // Batched reveal for everything marked .reveal
    gsap.set('.reveal', { opacity: 0, y: 48 });
    ScrollTrigger.batch('.reveal', {
      start: 'top 88%',
      onEnter: batch => gsap.to(batch, {
        opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.12, overwrite: true
      })
    });

    // Subtle parallax on the About portrait
    gsap.utils.toArray('.about-photo img').forEach(img => {
      gsap.set(img, { scale: 1.12 });
      gsap.fromTo(img, { yPercent: -7 }, {
        yPercent: 7, ease: 'none',
        scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

    // Gallery figures: gentle scale-in
    gsap.utils.toArray('.grid figure').forEach((fig, i) => {
      gsap.from(fig, {
        opacity: 0, y: 40, scale: 0.97, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: fig, start: 'top 92%' }
      });
    });

    ScrollTrigger.refresh();
  } else {
    // Fallback: IntersectionObserver reveal
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  }
})();

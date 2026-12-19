'use strict';
/* RuzgarMC Launcher — site etkileşimleri (bağımlılık yok) */
(function () {
  window.__rmcSite = true;

  /* sabit menü gölgesi */
  var header = document.querySelector('.site-header');
  function onScroll() {
    if (header) header.classList.toggle('scrolled', window.scrollY > 8);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* mobil menü */
  var toggle = document.getElementById('navToggle');
  var nav = document.getElementById('mainNav');
  function setNav(open) {
    if (!toggle || !nav) return;
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
  }
  if (toggle && nav) {
    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      setNav(!nav.classList.contains('open'));
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setNav(false);
    });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('open') && !nav.contains(e.target) && !toggle.contains(e.target)) setNav(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setNav(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 980) setNav(false);
    });
  }

  /* ekran görüntüsü büyütme */
  var lb = document.getElementById('lightbox');
  if (lb) {
    var lbImg = lb.querySelector('img');
    var lbCap = document.getElementById('lightboxCaption');
    document.querySelectorAll('[data-lightbox]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var src = btn.getAttribute('data-full');
        if (!src) return;
        if (lbImg) {
          lbImg.src = src;
          var inner = btn.querySelector('img');
          lbImg.alt = inner ? inner.alt : '';
        }
        if (lbCap) lbCap.textContent = btn.getAttribute('data-caption') || '';
        if (typeof lb.showModal === 'function') {
          if (!lb.open) lb.showModal();
        } else {
          lb.setAttribute('open', '');
        }
      });
    });
    lb.addEventListener('click', function (e) {
      if (e.target === lb || e.target.closest('[data-lightbox-close]')) {
        if (typeof lb.close === 'function') lb.close();
        else lb.removeAttribute('open');
      }
    });
  }

  /* kaydırınca yumuşak görünüm */
  var items = document.querySelectorAll('.reveal');
  if (items.length) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('in');
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });
      items.forEach(function (el) { io.observe(el); });
    } else {
      items.forEach(function (el) { el.classList.add('in'); });
    }
  }

  /* footer yılı */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();

/* ─────────────────────────────────────────────────────────
   Brandon Minjae Lee — Site Interactions
   - System theme auto-sync + manual toggle (localStorage)
   - Auto-hide Publications & re-index sections when empty
   - Gliding scroll-spy navbar pill
   - Hover-unfold synchronized gliding row highlight
   - Smooth spring News accordion (calm, no row hover highlight)
   ───────────────────────────────────────────────────────── */

(function () {
  var THEME_KEY = 'theme-preference';
  var root = document.documentElement;
  var mqDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  var SUN_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="4"/>' +
    '<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>' +
    '</svg>';

  var MOON_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/>' +
    '</svg>';

  function getEffectiveTheme() {
    var saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    return mqDark && mqDark.matches ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    var btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.innerHTML = theme === 'dark' ? SUN_SVG : MOON_SVG;
      btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      btn.title = theme === 'dark' ? 'Light mode' : 'Dark mode';
    }
  }

  applyTheme(getEffectiveTheme());

  if (mqDark) {
    var onSystemChange = function (e) {
      if (!localStorage.getItem(THEME_KEY)) {
        applyTheme(e.matches ? 'dark' : 'light');
      }
    };
    if (mqDark.addEventListener) {
      mqDark.addEventListener('change', onSystemChange);
    } else if (mqDark.addListener) {
      mqDark.addListener(onSystemChange);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    applyTheme(getEffectiveTheme());

    var toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        localStorage.setItem(THEME_KEY, next);
        applyTheme(next);
      });
    }

    // ── Auto-hide Publications section + nav link & re-index sections if empty ──
    var hasPubs = Array.isArray(window.PUBLICATIONS) && window.PUBLICATIONS.length > 0;
    var pubSection = document.getElementById('publications');
    if (pubSection) {
      pubSection.hidden = !hasPubs;
      document.querySelectorAll('a[href="#publications"], a[href$="#publications"]').forEach(function (link) {
        link.hidden = !hasPubs;
      });
    }

    var numberedIdx = 1;
    document.querySelectorAll('section[data-section-label]').forEach(function (sec) {
      if (sec.hidden) return;
      var labelEl = sec.querySelector('.section-index');
      if (labelEl) {
        var num = numberedIdx < 10 ? '0' + numberedIdx : String(numberedIdx);
        labelEl.textContent = num + ' / ' + sec.getAttribute('data-section-label');
      }
      numberedIdx++;
    });

    // ── Staggered Spring Reveal (visible sections only) ──
    var reveals = Array.from(document.querySelectorAll('.reveal')).filter(function (el) {
      return !el.hidden;
    });
    reveals.forEach(function (el, idx) {
      setTimeout(function () {
        el.classList.add('is-visible');
      }, 40 + idx * 65);
    });

    // ── Gliding Top Index Pill + Scroll-Spy ──
    var indexNav = document.getElementById('index-nav');
    var indexPill = document.getElementById('index-pill');
    var indexLinks = indexNav
      ? Array.from(indexNav.querySelectorAll('.index-link')).filter(function (l) { return !l.hidden; })
      : [];
    var mobLinks = Array.from(document.querySelectorAll('.mob-link')).filter(function (l) { return !l.hidden; });
    var sections = Array.from(document.querySelectorAll('section[id]')).filter(function (s) { return !s.hidden; });
    var hoveringNav = false;

    function movePill(el) {
      if (!el || el.hidden || !indexPill || !indexNav || indexNav.offsetParent === null) return;
      indexPill.style.opacity = '1';
      indexPill.style.width = el.offsetWidth + 'px';
      indexPill.style.transform = 'translateX(' + el.offsetLeft + 'px)';
    }

    if (indexNav && indexLinks.length) {
      indexLinks.forEach(function (link) {
        link.addEventListener('mouseenter', function () {
          hoveringNav = true;
          movePill(link);
        });
        link.addEventListener('click', function () {
          if (link.getAttribute('href').charAt(0) === '#') {
            indexLinks.forEach(function (l) { l.classList.remove('active'); });
            link.classList.add('active');
            movePill(link);
          }
        });
      });

      indexNav.addEventListener('mouseleave', function () {
        hoveringNav = false;
        movePill(indexNav.querySelector('.index-link.active:not([hidden])'));
      });

      requestAnimationFrame(function () {
        movePill(indexNav.querySelector('.index-link.active:not([hidden])'));
      });
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(function () {
          movePill(indexNav.querySelector('.index-link.active:not([hidden])'));
        });
      }
      window.addEventListener('resize', function () {
        movePill(indexNav.querySelector('.index-link.active:not([hidden])'));
      });
    }

    if (sections.length && indexLinks.some(function (l) { return l.getAttribute('href').charAt(0) === '#'; })) {
      var updateScrollSpy = function () {
        var y = window.scrollY + 130;
        var current = sections[0].id;
        if ((window.innerHeight + window.scrollY) >= document.body.scrollHeight - 16) {
          current = sections[sections.length - 1].id;
        } else {
          for (var i = 0; i < sections.length; i++) {
            if (sections[i].offsetTop <= y) current = sections[i].id;
          }
        }
        indexLinks.forEach(function (l) {
          var match = l.getAttribute('href') === '#' + current;
          l.classList.toggle('active', match);
          if (match && !hoveringNav) movePill(l);
        });
        mobLinks.forEach(function (l) {
          l.classList.toggle('active', l.getAttribute('href') === '#' + current);
        });
      };
      window.addEventListener('scroll', updateScrollSpy, { passive: true });
    }

    // ── News Smooth Spring Accordion ("Show more / Show less") ──
    var newsList = document.getElementById('news-list');
    var newsBtn = document.getElementById('news-toggle');
    var NEWS_LIMIT = 5;
    if (newsList && newsBtn) {
      var newsItems = Array.from(newsList.querySelectorAll('.news-row'));
      if (newsItems.length > NEWS_LIMIT) {
        var drawer = document.createElement('div');
        drawer.className = 'news-extra-drawer';
        var inner = document.createElement('div');
        inner.className = 'news-extra-inner';
        for (var i = NEWS_LIMIT; i < newsItems.length; i++) {
          inner.appendChild(newsItems[i]);
        }
        drawer.appendChild(inner);
        newsList.appendChild(drawer);

        var expanded = false;
        newsBtn.style.display = 'inline-block';
        newsBtn.setAttribute('aria-expanded', 'false');
        newsBtn.addEventListener('click', function () {
          expanded = !expanded;
          drawer.classList.toggle('is-open', expanded);
          newsBtn.setAttribute('aria-expanded', String(expanded));
          newsBtn.textContent = expanded ? '− Show less' : '+ Show more';
        });
      }
    }

    // ── Synchronized Gliding Row Highlight (tracks hover-unfolding height at 60fps) ──
    var supportsHover = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (supportsHover) {
      document.querySelectorAll('[data-glide]').forEach(function (list) {
        var pill = list.querySelector('.glide-pill');
        if (!pill) return;
        var activeItem = null;
        var rafId = null;

        function syncPill() {
          if (!activeItem) return;
          var listRect = list.getBoundingClientRect();
          var itemRect = activeItem.getBoundingClientRect();
          pill.style.opacity = '1';
          pill.style.height = itemRect.height + 'px';
          pill.style.transform = 'translateY(' + (itemRect.top - listRect.top) + 'px)';
        }

        function trackFor(durationMs) {
          if (rafId) cancelAnimationFrame(rafId);
          var start = performance.now();
          function step(now) {
            syncPill();
            if (activeItem && now - start < durationMs) {
              rafId = requestAnimationFrame(step);
            } else {
              rafId = null;
            }
          }
          rafId = requestAnimationFrame(step);
        }

        list.querySelectorAll('.glide-item').forEach(function (item) {
          item.addEventListener('mouseenter', function () {
            activeItem = item;
            list.classList.add('is-hovering');
            syncPill();
            trackFor(380);
          });
        });

        list.addEventListener('mouseleave', function () {
          activeItem = null;
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
          list.classList.remove('is-hovering');
          pill.style.opacity = '0';
        });
      });
    } else {
      // ── Mobile / Touch: smooth scroll-in-view & tap animation for Research Focus cards ──
      var pillarCards = Array.from(document.querySelectorAll('.pillar-card'));
      if (pillarCards.length) {
        var userTapped = false;
        if ('IntersectionObserver' in window) {
          var cardObserver = new IntersectionObserver(function (entries) {
            if (userTapped) return;
            entries.forEach(function (entry) {
              entry.target.classList.toggle('is-active', entry.isIntersecting);
            });
          }, { rootMargin: '-32% 0px -32% 0px', threshold: 0.1 });
          pillarCards.forEach(function (card) { cardObserver.observe(card); });
        }

        pillarCards.forEach(function (card) {
          card.addEventListener('click', function () {
            var already = card.classList.contains('is-active');
            userTapped = true;
            pillarCards.forEach(function (c) { c.classList.remove('is-active'); });
            if (!already) card.classList.add('is-active');
            setTimeout(function () { userTapped = false; }, 1400);
          });
        });
      }
    }
  });
})();

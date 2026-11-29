(function () {
  'use strict';

  const root = document.documentElement;
  const body = document.body;
  const toggle = document.getElementById('themeToggle');
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  const THEME_COLORS = { light: '#f2f5ef', dark: '#17231f' };

  root.classList.add('js');

  // ----- Year in footer -----
  const year = document.getElementById('year');
  if (year) {
    year.textContent = new Date().getFullYear();
  }

  // ----- Theme: saved choice first, otherwise follow the system -----
  function getSavedTheme() {
    try {
      const saved = localStorage.getItem('theme');
      return saved === 'dark' || saved === 'light' ? saved : null;
    } catch (error) {
      return null;
    }
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem('theme', theme);
    } catch (error) {
      // Storage can be blocked (private mode); the theme still applies.
    }
  }

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    body.setAttribute('data-theme', theme);

    if (metaTheme) {
      metaTheme.setAttribute('content', THEME_COLORS[theme]);
    }

    if (toggle) {
      toggle.setAttribute('aria-pressed', String(isDark));
      toggle.setAttribute(
        'aria-label',
        isDark ? 'Switch to light theme' : 'Switch to dark theme'
      );
    }
  }

  applyTheme(getSavedTheme() || (systemDark.matches ? 'dark' : 'light'));

  if (toggle) {
    toggle.addEventListener('click', () => {
      const next =
        body.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      saveTheme(next);
    });
  }

  // Follow system changes only if the visitor has not picked a theme
  systemDark.addEventListener('change', (event) => {
    if (!getSavedTheme()) {
      applyTheme(event.matches ? 'dark' : 'light');
    }
  });

  // ----- Updates popup -----
  const updatesDialog = document.getElementById('updatesDialog');
  const updatesOpen = document.getElementById('updatesOpen');
  const updatesClose = document.getElementById('updatesClose');
  const updatesList = document.getElementById('updatesList');
  const updatesEmpty = document.getElementById('updatesEmpty');
  const updatesDot = document.getElementById('updatesDot');

  if (updatesDialog && updatesOpen) {
    const hasUpdates =
      updatesList && updatesList.querySelectorAll('.update-item').length > 0;

    // Show the friendly empty message and hide the dot when nothing is listed
    if (updatesList) {
      updatesList.hidden = !hasUpdates;
    }
    if (updatesEmpty) {
      updatesEmpty.hidden = hasUpdates;
    }
    if (updatesDot && !hasUpdates) {
      updatesDot.classList.add('is-hidden');
    }

    updatesOpen.addEventListener('click', () => {
      if (typeof updatesDialog.showModal === 'function') {
        updatesDialog.showModal();
      } else {
        updatesDialog.setAttribute('open', '');
      }
      if (updatesDot) {
        updatesDot.classList.add('is-hidden');
      }
    });

    const closeUpdates = () => {
      if (typeof updatesDialog.close === 'function') {
        updatesDialog.close();
      } else {
        updatesDialog.removeAttribute('open');
      }
    };

    if (updatesClose) {
      updatesClose.addEventListener('click', closeUpdates);
    }

    // Click on the dark backdrop closes the popup
    updatesDialog.addEventListener('click', (event) => {
      if (event.target === updatesDialog) {
        closeUpdates();
      }
    });
  }

  // ----- Reveal sections once as they scroll into view -----
  const revealItems = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }
})();

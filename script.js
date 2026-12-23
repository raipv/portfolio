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

  // ----- Contact form and optional, consent-based analytics -----
  const backend = window.PORTFOLIO_BACKEND || {};
  const supabaseUrl =
    typeof backend.supabaseUrl === 'string'
      ? backend.supabaseUrl.replace(/\/+$/, '')
      : '';
  const supabasePublishableKey =
    typeof backend.supabasePublishableKey === 'string'
      ? backend.supabasePublishableKey
      : '';
  const backendConfigured =
    backend.enabled === true &&
    /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(supabaseUrl) &&
    /^sb_publishable_[A-Za-z0-9_-]+$/.test(supabasePublishableKey);
  const contactForm = document.getElementById('contactForm');
  const contactFormOpen = document.getElementById('contactFormOpen');
  const contactDialog = document.getElementById('contactDialog');
  const contactFormCancel = document.getElementById('contactFormCancel');
  const contactFormStatus = document.getElementById('contactFormStatus');
  const contactSubmit = contactForm
    ? contactForm.querySelector('button[type="submit"]')
    : null;

  if (contactDialog && contactFormOpen) {
    const contactName = document.getElementById('contactName');
    const closeContactDialog = () => {
      if (typeof contactDialog.close === 'function' && contactDialog.open) {
        contactDialog.close();
      } else {
        contactDialog.removeAttribute('open');
        contactFormOpen.setAttribute('aria-expanded', 'false');
        contactFormOpen.focus();
      }
    };

    contactFormOpen.addEventListener('click', () => {
      if (!contactDialog.open) {
        if (typeof contactDialog.showModal === 'function') {
          contactDialog.showModal();
        } else {
          contactDialog.setAttribute('open', '');
        }
      }
      contactFormOpen.setAttribute('aria-expanded', 'true');
      if (contactName) {
        contactName.focus();
      }
    });

    if (contactFormCancel) {
      contactFormCancel.addEventListener('click', closeContactDialog);
    }

    contactDialog.addEventListener('close', () => {
      contactFormOpen.setAttribute('aria-expanded', 'false');
      contactFormOpen.focus();
    });

    contactDialog.addEventListener('click', (event) => {
      if (event.target === contactDialog) {
        closeContactDialog();
      }
    });
  }

  if (contactSubmit && !backendConfigured) {
    contactSubmit.disabled = true;
    if (contactFormStatus) {
      contactFormStatus.textContent =
        'The message form is being set up. Please use the email link above for now.';
    }
  }

  if (contactForm) {
    contactForm.addEventListener('submit', async (event) => {
      event.preventDefault();

      if (!backendConfigured || !contactFormStatus || !contactSubmit) {
        return;
      }

      const formData = new FormData(contactForm);
      if (formData.get('website')) {
        contactFormStatus.textContent =
          'Thanks for your message. I will get back to you soon.';
        contactForm.reset();
        return;
      }

      const formControls = contactForm.querySelectorAll(
        'input, textarea, button'
      );
      formControls.forEach((control) => {
        control.disabled = true;
      });
      contactFormStatus.textContent = 'Sending your message…';

      try {
        const response = await fetch(
          `${supabaseUrl}/functions/v1/submit-contact`,
          {
            method: 'POST',
            headers: {
              apikey: supabasePublishableKey,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              name: formData.get('name'),
              email: formData.get('email'),
              message: formData.get('message'),
              website: formData.get('website'),
            }),
          }
        );

        if (!response.ok) {
          throw new Error(`Contact submission failed (${response.status}).`);
        }

        contactForm.reset();
        contactFormStatus.textContent =
          'Thanks for your message. I will get back to you soon.';
      } catch (error) {
        contactFormStatus.textContent =
          'Sorry, your message could not be sent. Please try again or email me directly.';
      } finally {
        formControls.forEach((control) => {
          control.disabled = false;
        });
      }
    });
  }

  const analyticsConsent = document.getElementById('analyticsConsent');
  const analyticsAllow = document.getElementById('analyticsAllow');
  const analyticsDecline = document.getElementById('analyticsDecline');
  const privacySettings = document.getElementById('privacySettings');
  const analyticsConsentKey = 'portfolio-analytics-consent';

  function getAnalyticsConsent() {
    try {
      return localStorage.getItem(analyticsConsentKey);
    } catch (error) {
      return null;
    }
  }

  function setAnalyticsConsent(value) {
    try {
      localStorage.setItem(analyticsConsentKey, value);
    } catch (error) {
      // Remember the choice for this page even if storage is unavailable.
    }
  }

  async function recordPageView() {
    try {
      const response = await fetch(`${supabaseUrl}/functions/v1/track-visit`, {
        method: 'POST',
        headers: {
          apikey: supabasePublishableKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          pagePath: window.location.pathname,
        }),
        keepalive: true,
      });

      if (!response.ok) {
        throw new Error(`Analytics request failed (${response.status}).`);
      }
    } catch (error) {
      window.console.warn(
        'Portfolio analytics could not record this visit.',
        error
      );
    }
  }

  function applyAnalyticsChoice(choice) {
    setAnalyticsConsent(choice);
    if (analyticsConsent) {
      analyticsConsent.hidden = true;
    }
    if (privacySettings) {
      privacySettings.hidden = false;
    }
    if (choice === 'yes') {
      recordPageView();
    }
  }

  if (backendConfigured && analyticsConsent) {
    const savedConsent = getAnalyticsConsent();
    analyticsConsent.hidden = savedConsent === 'yes' || savedConsent === 'no';
    if (privacySettings) {
      privacySettings.hidden = false;
    }
    if (savedConsent === 'yes') {
      recordPageView();
    }
    if (analyticsAllow) {
      analyticsAllow.addEventListener('click', () => {
        applyAnalyticsChoice('yes');
      });
    }
    if (analyticsDecline) {
      analyticsDecline.addEventListener('click', () => {
        applyAnalyticsChoice('no');
      });
    }
    if (privacySettings) {
      privacySettings.addEventListener('click', () => {
        if (analyticsConsent) {
          analyticsConsent.hidden = false;
        }
      });
    }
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

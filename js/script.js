/* ==========================================================================
   Bandhavya I Y — Portfolio, Resume & Bio-data Interactive JavaScript
   Pure Vanilla JavaScript (ES6+), no external frameworks required.
   ========================================================================== */

/* Shared localStorage keys used by public pages and admin.html */
const STORAGE_KEYS = {
  visitors: 'bandhavya_visitors_v1',
  messages: 'bandhavya_messages_v1',
  certificates: 'bandhavya_certificates_v1',
  adminPin: 'bandhavya_admin_pin_v1'
};

document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu();
  initTypingEffect();
  initScrollReveal();
  initSkillBars();
  initProjectFilters();
  initProjectModal();
  initCertificatesGallery();
  initContactForm();
  initPrintButtons();
  initCopyButtons();
  initFooterUtilities();
  initVisitorTracker();
});

/* --------------------------------------------------------------------------
   1. Mobile Hamburger Navigation Menu
   -------------------------------------------------------------------------- */
function initMobileMenu() {
  const toggle = document.getElementById('nav-toggle');
  const navLinks = document.getElementById('nav-links');
  if (!toggle || !navLinks) return;

  const closeMenu = () => {
    toggle.classList.remove('open');
    navLinks.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  };

  toggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    toggle.classList.toggle('open', isOpen);
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  // Close menu when a navigation link is clicked
  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeMenu);
  });

  // Close menu on Escape key
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
  });

  // Close menu when clicking outside the header
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.site-header')) closeMenu();
  });
}

/* --------------------------------------------------------------------------
   2. Hero Typing Effect (Home Page)
   -------------------------------------------------------------------------- */
function initTypingEffect() {
  const target = document.getElementById('typing-text');
  if (!target) return;

  const words = [
    'CSE Student (5th Semester)',
    'AI & Machine Learning Enthusiast',
    'Cybersecurity Explorer',
    'Web Developer & Problem Solver',
    'Aspiring Software Engineer'
  ];

  // Respect user's reduced motion preference
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    target.textContent = words[0];
    return;
  }

  let wordIndex = 0;
  let charIndex = 0;
  let isDeleting = false;

  function typeStep() {
    const currentWord = words[wordIndex];
    if (isDeleting) {
      charIndex--;
    } else {
      charIndex++;
    }

    target.textContent = currentWord.substring(0, charIndex);

    let delay = isDeleting ? 45 : 85;

    if (!isDeleting && charIndex === currentWord.length) {
      delay = 1600; // Pause at end of word
      isDeleting = true;
    } else if (isDeleting && charIndex === 0) {
      isDeleting = false;
      wordIndex = (wordIndex + 1) % words.length;
      delay = 350;
    }

    setTimeout(typeStep, delay);
  }

  typeStep();
}

/* --------------------------------------------------------------------------
   3. Scroll-Reveal Animations
   -------------------------------------------------------------------------- */
function initScrollReveal() {
  const elements = document.querySelectorAll('.reveal');
  if (!elements.length) return;

  if (!('IntersectionObserver' in window)) {
    elements.forEach((el) => el.classList.add('visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14 }
  );

  elements.forEach((el) => observer.observe(el));
}

/* --------------------------------------------------------------------------
   4. Animated Skill Progress Bars
   -------------------------------------------------------------------------- */
function initSkillBars() {
  const bars = document.querySelectorAll('.skill-fill[data-progress]');
  if (!bars.length) return;

  const animateBar = (bar) => {
    const target = Math.min(100, Math.max(0, Number(bar.dataset.progress) || 0));
    bar.style.width = `${target}%`;
    const percentLabel = bar.closest('.skill-item')?.querySelector('.skill-percent');
    if (percentLabel) percentLabel.textContent = `${target}%`;
  };

  if (!('IntersectionObserver' in window)) {
    bars.forEach(animateBar);
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateBar(entry.target);
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.25 }
  );

  bars.forEach((bar) => observer.observe(bar));
}

/* --------------------------------------------------------------------------
   5. Project Category Filter (Projects Page)
   -------------------------------------------------------------------------- */
function initProjectFilters() {
  const buttons = document.querySelectorAll('.filter-btn');
  const cards = document.querySelectorAll('.project-card');
  if (!buttons.length || !cards.length) return;

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;

      buttons.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');

      cards.forEach((card) => {
        const categories = (card.dataset.category || '').split(' ');
        const shouldShow = filter === 'all' || categories.includes(filter);
        card.classList.toggle('hidden', !shouldShow);
      });
    });
  });
}

/* --------------------------------------------------------------------------
   6. Accessible Project Details Modal (Projects Page)
   -------------------------------------------------------------------------- */
function initProjectModal() {
  const overlay = document.getElementById('project-modal');
  const closeBtn = document.getElementById('modal-close');
  const viewButtons = document.querySelectorAll('[data-project-id]');
  if (!overlay || !viewButtons.length) return;

  // Detailed project data shown inside the modal
  const projectDetails = {
    edupath: {
      title: 'EduPath — Student Career & Education Guidance System',
      category: 'AI & ML • Web Development',
      summary:
        'A student-friendly guidance platform that helps high school and undergraduate learners explore suitable career tracks, higher-education options, and learning roadmaps based on their interests and skills.',
      highlights: [
        'Interactive interest and skill assessment questionnaire.',
        'Personalized career path recommendations with suggested subjects and certifications.',
        'Clean, responsive dashboard built for quick mobile and desktop access.',
        'Structured academic database design using SQL for courses and career mappings.'
      ],
      tech: ['Python', 'HTML5', 'CSS3', 'JavaScript', 'SQL']
    },
    smartpost: {
      title: 'SmartPost — AI Chatbot for the Indian Post Office',
      category: 'AI & ML • Python',
      summary:
        'An intelligent conversational assistant designed to answer everyday Indian Post Office queries—covering Speed Post, savings schemes, parcel guidelines, PIN code lookups, and service timings—in simple language.',
      highlights: [
        'Natural-language intent matching for postal services and frequently asked questions.',
        'Instant step-by-step guidance for tracking procedures and scheme eligibility.',
        'Designed to reduce manual counter inquiries and improve citizen accessibility.',
        'Modular Python backend architecture ready to integrate with live postal APIs.'
      ],
      tech: ['Python', 'NLP / AI', 'HTML5', 'CSS3', 'JavaScript']
    },
    passshield: {
      title: 'PassShield — Password Strength & Security Analyzer',
      category: 'Cybersecurity • Web Development',
      summary:
        'A browser-based cybersecurity utility that evaluates password strength locally without sending sensitive input to any server, highlighting common weaknesses and suggesting stronger passphrase habits.',
      highlights: [
        'Checks length, character variety, repeated patterns, and common dictionary risks.',
        'Visual strength meter with real-time feedback as the user types.',
        'Zero network transmission—100% client-side JavaScript privacy model.',
        'Includes concise cybersecurity best-practice tips for students.'
      ],
      tech: ['HTML5', 'CSS3', 'JavaScript', 'Cybersecurity']
    },
    campusnotes: {
      title: 'CampusNotes Hub — Semester Notes & Study Tracker',
      category: 'Web Development • SQL',
      summary:
        'A centralized academic organizer enabling CSE students to categorize semester subjects, track assignment deadlines, bookmark key study notes, and filter topics before exams.',
      highlights: [
        'Normalized SQL schema for subjects, notes, tags, and semester schedules.',
        'Searchable, mobile-first layout designed for distraction-free revision.',
        'Tracks completed vs. pending lab assignments and internal test prep.',
        'Built with clean semantic HTML and modular CSS.'
      ],
      tech: ['HTML5', 'CSS3', 'JavaScript', 'SQL']
    }
  };

  let lastTrigger = null;

  const titleEl = document.getElementById('modal-title');
  const categoryEl = document.getElementById('modal-category');
  const summaryEl = document.getElementById('modal-summary');
  const listEl = document.getElementById('modal-highlights');
  const tagsEl = document.getElementById('modal-tags');

  const closeModal = () => {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
    if (lastTrigger) lastTrigger.focus();
  };

  viewButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const data = projectDetails[btn.dataset.projectId];
      if (!data) return;

      lastTrigger = btn;
      titleEl.textContent = data.title;
      categoryEl.textContent = data.category;
      summaryEl.textContent = data.summary;

      listEl.innerHTML = '';
      data.highlights.forEach((item) => {
        const li = document.createElement('li');
        li.textContent = item;
        listEl.appendChild(li);
      });

      tagsEl.innerHTML = '';
      data.tech.forEach((tech) => {
        const span = document.createElement('span');
        span.className = 'tag';
        span.textContent = tech;
        tagsEl.appendChild(span);
      });

      overlay.classList.add('open');
      document.body.style.overflow = 'hidden';
      closeBtn.focus();
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', closeModal);

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) closeModal();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && overlay.classList.contains('open')) {
      closeModal();
    }
  });
}

/* --------------------------------------------------------------------------
   7. Contact Form Validation (Contact Page)
   -------------------------------------------------------------------------- */
function initContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const statusBox = document.getElementById('form-status');
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const setFieldError = (inputId, errorId, message) => {
    const input = document.getElementById(inputId);
    const error = document.getElementById(errorId);
    if (!input || !error) return true;

    if (message) {
      input.classList.add('invalid');
      input.setAttribute('aria-invalid', 'true');
      error.textContent = message;
      return false;
    }

    input.classList.remove('invalid');
    input.setAttribute('aria-invalid', 'false');
    error.textContent = '';
    return true;
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const subject = document.getElementById('subject').value.trim();
    const message = document.getElementById('message').value.trim();

    const isNameValid = setFieldError(
      'name',
      'name-error',
      name.length < 2 ? 'Please enter your full name (at least 2 characters).' : ''
    );
    const isEmailValid = setFieldError(
      'email',
      'email-error',
      !emailPattern.test(email) ? 'Please enter a valid email address.' : ''
    );
    const isSubjectValid = setFieldError(
      'subject',
      'subject-error',
      subject.length < 3 ? 'Please enter a subject (at least 3 characters).' : ''
    );
    const isMessageValid = setFieldError(
      'message',
      'message-error',
      message.length < 10 ? 'Please write a message of at least 10 characters.' : ''
    );

    if (isNameValid && isEmailValid && isSubjectValid && isMessageValid) {
      // Save message to localStorage so it appears inside admin.html
      saveContactMessage({
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name,
        email,
        subject,
        message,
        createdAt: new Date().toISOString(),
        read: false
      });

      statusBox.className = 'form-status success';
      statusBox.textContent = `Thank you, ${name}! Your message has been saved and is now visible in the Admin Dashboard.`;
      form.reset();
    } else {
      statusBox.className = 'form-status error';
      statusBox.textContent = 'Please fix the highlighted fields before submitting.';
    }
  });
}

function saveContactMessage(entry) {
  try {
    const existing = JSON.parse(localStorage.getItem(STORAGE_KEYS.messages) || '[]');
    existing.unshift(entry);
    localStorage.setItem(STORAGE_KEYS.messages, JSON.stringify(existing.slice(0, 200)));
  } catch (err) {
    console.warn('Could not save message locally:', err);
  }
}

/* --------------------------------------------------------------------------
   7b. Certificates Gallery & Modal (Certificates Page)
   -------------------------------------------------------------------------- */
function initCertificatesGallery() {
  const grid = document.getElementById('certificates-grid');
  if (!grid) return;

  const emptyState = document.getElementById('certificates-empty');
  const filterButtons = document.querySelectorAll('.cert-filter-btn');
  const overlay = document.getElementById('cert-modal');
  const closeBtn = document.getElementById('cert-modal-close');

  let activeFilter = 'all';
  let lastTrigger = null;
  let cachedCertificates = [];

  const getCertificates = async () => {
    if (window.CertStore && typeof window.CertStore.getAll === 'function') {
      try {
        return await window.CertStore.getAll();
      } catch {
        // fallback below
      }
    }
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.certificates) || '[]');
    } catch {
      return [];
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Date not specified';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const categoryLabels = {
    ai: 'AI & ML',
    security: 'Cybersecurity',
    web: 'Web Dev',
    python: 'Python',
    hackathon: 'Hackathon',
    other: 'Other'
  };

  const closeCertModal = () => {
    if (!overlay) return;
    overlay.classList.remove('open');
    document.body.style.overflow = '';
    if (lastTrigger) lastTrigger.focus();
  };

  const openCertModal = (cert, triggerBtn) => {
    if (!overlay) return;
    lastTrigger = triggerBtn;
    document.getElementById('cert-modal-category').textContent = categoryLabels[cert.category] || 'Certificate';
    document.getElementById('cert-modal-title').textContent = cert.title;
    document.getElementById('cert-modal-issuer').textContent = `Issued by ${cert.issuer} • ${formatDate(cert.date)}`;
    document.getElementById('cert-modal-desc').textContent = cert.description || 'Verified certificate uploaded via the Admin Dashboard.';

    const idEl = document.getElementById('cert-modal-id');
    if (cert.credentialId) {
      idEl.textContent = `Credential ID: ${cert.credentialId}`;
      idEl.style.display = 'block';
    } else {
      idEl.style.display = 'none';
    }

    const isPdf = cert.fileType === 'application/pdf' || (cert.imageData && cert.imageData.startsWith('data:application/pdf'));
    const imgEl = document.getElementById('cert-modal-img');
    const dlEl = document.getElementById('cert-modal-download');

    if (cert.imageData && isPdf) {
      imgEl.style.display = 'none';
      if (dlEl) {
        dlEl.href = cert.imageData;
        dlEl.download = cert.fileName || `${cert.title.replace(/[^a-z0-9]+/gi, '_')}.pdf`;
        dlEl.style.display = 'inline-flex';
      }
    } else if (cert.imageData) {
      imgEl.src = cert.imageData;
      imgEl.alt = `${cert.title} certificate`;
      imgEl.style.display = 'block';
      if (dlEl) dlEl.style.display = 'none';
    } else {
      imgEl.style.display = 'none';
      if (dlEl) dlEl.style.display = 'none';
    }

    const linkEl = document.getElementById('cert-modal-link');
    if (cert.credentialUrl && /^https?:\/\//i.test(cert.credentialUrl)) {
      linkEl.href = cert.credentialUrl;
      linkEl.style.display = 'inline-flex';
    } else {
      linkEl.style.display = 'none';
    }

    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    if (closeBtn) closeBtn.focus();
  };

  const render = () => {
    const allCerts = cachedCertificates;
    const filtered = activeFilter === 'all'
      ? allCerts
      : allCerts.filter((c) => c.category === activeFilter);

    grid.innerHTML = '';

    if (emptyState) {
      emptyState.style.display = filtered.length === 0 ? 'block' : 'none';
      const emptyMsg = document.getElementById('certificates-empty-msg');
      if (emptyMsg) {
        emptyMsg.textContent = allCerts.length === 0
          ? 'No certificates added yet. Open the Admin Dashboard to upload your certificates and they will appear here automatically.'
          : 'No certificates match this category yet.';
      }
    }

    filtered.forEach((cert) => {
      const card = document.createElement('article');
      card.className = 'card cert-card reveal visible';

      const thumbWrap = document.createElement('div');
      thumbWrap.className = 'cert-thumb-wrap';
      const isPdf = cert.fileType === 'application/pdf' || (cert.imageData && cert.imageData.startsWith('data:application/pdf'));
      if (isPdf) {
        const icon = document.createElement('div');
        icon.style.textAlign = 'center';
        icon.innerHTML = '<div style="font-size:2.6rem;">&#128196;</div><div style="font-size:0.82rem;font-weight:700;color:var(--cyan);letter-spacing:0.08em;margin-top:0.25rem;">PDF CERTIFICATE</div>';
        thumbWrap.appendChild(icon);
      } else if (cert.imageData) {
        const img = document.createElement('img');
        img.src = cert.imageData;
        img.alt = `${cert.title} certificate preview`;
        thumbWrap.appendChild(img);
      } else {
        const icon = document.createElement('span');
        icon.className = 'cert-placeholder-icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = '🏅';
        thumbWrap.appendChild(icon);
      }

      const body = document.createElement('div');
      body.className = 'cert-body';

      const meta = document.createElement('p');
      meta.className = 'project-meta';
      meta.textContent = `${categoryLabels[cert.category] || 'Certificate'} • ${formatDate(cert.date)}`;

      const title = document.createElement('h3');
      title.textContent = cert.title;

      const issuer = document.createElement('p');
      issuer.textContent = `Issued by ${cert.issuer}`;

      const tags = document.createElement('div');
      tags.className = 'tag-list';
      const catTag = document.createElement('span');
      catTag.className = 'tag';
      catTag.textContent = categoryLabels[cert.category] || 'Certificate';
      tags.appendChild(catTag);
      if (cert.credentialId) {
        const idTag = document.createElement('span');
        idTag.className = 'tag tag-purple';
        idTag.textContent = `ID: ${cert.credentialId}`;
        tags.appendChild(idTag);
      }

      const footer = document.createElement('div');
      footer.className = 'card-footer';
      const viewBtn = document.createElement('button');
      viewBtn.type = 'button';
      viewBtn.className = 'btn btn-primary btn-sm';
      viewBtn.textContent = 'View Certificate';
      viewBtn.addEventListener('click', () => openCertModal(cert, viewBtn));
      footer.appendChild(viewBtn);

      if (cert.credentialUrl && /^https?:\/\//i.test(cert.credentialUrl)) {
        const verifyLink = document.createElement('a');
        verifyLink.href = cert.credentialUrl;
        verifyLink.target = '_blank';
        verifyLink.rel = 'noopener noreferrer';
        verifyLink.className = 'btn btn-secondary btn-sm';
        verifyLink.textContent = 'Verify ↗';
        footer.appendChild(verifyLink);
      }

      body.append(meta, title, issuer, tags, footer);
      card.append(thumbWrap, body);
      grid.appendChild(card);
    });
  };

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter;
      filterButtons.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      render();
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', closeCertModal);
  if (overlay) {
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) closeCertModal();
    });
  }
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && overlay && overlay.classList.contains('open')) {
      closeCertModal();
    }
  });

  getCertificates().then((list) => {
    cachedCertificates = list;
    render();
  });
}

/* --------------------------------------------------------------------------
   11. Local Visitor Analytics Tracker (skips admin.html)
   -------------------------------------------------------------------------- */
function initVisitorTracker() {
  const path = window.location.pathname || '';
  const pageName = path.split('/').pop() || 'index.html';
  if (pageName.toLowerCase() === 'admin.html') return;

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.visitors);
    const data = raw ? JSON.parse(raw) : { totalViews: 0, sessions: 0, pageCounts: {}, visits: [] };

    data.totalViews = (data.totalViews || 0) + 1;
    data.pageCounts = data.pageCounts || {};
    data.pageCounts[pageName] = (data.pageCounts[pageName] || 0) + 1;

    if (!sessionStorage.getItem('bandhavya_session_active')) {
      sessionStorage.setItem('bandhavya_session_active', '1');
      data.sessions = (data.sessions || 0) + 1;
    }

    const ua = navigator.userAgent || '';
    const device = /Mobi|Android|iPhone/i.test(ua)
      ? 'Mobile'
      : /iPad|Tablet/i.test(ua)
        ? 'Tablet'
        : 'Desktop';

    let referrerLabel = 'Direct';
    if (document.referrer) {
      try {
        referrerLabel = new URL(document.referrer).hostname || document.referrer;
      } catch {
        referrerLabel = document.referrer.slice(0, 40);
      }
    }

    data.visits = Array.isArray(data.visits) ? data.visits : [];
    data.visits.unshift({
      page: pageName,
      timestamp: new Date().toISOString(),
      device,
      referrer: referrerLabel
    });
    data.visits = data.visits.slice(0, 200);

    localStorage.setItem(STORAGE_KEYS.visitors, JSON.stringify(data));
  } catch (err) {
    console.warn('Visitor tracking skipped:', err);
  }
}

/* --------------------------------------------------------------------------
   8. Print / Save as PDF Button (Resume & Bio-data Pages)
   -------------------------------------------------------------------------- */
function initPrintButtons() {
  document.querySelectorAll('[data-print]').forEach((button) => {
    button.addEventListener('click', () => window.print());
  });
}

/* --------------------------------------------------------------------------
   9. Copy Email Helper
   -------------------------------------------------------------------------- */
function initCopyButtons() {
  document.querySelectorAll('[data-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      const value = button.dataset.copy;
      const originalText = button.textContent;
      try {
        await navigator.clipboard.writeText(value);
        button.textContent = 'Copied!';
        setTimeout(() => {
          button.textContent = originalText;
        }, 1800);
      } catch {
        button.textContent = value;
      }
    });
  });
}

/* --------------------------------------------------------------------------
   10. Footer Year & Back-to-Top Button
   -------------------------------------------------------------------------- */
function initFooterUtilities() {
  const yearEl = document.getElementById('current-year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  const backToTop = document.getElementById('back-to-top');
  if (!backToTop) return;

  window.addEventListener('scroll', () => {
    backToTop.classList.toggle('show', window.scrollY > 320);
  });

  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

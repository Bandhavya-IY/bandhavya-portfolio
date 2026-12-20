/* ==========================================================================
   Bandhavya I Y — Admin Dashboard Logic (admin.html)
   Pure Vanilla JS using localStorage (no backend required).
   Note: localStorage stores data inside THIS browser only.
   Default passcode: 2026 (customizable in Settings tab).
   ========================================================================== */

const ADMIN_KEYS = {
  visitors: 'bandhavya_visitors_v1',
  messages: 'bandhavya_messages_v1',
  certificates: 'bandhavya_certificates_v1',
  adminPin: 'bandhavya_admin_pin_v1',
  adminSession: 'bandhavya_admin_unlocked'
};

const DEFAULT_PIN = '2026';
const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB max via IndexedDB
const MAX_IMAGE_INPUT_BYTES = 25 * 1024 * 1024; // Accept up to 25 MB images (auto-compressed!)

const CATEGORY_LABELS = {
  ai: 'AI & ML',
  security: 'Cybersecurity',
  web: 'Web Dev',
  python: 'Python',
  hackathon: 'Hackathon',
  other: 'Other'
};

let currentCertImageData = '';
let currentCertFileType = '';
let currentCertFileName = '';
let isProcessingCertFile = false;
let editingCertId = null;
let messageFilter = 'all';
let messageSearchQuery = '';
let visitorSearchQuery = '';

document.addEventListener('DOMContentLoaded', () => {
  initAuthGate();
  initAdminTabs();
  initMessageControls();
  initCertificateForm();
  initVisitorControls();
  initSettingsControls();
});

/* --------------------------------------------------------------------------
   Helpers
   -------------------------------------------------------------------------- */
function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getVisitors() {
  return readJSON(ADMIN_KEYS.visitors, { totalViews: 0, sessions: 0, pageCounts: {}, visits: [] });
}

function getMessages() {
  return readJSON(ADMIN_KEYS.messages, []);
}

async function getCertificatesAsync() {
  if (window.CertStore && typeof window.CertStore.getAll === 'function') {
    return window.CertStore.getAll();
  }
  return readJSON(ADMIN_KEYS.certificates, []);
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatDateOnly(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function showToast(msg) {
  const toast = document.getElementById('admin-toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function csvCell(val) {
  const str = String(val ?? '').replace(/"/g, '""');
  return `"${str}"`;
}

async function hashPasscode(pin) {
  if (window.crypto && crypto.subtle) {
    const buf = new TextEncoder().encode(`bandhavya_salt_${pin}`);
    const hash = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `plain_${pin}`;
}

/* --------------------------------------------------------------------------
   1. Local Passcode Gate (Demo UI Lock — not server-grade auth)
   -------------------------------------------------------------------------- */
function initAuthGate() {
  const gate = document.getElementById('admin-gate');
  const dashboard = document.getElementById('admin-dashboard');
  const form = document.getElementById('admin-login-form');
  const errorEl = document.getElementById('admin-login-error');
  const logoutBtn = document.getElementById('admin-logout-btn');

  const unlock = () => {
    gate.style.display = 'none';
    dashboard.style.display = 'block';
    sessionStorage.setItem(ADMIN_KEYS.adminSession, '1');
    renderAll();
  };

  if (sessionStorage.getItem(ADMIN_KEYS.adminSession) === '1') {
    unlock();
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const entered = document.getElementById('admin-pin-input').value.trim();
    const savedHash = localStorage.getItem(ADMIN_KEYS.adminPin);
    const enteredHash = await hashPasscode(entered);

    const isValid = savedHash ? enteredHash === savedHash : entered === DEFAULT_PIN;
    if (isValid) {
      errorEl.textContent = '';
      form.reset();
      unlock();
      showToast('Admin Dashboard unlocked');
    } else {
      errorEl.textContent = 'Incorrect passcode. Default passcode is 2026.';
    }
  });

  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      sessionStorage.removeItem(ADMIN_KEYS.adminSession);
      dashboard.style.display = 'none';
      gate.style.display = 'block';
      showToast('Dashboard locked');
    });
  }
}

/* --------------------------------------------------------------------------
   2. Tabs & Master Render
   -------------------------------------------------------------------------- */
function initAdminTabs() {
  const tabs = document.querySelectorAll('.admin-tab');
  const panels = document.querySelectorAll('.admin-panel');

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const targetId = tab.dataset.tab;
      tabs.forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      panels.forEach((p) => p.classList.remove('active'));

      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      const panel = document.getElementById(targetId);
      if (panel) panel.classList.add('active');
    });
  });
}

async function renderAll() {
  const visitors = getVisitors();
  const messages = getMessages();
  const certificates = await getCertificatesAsync();
  const unreadCount = messages.filter((m) => !m.read).length;

  // Update KPI Cards
  document.getElementById('kpi-views').textContent = String(visitors.totalViews || 0);
  document.getElementById('kpi-sessions').textContent = String(visitors.sessions || 0);
  document.getElementById('kpi-messages').textContent = String(messages.length);
  document.getElementById('kpi-unread-sub').textContent = `${unreadCount} unread`;
  document.getElementById('kpi-certs').textContent = String(certificates.length);

  // Unread badge on Messages tab
  const badge = document.getElementById('messages-unread-badge');
  if (badge) {
    badge.textContent = String(unreadCount);
    badge.style.display = unreadCount > 0 ? 'inline-grid' : 'none';
  }

  // Storage engine badge
  const storageBadge = document.getElementById('cert-storage-badge');
  if (storageBadge && window.CertStore) {
    const engine = await window.CertStore.getEngineName();
    storageBadge.textContent = `Storage: ${engine} (${engine === 'IndexedDB' ? 'large files OK' : 'limited ~5 MB'})`;
  }

  renderPageChart('overview-page-chart', visitors.pageCounts || {});
  renderPageChart('visitors-page-chart', visitors.pageCounts || {});
  renderOverviewRecentMessages(messages);
  renderVisitorsTable(visitors.visits || []);
  renderMessagesList(messages);
  renderCertificatesAdminList(certificates);
}

/* --------------------------------------------------------------------------
   3. Overview Bar Chart & Recent Messages
   -------------------------------------------------------------------------- */
function renderPageChart(containerId, pageCounts) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const entries = Object.entries(pageCounts).sort((a, b) => b[1] - a[1]);
  container.innerHTML = '';

  if (entries.length === 0) {
    const p = document.createElement('p');
    p.style.color = 'var(--text-muted)';
    p.textContent = 'No visits recorded yet. Open Home, Resume, or Projects to see live stats.';
    container.appendChild(p);
    return;
  }

  const maxVal = Math.max(...entries.map(([, count]) => count), 1);
  entries.forEach(([page, count]) => {
    const row = document.createElement('div');
    row.className = 'bar-row';

    const label = document.createElement('span');
    label.className = 'bar-label';
    label.textContent = page;

    const track = document.createElement('div');
    track.className = 'bar-track';

    const fill = document.createElement('div');
    fill.className = 'bar-fill';
    fill.style.width = `${Math.round((count / maxVal) * 100)}%`;
    track.appendChild(fill);

    const num = document.createElement('span');
    num.className = 'bar-count';
    num.textContent = String(count);

    row.append(label, track, num);
    container.appendChild(row);
  });
}

function renderOverviewRecentMessages(messages) {
  const container = document.getElementById('overview-recent-messages');
  if (!container) return;
  container.innerHTML = '';

  const latest = messages.slice(0, 3);
  if (latest.length === 0) {
    const p = document.createElement('p');
    p.style.color = 'var(--text-muted)';
    p.textContent = 'No messages yet. Submissions from Contact Me will appear here automatically.';
    container.appendChild(p);
    return;
  }

  latest.forEach((msg) => {
    const item = document.createElement('div');
    item.style.padding = '0.85rem 0';
    item.style.borderBottom = '1px solid var(--border-subtle)';

    const top = document.createElement('div');
    top.style.display = 'flex';
    top.style.justifyContent = 'space-between';
    top.style.gap = '0.5rem';

    const name = document.createElement('strong');
    name.style.color = 'var(--text-primary)';
    name.textContent = msg.name;

    const time = document.createElement('span');
    time.className = 'message-time';
    time.textContent = formatDateTime(msg.createdAt);

    top.append(name, time);

    const subj = document.createElement('p');
    subj.style.fontSize = '0.9rem';
    subj.style.color = msg.read ? 'var(--text-muted)' : 'var(--cyan)';
    subj.textContent = msg.subject;

    item.append(top, subj);
    container.appendChild(item);
  });
}

/* --------------------------------------------------------------------------
   4. Visitors Tab
   -------------------------------------------------------------------------- */
function initVisitorControls() {
  const search = document.getElementById('visitor-search');
  const exportBtn = document.getElementById('export-visitors-btn');
  const resetBtn = document.getElementById('reset-visitors-btn');

  if (search) {
    search.addEventListener('input', (e) => {
      visitorSearchQuery = e.target.value.trim().toLowerCase();
      renderVisitorsTable(getVisitors().visits || []);
    });
  }

  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      const visits = getVisitors().visits || [];
      if (!visits.length) {
        showToast('No visitor data to export');
        return;
      }
      const rows = [['Timestamp', 'Page', 'Device', 'Referrer'].map(csvCell).join(',')];
      visits.forEach((v) => {
        rows.push([v.timestamp, v.page, v.device, v.referrer].map(csvCell).join(','));
      });
      downloadFile('portfolio-visitors.csv', rows.join('\n'), 'text/csv;charset=utf-8');
      showToast('Visitors exported to CSV');
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (!confirm('Reset all recorded visitor analytics in this browser?')) return;
      writeJSON(ADMIN_KEYS.visitors, { totalViews: 0, sessions: 0, pageCounts: {}, visits: [] });
      renderAll();
      showToast('Visitor stats cleared');
    });
  }
}

function renderVisitorsTable(visits) {
  const tbody = document.getElementById('visitors-table-body');
  if (!tbody) return;
  tbody.innerHTML = '';

  const filtered = visitorSearchQuery
    ? visits.filter((v) =>
        `${v.page} ${v.device} ${v.referrer}`.toLowerCase().includes(visitorSearchQuery)
      )
    : visits;

  if (filtered.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 4;
    td.style.color = 'var(--text-muted)';
    td.textContent = visits.length === 0 ? 'No visits recorded yet.' : 'No visits match your search.';
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  filtered.forEach((visit) => {
    const tr = document.createElement('tr');
    [formatDateTime(visit.timestamp), visit.page, visit.device, visit.referrer].forEach((val) => {
      const td = document.createElement('td');
      td.textContent = val || '—';
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
}

/* --------------------------------------------------------------------------
   5. Contact Messages Tab
   -------------------------------------------------------------------------- */
function initMessageControls() {
  const search = document.getElementById('message-search');
  const filters = document.querySelectorAll('.msg-filter-btn');
  const exportBtn = document.getElementById('export-messages-btn');
  const clearBtn = document.getElementById('clear-messages-btn');

  if (search) {
    search.addEventListener('input', (e) => {
      messageSearchQuery = e.target.value.trim().toLowerCase();
      renderMessagesList(getMessages());
    });
  }

  filters.forEach((btn) => {
    btn.addEventListener('click', () => {
      messageFilter = btn.dataset.filter;
      filters.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderMessagesList(getMessages());
    });
  });

  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      const messages = getMessages();
      if (!messages.length) {
        showToast('No messages to export');
        return;
      }
      const rows = [['Date', 'Name', 'Email', 'Subject', 'Message', 'Status'].map(csvCell).join(',')];
      messages.forEach((m) => {
        rows.push([
          m.createdAt,
          m.name,
          m.email,
          m.subject,
          m.message,
          m.read ? 'Read' : 'Unread'
        ].map(csvCell).join(','));
      });
      downloadFile('portfolio-messages.csv', rows.join('\n'), 'text/csv;charset=utf-8');
      showToast('Messages exported to CSV');
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (!confirm('Delete all stored contact messages?')) return;
      writeJSON(ADMIN_KEYS.messages, []);
      renderAll();
      showToast('All messages deleted');
    });
  }
}

function renderMessagesList(messages) {
  const container = document.getElementById('messages-list');
  if (!container) return;
  container.innerHTML = '';

  const filtered = messages.filter((m) => {
    if (messageFilter === 'unread' && m.read) return false;
    if (messageFilter === 'read' && !m.read) return false;
    if (messageSearchQuery) {
      return `${m.name} ${m.email} ${m.subject} ${m.message}`
        .toLowerCase()
        .includes(messageSearchQuery);
    }
    return true;
  });

  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'card card-static text-center';
    const p = document.createElement('p');
    p.textContent = messages.length === 0
      ? 'No contact messages yet. Try submitting the form on contact.html to see it appear here instantly!'
      : 'No messages match the current filter.';
    empty.appendChild(p);
    container.appendChild(empty);
    return;
  }

  filtered.forEach((msg) => {
    const card = document.createElement('article');
    card.className = `card card-static message-card ${msg.read ? 'read' : 'unread'}`;

    const head = document.createElement('div');
    head.className = 'message-head';

    const senderWrap = document.createElement('div');
    const sender = document.createElement('span');
    sender.className = 'message-sender';
    sender.textContent = msg.name;

    const pill = document.createElement('span');
    pill.className = `status-pill ${msg.read ? 'read' : 'unread'}`;
    pill.textContent = msg.read ? 'Read' : 'Unread';

    const emailLine = document.createElement('div');
    emailLine.style.fontSize = '0.88rem';
    emailLine.style.color = 'var(--cyan)';
    emailLine.textContent = msg.email;

    senderWrap.append(sender, pill, emailLine);

    const time = document.createElement('span');
    time.className = 'message-time';
    time.textContent = formatDateTime(msg.createdAt);

    head.append(senderWrap, time);

    const subj = document.createElement('h3');
    subj.style.fontSize = '1.05rem';
    subj.style.marginBottom = '0.4rem';
    subj.textContent = msg.subject;

    const body = document.createElement('p');
    body.style.color = 'var(--text-body)';
    body.style.whiteSpace = 'pre-wrap';
    body.textContent = msg.message;

    const actions = document.createElement('div');
    actions.className = 'message-actions';

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'btn btn-secondary btn-sm';
    toggleBtn.textContent = msg.read ? 'Mark Unread' : 'Mark Read';
    toggleBtn.addEventListener('click', () => {
      const updated = getMessages().map((item) =>
        item.id === msg.id ? { ...item, read: !item.read } : item
      );
      writeJSON(ADMIN_KEYS.messages, updated);
      renderAll();
    });

    const replyLink = document.createElement('a');
    replyLink.className = 'btn btn-primary btn-sm';
    replyLink.href = `mailto:${encodeURIComponent(msg.email)}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`;
    replyLink.textContent = 'Reply via Email';

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger btn-sm';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => {
      if (!confirm(`Delete message from ${msg.name}?`)) return;
      const updated = getMessages().filter((item) => item.id !== msg.id);
      writeJSON(ADMIN_KEYS.messages, updated);
      renderAll();
      showToast('Message deleted');
    });

    actions.append(toggleBtn, replyLink, delBtn);
    card.append(head, subj, body, actions);
    container.appendChild(card);
  });
}

/* --------------------------------------------------------------------------
   6. Certificates Manager Tab (Add / Edit / Auto-Compress Image & PDF / Delete)
   -------------------------------------------------------------------------- */
function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function compressImageFile(file, maxDimension = 1400, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('This image format could not be processed. Try JPG or PNG.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected PDF file.'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
}

function normalizeUrl(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+/i.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
}

function initCertificateForm() {
  const form = document.getElementById('cert-form');
  const fileInput = document.getElementById('cert-image');
  const preview = document.getElementById('cert-upload-preview');
  const pdfBadge = document.getElementById('cert-pdf-badge');
  const fileInfo = document.getElementById('cert-file-info');
  const cancelEditBtn = document.getElementById('cert-cancel-edit');
  const formHeading = document.getElementById('cert-form-heading');
  const submitBtn = document.getElementById('cert-submit-btn');
  const statusEl = document.getElementById('cert-form-status');
  if (!form) return;

  const defaultFileHint = 'Photos are auto-compressed for fast loading. PDFs up to 15 MB are stored directly in browser IndexedDB.';

  const resetCertForm = () => {
    form.reset();
    currentCertImageData = '';
    currentCertFileType = '';
    currentCertFileName = '';
    isProcessingCertFile = false;
    editingCertId = null;
    preview.src = '';
    preview.classList.remove('show');
    if (pdfBadge) {
      pdfBadge.style.display = 'none';
      pdfBadge.textContent = '';
    }
    if (fileInfo) fileInfo.textContent = defaultFileHint;
    formHeading.textContent = 'Add New Certificate';
    submitBtn.textContent = 'Save Certificate';
    submitBtn.disabled = false;
    cancelEditBtn.style.display = 'none';
  };

  const clearStatus = () => {
    statusEl.className = 'form-status';
    statusEl.textContent = '';
  };

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;

    clearStatus();
    preview.src = '';
    preview.classList.remove('show');
    if (pdfBadge) {
      pdfBadge.style.display = 'none';
      pdfBadge.textContent = '';
    }

    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    const isImage = file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(file.name);

    if (!isImage && !isPdf) {
      statusEl.className = 'form-status error';
      statusEl.textContent = 'Unsupported file type. Please choose a JPG, PNG, WEBP, or PDF certificate.';
      fileInput.value = '';
      return;
    }

    isProcessingCertFile = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Processing file...';

    try {
      if (isPdf) {
        if (file.size > MAX_PDF_BYTES) {
          throw new Error(`PDF is ${formatBytes(file.size)} (over 15 MB limit). Please upload it to Google Drive and paste the link in Verification / PDF Link above.`);
        }
        currentCertImageData = await readFileAsDataURL(file);
        currentCertFileType = 'application/pdf';
        currentCertFileName = file.name;
        if (pdfBadge) {
          pdfBadge.textContent = `PDF ready: ${file.name} (${formatBytes(file.size)})`;
          pdfBadge.style.display = 'block';
        }
        if (fileInfo) fileInfo.textContent = 'PDF attached and ready to save.';
      } else {
        if (file.size > MAX_IMAGE_INPUT_BYTES) {
          throw new Error('Image is larger than 25 MB. Please choose a smaller photo.');
        }
        const compressed = await compressImageFile(file, 1400, 0.8);
        const approxBytes = Math.round((compressed.length * 3) / 4);
        currentCertImageData = compressed;
        currentCertFileType = 'image/jpeg';
        currentCertFileName = file.name;
        preview.src = currentCertImageData;
        preview.classList.add('show');
        if (fileInfo) {
          fileInfo.textContent = `Image ready — optimized from ${formatBytes(file.size)} to ~${formatBytes(approxBytes)}.`;
        }
      }
    } catch (err) {
      currentCertImageData = '';
      currentCertFileType = '';
      currentCertFileName = '';
      fileInput.value = '';
      statusEl.className = 'form-status error';
      statusEl.textContent = err.message || 'Could not process the selected file.';
    } finally {
      isProcessingCertFile = false;
      submitBtn.disabled = false;
      submitBtn.textContent = editingCertId ? 'Update Certificate' : 'Save Certificate';
    }
  });

  cancelEditBtn.addEventListener('click', () => {
    resetCertForm();
    clearStatus();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isProcessingCertFile) {
      statusEl.className = 'form-status error';
      statusEl.textContent = 'Please wait a moment while your certificate file finishes processing.';
      return;
    }

    const titleInput = document.getElementById('cert-title');
    const issuerInput = document.getElementById('cert-issuer');
    const title = titleInput.value.trim();
    const issuer = issuerInput.value.trim();
    const date = document.getElementById('cert-date').value;
    const category = document.getElementById('cert-category').value;
    const credentialId = document.getElementById('cert-id').value.trim();
    const rawUrl = document.getElementById('cert-url').value;
    const credentialUrl = normalizeUrl(rawUrl);
    const description = document.getElementById('cert-desc').value.trim();

    titleInput.classList.toggle('invalid', title.length < 2);
    issuerInput.classList.toggle('invalid', issuer.length < 2);

    if (title.length < 2 || issuer.length < 2) {
      statusEl.className = 'form-status error';
      statusEl.textContent = 'Please fill in both Certificate Title and Issuing Organization (highlighted in red).';
      statusEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }

    if (credentialUrl && !/^https?:\/\//i.test(credentialUrl)) {
      statusEl.className = 'form-status error';
      statusEl.textContent = 'Verification URL must be a valid web link (e.g., https://coursera.org/verify/...).';
      statusEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }

    const entry = {
      id: editingCertId || `cert_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title,
      issuer,
      date,
      category,
      credentialId,
      credentialUrl,
      description,
      imageData: currentCertImageData,
      fileType: currentCertFileType,
      fileName: currentCertFileName,
      savedAt: Date.now()
    };

    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';

    try {
      const result = await window.CertStore.save(entry);
      const wasEditing = Boolean(editingCertId);
      resetCertForm();
      statusEl.className = 'form-status success';
      statusEl.textContent = wasEditing
        ? `Certificate updated in ${result.engine}! View it on the Certificates page.`
        : `Certificate saved in ${result.engine}! Open the Certificates page to see it live.`;
      showToast(wasEditing ? 'Certificate updated' : 'Certificate saved');
      await renderAll();
      statusEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      statusEl.className = 'form-status error';
      statusEl.textContent = err.message || 'Could not save certificate. Please try a smaller file or paste a Google Drive link.';
      statusEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = editingCertId ? 'Update Certificate' : 'Save Certificate';
    }
  });

  // Expose edit loader to renderCertificatesAdminList
  window._loadCertificateForEdit = (cert) => {
    editingCertId = cert.id;
    currentCertImageData = cert.imageData || '';
    currentCertFileType = cert.fileType || (currentCertImageData.startsWith('data:application/pdf') ? 'application/pdf' : 'image/jpeg');
    currentCertFileName = cert.fileName || '';
    document.getElementById('cert-title').value = cert.title || '';
    document.getElementById('cert-issuer').value = cert.issuer || '';
    document.getElementById('cert-date').value = cert.date || '';
    document.getElementById('cert-category').value = cert.category || 'other';
    document.getElementById('cert-id').value = cert.credentialId || '';
    document.getElementById('cert-url').value = cert.credentialUrl || '';
    document.getElementById('cert-desc').value = cert.description || '';

    preview.src = '';
    preview.classList.remove('show');
    if (pdfBadge) pdfBadge.style.display = 'none';

    if (currentCertImageData && currentCertFileType === 'application/pdf') {
      if (pdfBadge) {
        pdfBadge.textContent = `PDF attached: ${currentCertFileName || 'certificate.pdf'}`;
        pdfBadge.style.display = 'block';
      }
    } else if (currentCertImageData) {
      preview.src = currentCertImageData;
      preview.classList.add('show');
    }

    formHeading.textContent = 'Edit Certificate';
    submitBtn.textContent = 'Update Certificate';
    cancelEditBtn.style.display = 'inline-flex';
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
}

function renderCertificatesAdminList(certs) {
  const container = document.getElementById('admin-certs-list');
  if (!container) return;
  container.innerHTML = '';

  if (certs.length === 0) {
    const p = document.createElement('p');
    p.style.color = 'var(--text-muted)';
    p.textContent = 'No certificates uploaded yet. Use the form above to add your first certificate.';
    container.appendChild(p);
    return;
  }

  certs.forEach((cert) => {
    const row = document.createElement('div');
    row.className = 'admin-cert-row';

    const thumb = document.createElement('div');
    thumb.className = 'admin-cert-thumb';
    const isPdf = cert.fileType === 'application/pdf' || (cert.imageData && cert.imageData.startsWith('data:application/pdf'));
    if (isPdf) {
      thumb.textContent = 'PDF';
      thumb.style.fontSize = '0.9rem';
      thumb.style.fontWeight = '700';
      thumb.style.color = 'var(--cyan)';
    } else if (cert.imageData) {
      const img = document.createElement('img');
      img.src = cert.imageData;
      img.alt = `${cert.title} thumbnail`;
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'cover';
      thumb.appendChild(img);
    } else {
      thumb.textContent = '🏅';
    }

    const info = document.createElement('div');
    const title = document.createElement('strong');
    title.style.color = 'var(--text-primary)';
    title.textContent = cert.title;

    const meta = document.createElement('p');
    meta.style.fontSize = '0.86rem';
    meta.style.color = 'var(--text-muted)';
    meta.textContent = `${cert.issuer} • ${CATEGORY_LABELS[cert.category] || 'Other'} • ${formatDateOnly(cert.date)}`;
    info.append(title, meta);

    const actions = document.createElement('div');
    actions.className = 'btn-group';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-secondary btn-sm';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => window._loadCertificateForEdit(cert));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger btn-sm';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', async () => {
      if (!confirm(`Delete certificate "${cert.title}"?`)) return;
      await window.CertStore.remove(cert.id);
      await renderAll();
      showToast('Certificate deleted');
    });

    actions.append(editBtn, delBtn);
    row.append(thumb, info, actions);
    container.appendChild(row);
  });
}

/* --------------------------------------------------------------------------
   7. Settings Tab (Change PIN, Backup/Restore, Sample Data, Reset)
   -------------------------------------------------------------------------- */
function initSettingsControls() {
  const pinForm = document.getElementById('pin-change-form');
  const pinStatus = document.getElementById('pin-change-status');
  const exportJsonBtn = document.getElementById('export-backup-btn');
  const importInput = document.getElementById('import-backup-input');
  const sampleBtn = document.getElementById('load-sample-btn');
  const wipeBtn = document.getElementById('wipe-all-btn');

  if (pinForm) {
    pinForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const newPin = document.getElementById('new-pin-input').value.trim();
      const confirmPin = document.getElementById('confirm-pin-input').value.trim();

      if (newPin.length < 4) {
        pinStatus.className = 'form-status error';
        pinStatus.textContent = 'Passcode must be at least 4 characters.';
        return;
      }
      if (newPin !== confirmPin) {
        pinStatus.className = 'form-status error';
        pinStatus.textContent = 'Passcodes do not match.';
        return;
      }

      localStorage.setItem(ADMIN_KEYS.adminPin, await hashPasscode(newPin));
      pinForm.reset();
      pinStatus.className = 'form-status success';
      pinStatus.textContent = 'Passcode updated for this browser!';
      showToast('Passcode updated');
    });
  }

  if (exportJsonBtn) {
    exportJsonBtn.addEventListener('click', async () => {
      const backup = {
        exportedAt: new Date().toISOString(),
        visitors: getVisitors(),
        messages: getMessages(),
        certificates: await getCertificatesAsync()
      };
      downloadFile('bandhavya-portfolio-backup.json', JSON.stringify(backup, null, 2), 'application/json');
      showToast('Backup JSON downloaded');
    });
  }

  if (importInput) {
    importInput.addEventListener('change', () => {
      const file = importInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(String(reader.result || '{}'));
          if (parsed.visitors) writeJSON(ADMIN_KEYS.visitors, parsed.visitors);
          if (Array.isArray(parsed.messages)) writeJSON(ADMIN_KEYS.messages, parsed.messages);
          if (Array.isArray(parsed.certificates)) await window.CertStore.replaceAll(parsed.certificates);
          await renderAll();
          showToast('Backup restored successfully');
        } catch {
          showToast('Invalid backup JSON file');
        }
        importInput.value = '';
      };
      reader.readAsText(file);
    });
  }

  if (sampleBtn) {
    sampleBtn.addEventListener('click', () => {
      if (!confirm('Load sample visitor stats and 2 demo messages for testing/presentation? (Does not remove your certificates.)')) return;
      const now = Date.now();
      writeJSON(ADMIN_KEYS.visitors, {
        totalViews: 42,
        sessions: 18,
        pageCounts: {
          'index.html': 15,
          'projects.html': 9,
          'resume.html': 8,
          'about.html': 4,
          'biodata.html': 3,
          'certificates.html': 2,
          'contact.html': 1
        },
        visits: [
          { page: 'index.html', timestamp: new Date(now - 5 * 60000).toISOString(), device: 'Desktop', referrer: 'Direct' },
          { page: 'projects.html', timestamp: new Date(now - 14 * 60000).toISOString(), device: 'Mobile', referrer: 'linkedin.com' },
          { page: 'resume.html', timestamp: new Date(now - 42 * 60000).toISOString(), device: 'Desktop', referrer: 'github.com' },
          { page: 'biodata.html', timestamp: new Date(now - 120 * 60000).toISOString(), device: 'Tablet', referrer: 'Direct' }
        ]
      });
      const existingMsgs = getMessages();
      const sampleMsgs = [
        {
          id: `sample_1_${now}`,
          name: 'Demo Recruiter',
          email: 'recruiter@example.com',
          subject: 'Sample: Internship Opportunity',
          message: 'This is a sample message loaded for your lab demo. You can mark it read, reply, or delete it anytime.',
          createdAt: new Date(now - 25 * 60000).toISOString(),
          read: false
        },
        {
          id: `sample_2_${now}`,
          name: 'Demo Classmate',
          email: 'student@example.com',
          subject: 'Sample: Hackathon Team',
          message: 'Great work on SmartPost and EduPath! Would love to collaborate on a college hackathon project.',
          createdAt: new Date(now - 180 * 60000).toISOString(),
          read: true
        }
      ];
      writeJSON(ADMIN_KEYS.messages, [...sampleMsgs, ...existingMsgs]);
      renderAll();
      showToast('Sample data loaded for demo');
    });
  }

  if (wipeBtn) {
    wipeBtn.addEventListener('click', async () => {
      if (!confirm('Clear ALL local visitors, messages, certificates, and custom passcode in this browser?')) return;
      if (window.CertStore) await window.CertStore.clear();
      Object.values(ADMIN_KEYS).forEach((k) => {
        localStorage.removeItem(k);
        sessionStorage.removeItem(k);
      });
      location.reload();
    });
  }
}

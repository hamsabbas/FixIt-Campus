import { api } from "./api.js";
import { escapeHTML as e, toast, dateLabel, statusClass } from "./ui.js";

const app = document.querySelector("#app");
const state = { user: null, meta: null, requests: [], filters: { q: "", building: "", category: "", status: "", priority: "", sort: "newest" }, selected: null, view: "requests" };

const icon = (name) => ({
  home: "⌂", list: "▤", plus: "+", wrench: "⌁", logout: "↗", search: "⌕", arrow: "←", pin: "⌖", clock: "◷"
}[name] || "•");

function renderLogin(error = "", email = "") {
  app.innerHTML = `
    <main id="main-content" class="login-layout">
      <section class="login-intro">
        <div class="brand brand-light"><span class="brand-mark">F</span><span>FixIt<span class="brand-muted">Campus</span></span></div>
        <div class="intro-copy">
          <span class="eyebrow light-eyebrow">A better campus starts here</span>
          <h1>See a problem?<br><em>Let’s fix it.</em></h1>
          <p>One place to report campus maintenance issues, follow progress, and keep learning spaces working.</p>
          <div class="intro-points"><span>✓ Clear request tracking</span><span>✓ Updates from the maintenance team</span><span>✓ A more connected campus</span></div>
        </div>
        <div class="login-footer">FixIt Campus · Campus Maintenance Service Desk</div>
      </section>
      <section class="login-panel">
        <div class="login-card">
          <div class="brand"><span class="brand-mark">F</span><span>FixIt<span class="brand-muted">Campus</span></span></div>
          <span class="eyebrow">WELCOME BACK</span>
          <h2>Sign in to continue</h2>
          <p class="muted">Use your project demo account to access the service desk.</p>
          ${error ? `<div class="alert alert-error" role="alert">${e(error)}</div>` : ""}
          <form id="login-form" class="form-stack">
            <label for="email">University email</label>
            <input id="email" name="email" type="email" autocomplete="username" placeholder="you@university.edu" value="${e(email)}" required>
            <label for="password">Password</label>
            <input id="password" name="password" type="password" autocomplete="current-password" placeholder="Enter your password" required>
            <button class="btn btn-primary btn-wide" type="submit">Sign in <span>→</span></button>
          </form>
          <div class="demo-hint"><strong>Demo access</strong><br>Students: nouran.ahmed13@msa.edu.eg, hams.abbas@msa.edu.eg<br>Staff: ahmed.ayoub@msa.edu.eg<br>Passwords: the values set in your .env file</div>
        </div>
      </section>
    </main>`;
  document.querySelector("#login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const button = event.currentTarget.querySelector("button");
    button.disabled = true; button.textContent = "Signing in…";
    try {
      const result = await api.login(form.get("email"), form.get("password"));
      state.user = result.user;
      await loadApp();
    } catch (err) {
      renderLogin(err.message, form.get("email"));
      document.querySelector("#password").focus();
    }
  });
}

function shell(content) {
  const isStaff = state.user.role === "staff";
  app.innerHTML = `
    <div class="workspace">
      <aside class="sidebar">
        <a class="brand" href="#" data-action="home"><span class="brand-mark">F</span><span>FixIt<span class="brand-muted">Campus</span></span></a>
        <div class="side-label">WORKSPACE</div>
        <nav class="side-nav" aria-label="Main navigation">
          <button class="nav-link ${state.view === "requests" ? "active" : ""}" data-action="requests">${icon("list")}<span>Requests</span></button>
          ${!isStaff ? `<button class="nav-link ${state.view === "new" ? "active" : ""}" data-action="new">${icon("plus")}<span>New request</span></button>` : ""}
        </nav>
        <div class="sidebar-bottom">
          <div class="help-card"><div class="help-icon">✳</div><strong>Need something fixed?</strong><p>Submit a request and keep track of every update.</p></div>
          <div class="profile">
            <div class="avatar">${e(state.user.name.slice(0,1).toUpperCase())}</div>
            <div class="profile-info"><strong>${e(state.user.name)}</strong><span>${isStaff ? "Maintenance staff" : "Student account"}</span></div>
            <button class="icon-btn" aria-label="Sign out" title="Sign out" data-action="logout">↗</button>
          </div>
        </div>
      </aside>
      <main id="main-content" class="main-panel">
        <header class="topbar"><div class="breadcrumb">Workspace <span>/</span> ${state.view === "new" ? "New request" : state.selected ? "Request details" : "Requests"}</div><div class="topbar-right"><span class="role-pill ${isStaff ? "staff" : ""}">${isStaff ? "STAFF PORTAL" : "STUDENT PORTAL"}</span><span class="top-avatar">${e(state.user.name.slice(0,1).toUpperCase())}</span></div></header>
        <div class="page-content">${content}</div>
      </main>
    </div>`;
  app.querySelectorAll("[data-action]").forEach((button) => button.addEventListener("click", () => handleAction(button.dataset.action)));
}

function requestCard(r) {
  return `<button class="request-card" data-open="${r.id}">
    <div class="request-card-top"><span class="category-icon">${categoryIcon(r.category)}</span><span class="priority priority-${r.priority.toLowerCase()}">${e(r.priority)} priority</span></div>
    <h3>${e(r.title)}</h3><p class="request-location">${e(r.building_name)} · Room ${e(r.room_code)}</p>
    <div class="request-card-bottom"><span class="status status-${statusClass(r.status)}"><i></i>${e(r.status)}</span><span class="request-date">${dateLabel(r.created_at)}</span></div>
  </button>`;
}
function categoryIcon(category) {
  return ({ projector: "▣", ac: "❄", wifi: "⌁", lighting: "☼", plumbing: "≋", furniture: "▤" })[category] || "⌂";
}

function requestsView() {
  const f = state.filters;
  const count = state.requests.length;
  return `
    <div class="page-heading"><div><span class="eyebrow">CAMPUS SERVICE DESK</span><h1>${state.user.role === "staff" ? "Maintenance requests" : "Campus requests"}</h1><p>${state.user.role === "staff" ? "Review incoming issues and keep every repair moving." : "Browse reported issues or check the progress of a request."}</p></div>
    ${state.user.role === "student" ? `<button class="btn btn-primary" data-action="new">＋ New request</button>` : `<span class="staff-note">Your maintenance queue</span>`}</div>
    <section class="stats-row">
      <div class="stat-card"><span class="stat-icon blue">▤</span><div><span class="stat-label">Matching requests</span><strong>${count}</strong></div></div>
      <div class="stat-card"><span class="stat-icon amber">◷</span><div><span class="stat-label">Open requests</span><strong>${state.requests.filter(x => x.status !== "Resolved").length}</strong></div></div>
      <div class="stat-card"><span class="stat-icon green">✓</span><div><span class="stat-label">Resolved</span><strong>${state.requests.filter(x => x.status === "Resolved").length}</strong></div></div>
    </section>
    <section class="filter-panel">
      <div class="filter-title"><div><h2>All requests</h2><span>${count} ${count === 1 ? "result" : "results"} found</span></div><button class="text-btn" data-action="clear-filters">Clear filters</button></div>
      <div class="filters">
        <label class="search-field"><span>⌕</span><input id="filter-q" type="search" placeholder="Search requests…" value="${e(f.q)}" aria-label="Search requests"></label>
        <label><span class="sr-only">Building</span><select id="filter-building"><option value="">All buildings</option>${state.meta.buildings.map(b => `<option value="${e(b.code)}" ${f.building === b.code ? "selected" : ""}>Building ${e(b.code)}</option>`).join("")}</select></label>
        <label><span class="sr-only">Category</span><select id="filter-category"><option value="">All categories</option>${state.meta.categories.map(c => `<option value="${c}" ${f.category === c ? "selected" : ""}>${labelCategory(c)}</option>`).join("")}</select></label>
        <label><span class="sr-only">Status</span><select id="filter-status"><option value="">All statuses</option><option value="open" ${f.status === "open" ? "selected" : ""}>Open</option>${state.meta.statuses.map(s => `<option value="${e(s)}" ${f.status === s ? "selected" : ""}>${e(s)}</option>`).join("")}</select></label>
        <label><span class="sr-only">Priority</span><select id="filter-priority"><option value="">All priorities</option>${state.meta.priorities.map(p => `<option value="${p}" ${f.priority === p ? "selected" : ""}>${p} priority</option>`).join("")}</select></label>
        <label><span class="sr-only">Sort</span><select id="filter-sort"><option value="newest" ${f.sort === "newest" ? "selected" : ""}>Newest first</option><option value="priority" ${f.sort === "priority" ? "selected" : ""}>Priority first</option></select></label>
      </div>
    </section>
    <section class="request-grid" aria-live="polite">${count ? state.requests.map(requestCard).join("") : `<div class="empty-state"><div>⌕</div><h3>No requests match these filters</h3><p>Try changing your search or filter choices.</p></div>`}</section>`;
}

function labelCategory(c) { return ({ ac: "Air conditioning", wifi: "Wi-Fi", projector: "Projector", lighting: "Lighting", plumbing: "Plumbing", furniture: "Furniture" })[c] || c; }

function newRequestView() {
  return `<div class="page-heading"><div><span class="eyebrow">REPORT AN ISSUE</span><h1>New maintenance request</h1><p>Tell the campus team what needs attention. Fields marked * are required.</p></div></div>
    <div class="form-layout"><form id="request-form" class="request-form">
      <div class="form-section-title"><span>01</span><div><h2>Location and issue</h2><p>Help the team find the exact location.</p></div></div>
      <div class="form-grid">
        <label>Building *<select name="building" id="new-building" required><option value="">Select building</option>${state.meta.buildings.map(b => `<option value="${e(b.code)}">Building ${e(b.code)} — ${e(b.name)}</option>`).join("")}</select></label>
        <label>Room *<select name="room" id="new-room" required disabled><option value="">Select a building first</option></select></label>
        <label>Category *<select name="category" required><option value="">Select category</option>${state.meta.categories.map(c => `<option value="${c}">${labelCategory(c)}</option>`).join("")}</select></label>
        <label>Priority *<select name="priority" required><option value="">Select priority</option>${state.meta.priorities.map(p => `<option value="${p}">${p}</option>`).join("")}</select></label>
        <label class="full-field">Request title *<input name="title" minlength="5" maxlength="80" required placeholder="e.g. Projector is not turning on"><small>5–80 characters</small></label>
        <label class="full-field">Description *<textarea name="description" minlength="10" maxlength="1000" rows="5" required placeholder="Describe the issue and any details that may help the maintenance team."></textarea><small>10–1000 characters</small></label>
      </div>
      <div id="form-error" class="form-error" role="alert"></div>
      <div class="form-actions"><button class="btn btn-quiet" type="button" data-action="requests">Cancel</button><button class="btn btn-primary" type="submit">Submit request <span>→</span></button></div>
    </form><aside class="form-aside"><div class="aside-symbol">✳</div><h3>Help us get it right</h3><p>Choose the correct building and room, and include enough detail for the team to understand the issue.</p><div class="aside-tip"><strong>What happens next?</strong><p>Your request will appear in the service desk with a New status. You can return at any time to follow its progress.</p></div></aside></div>`;
}

function detailView() {
  const r = state.selected;
  if (!r) return `<div class="empty-state"><h3>Request not found</h3><button class="btn btn-primary" data-action="requests">Back to requests</button></div>`;
  const isOwner = state.user.role === "student" && r.reporter_id === state.user.id && r.status === "New";
  const next = state.meta.statuses[state.meta.statuses.indexOf(r.status) + 1];
  return `<button class="back-link" data-action="requests">← Back to requests</button>
    <div class="detail-heading"><div><span class="eyebrow">REQUEST #${r.id}</span><h1>${e(r.title)}</h1><p>${e(r.building_name)} · Room ${e(r.room_code)} · Reported by ${e(r.reporter_name)}</p></div><span class="status status-${statusClass(r.status)}"><i></i>${e(r.status)}</span></div>
    <div class="detail-layout"><section class="detail-main">
      <article class="detail-card"><div class="detail-card-heading"><h2>Issue details</h2><span class="priority priority-${r.priority.toLowerCase()}">${e(r.priority)} priority</span></div><div class="detail-meta"><span>${categoryIcon(r.category)} ${labelCategory(r.category)}</span><span>◷ ${dateLabel(r.created_at)}</span></div><p class="description-text">${e(r.description)}</p></article>
      <article class="detail-card"><h2>Request activity</h2><div class="timeline">${r.history.map((h, i) => `<div class="timeline-item"><span class="timeline-dot ${i === r.history.length - 1 ? "current" : ""}"></span><div><div class="timeline-top"><strong>${e(h.to_status)}</strong><time>${dateLabel(h.created_at)}</time></div><p>${e(h.note)}</p><small>Updated by ${e(h.actor_name)} · ${e(h.actor_role)}</small></div></div>`).join("")}</div></article>
    </section><aside class="detail-side"><div class="detail-card"><h2>Request information</h2><dl class="info-list"><div><dt>Request ID</dt><dd>#${r.id}</dd></div><div><dt>Building</dt><dd>${e(r.building_code)} — ${e(r.building_name)}</dd></div><div><dt>Room</dt><dd>${e(r.room_code)}</dd></div><div><dt>Category</dt><dd>${labelCategory(r.category)}</dd></div><div><dt>Priority</dt><dd>${e(r.priority)}</dd></div><div><dt>Last updated</dt><dd>${dateLabel(r.updated_at)}</dd></div></dl></div>
    ${state.user.role === "staff" && next ? `<form id="status-form" class="detail-card"><h2>Update request</h2><p class="muted small">Move this request to the next step: <strong>${e(next)}</strong>.</p><label for="status-note">Update note *</label><textarea id="status-note" name="note" rows="4" required minlength="3" placeholder="Add an update for the requester…"></textarea><button class="btn btn-primary btn-wide" type="submit">Move to ${e(next)}</button></form>` : ""}
    ${isOwner ? `<div class="detail-card cancel-card"><h2>Cancel request</h2><p class="muted small">You can cancel your own request while it is still New.</p><button class="btn btn-danger btn-wide" data-action="cancel-request" data-id="${r.id}">Cancel this request</button></div>` : ""}
    </aside></div>`;
}

async function refreshRequests() {
  const result = await api.list(state.filters);
  state.requests = result.requests;
}
async function showRequests() {
  state.view = "requests"; state.selected = null;
  await refreshRequests(); shell(requestsView()); bindFilters(); bindCards();
}
function bindFilters() {
  const ids = ["q", "building", "category", "status", "priority", "sort"];
  ids.forEach((key) => {
    const el = document.querySelector(`#filter-${key}`);
    if (!el) return;
    const eventName = key === "q" ? "input" : "change";
    el.addEventListener(eventName, async () => {
      state.filters[key] = el.value;
      await refreshRequests();
      const active = document.activeElement?.id;
      shell(requestsView()); bindFilters(); bindCards();
      if (key === "q") {
        const search = document.querySelector("#filter-q");
        search.focus(); search.setSelectionRange(search.value.length, search.value.length);
      }
    });
  });
}
function bindCards() {
  document.querySelectorAll("[data-open]").forEach((card) => card.addEventListener("click", () => openDetail(card.dataset.open)));
}
async function openDetail(id) {
  try {
    const result = await api.detail(id);
    state.selected = result.request; state.view = "detail"; shell(detailView()); bindDetail();
  } catch (err) { toast(err.message, "error"); }
}
function bindDetail() {
  const form = document.querySelector("#status-form");
  if (form) form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const next = state.meta.statuses[state.meta.statuses.indexOf(state.selected.status) + 1];
    try {
      await api.updateStatus(state.selected.id, next, new FormData(form).get("note"));
      toast("Request status updated.");
      await openDetail(state.selected.id);
    } catch (err) { toast(err.message, "error"); }
  });
}
async function handleAction(action) {
  if (action === "logout") {
    try { await api.logout(); state.user = null; state.selected = null; renderLogin(); } catch (err) { toast(err.message, "error"); }
  } else if (action === "requests" || action === "home") {
    await showRequests();
  } else if (action === "new") {
    state.view = "new"; state.selected = null; shell(newRequestView()); bindNewForm();
  } else if (action === "clear-filters") {
    state.filters = { q: "", building: "", category: "", status: "", priority: "", sort: "newest" };
    await showRequests();
  } else if (action === "cancel-request") {
    if (!confirm("Cancel this request? This cannot be undone.")) return;
    try { await api.cancel(state.selected.id); toast("Request cancelled."); await showRequests(); }
    catch (err) { toast(err.message, "error"); }
  }
}
function bindNewForm() {
  const building = document.querySelector("#new-building");
  const room = document.querySelector("#new-room");
  building.addEventListener("change", () => {
    const selected = state.meta.buildings.find(b => b.code === building.value);
    const rooms = state.meta.rooms.filter(r => selected && r.building_id === selected.id);
    room.disabled = !selected;
    room.innerHTML = `<option value="">Select room</option>` + rooms.map(r => `<option value="${e(r.room_code)}">${e(r.room_code)}</option>`).join("");
  });
  document.querySelector("#request-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector("button[type=submit]");
    const payload = Object.fromEntries(new FormData(form).entries());
    button.disabled = true;
    document.querySelector("#form-error").textContent = "";
    try {
      const result = await api.create(payload);
      toast(result.message);
      await openDetail(result.request.id);
    } catch (err) {
      document.querySelector("#form-error").textContent = err.message;
      if (err.status === 409 && err.data?.existingRequest) {
        const existing = err.data.existingRequest;
        document.querySelector("#form-error").textContent += ` Existing request #${existing.id}: ${existing.title} (${existing.status}).`;
      }
    } finally { button.disabled = false; }
  });
}

async function loadApp() {
  try {
    state.meta = await api.meta();
    await showRequests();
  } catch (err) {
    state.user = null;
    renderLogin("Your session has expired. Please sign in again.");
  }
}

async function init() {
  try {
    const result = await api.me();
    state.user = result.user;
    if (state.user) await loadApp();
    else renderLogin();
  } catch { renderLogin("Unable to connect to the service. Check that the server is running."); }
}
init();

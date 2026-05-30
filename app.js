// app.js — Lost & Found application logic

import { auth, db } from "./firebase-config.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut as fbSignOut,
  updateProfile
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

import {
  collection, addDoc, deleteDoc,
  doc, updateDoc, onSnapshot,
  query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

/* ── STATE ────────────────────────────────────────── */
let currentUser  = null;
let allItems     = [];
let activeFilter = "all";
let editingId    = null;
let selectedType = "lost";
let unsubscribe  = null;

/* ── HELPERS ──────────────────────────────────────── */
const $ = id => document.getElementById(id);

function hideLoader() {
  const el = $("loading-overlay");
  el.classList.add("hidden");
  setTimeout(() => el.style.display = "none", 400);
}

function showToast(msg, type = "success") {
  const t = $("toast");
  t.textContent = msg;
  t.className = `show ${type}`;
  setTimeout(() => t.className = "", 3200);
}

function esc(str) {
  return String(str || "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function friendlyError(code) {
  const map = {
    "auth/user-not-found":      "No account found with this email.",
    "auth/wrong-password":      "Incorrect password.",
    "auth/email-already-in-use":"An account with this email already exists.",
    "auth/invalid-email":       "Please enter a valid email address.",
    "auth/weak-password":       "Password must be at least 6 characters.",
    "auth/too-many-requests":   "Too many attempts. Try again later.",
    "auth/invalid-credential":  "Email or password is incorrect."
  };
  return map[code] || "Something went wrong. Please try again.";
}

/* ── AUTH STATE LISTENER ──────────────────────────── */
onAuthStateChanged(auth, user => {
  hideLoader(); // always hide loader once Firebase responds

  if (user) {
    currentUser = user;
    $("user-email").textContent       = user.email;
    $("user-info").style.display      = "flex";
    $("new-item-btn").style.display   = "flex";
    $("auth-screen").style.display    = "none";
    $("app-screen").style.display     = "block";
    startListening();
  } else {
    currentUser = null;
    $("user-info").style.display      = "none";
    $("new-item-btn").style.display   = "none";
    $("auth-screen").style.display    = "flex";
    $("app-screen").style.display     = "none";
    if (unsubscribe) { unsubscribe(); unsubscribe = null; }
  }
});

/* ── AUTH ACTIONS ─────────────────────────────────── */
window.switchTab = mode => {
  const tabs = document.querySelectorAll(".auth-tab");
  if (mode === "login") {
    tabs[0].classList.add("active");    tabs[1].classList.remove("active");
    $("login-form").style.display  = "block";
    $("signup-form").style.display = "none";
  } else {
    tabs[1].classList.add("active");    tabs[0].classList.remove("active");
    $("login-form").style.display  = "none";
    $("signup-form").style.display = "block";
  }
};

window.doLogin = async () => {
  const email = $("login-email").value.trim();
  const pass  = $("login-password").value;
  const errEl = $("login-error");
  errEl.classList.remove("show");
  if (!email || !pass) {
    errEl.textContent = "Please fill in all fields.";
    errEl.classList.add("show"); return;
  }
  const btn = $("login-btn");
  btn.innerHTML = '<span class="spinner"></span> Signing in…';
  btn.disabled  = true;
  try {
    await signInWithEmailAndPassword(auth, email, pass);
  } catch (e) {
    errEl.textContent = friendlyError(e.code);
    errEl.classList.add("show");
    btn.innerHTML = "Sign In";
    btn.disabled  = false;
  }
};

window.doSignup = async () => {
  const name  = $("signup-name").value.trim();
  const email = $("signup-email").value.trim();
  const phone = $("signup-phone").value.trim();
  const pass  = $("signup-password").value;
  const errEl = $("signup-error");
  errEl.classList.remove("show");
  if (!name || !email || !pass) {
    errEl.textContent = "Name, email and password are required.";
    errEl.classList.add("show"); return;
  }
  if (pass.length < 6) {
    errEl.textContent = "Password must be at least 6 characters.";
    errEl.classList.add("show"); return;
  }
  const btn = $("signup-btn");
  btn.innerHTML = '<span class="spinner"></span> Creating…';
  btn.disabled  = true;
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, pass);
    await updateProfile(cred.user, { displayName: name, photoURL: phone || "" });
  } catch (e) {
    errEl.textContent = friendlyError(e.code);
    errEl.classList.add("show");
    btn.innerHTML = "Create Account";
    btn.disabled  = false;
  }
};

window.signOut = async () => {
  await fbSignOut(auth);
  showToast("Signed out successfully.");
};

/* ── FIRESTORE REAL-TIME LISTENER ─────────────────── */
function startListening() {
  const q = query(collection(db, "items"), orderBy("createdAt", "desc"));
  unsubscribe = onSnapshot(q, snapshot => {
    allItems = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    renderItems();
    updateStats();
  }, err => {
    console.error("Firestore error:", err);
    showToast("Failed to load items.", "error");
  });
}

/* ── STATS ────────────────────────────────────────── */
function updateStats() {
  $("stat-total").textContent = allItems.length;
  $("stat-lost").textContent  = allItems.filter(i => i.type === "lost").length;
  $("stat-found").textContent = allItems.filter(i => i.type === "found").length;
}

/* ── FILTER & RENDER ──────────────────────────────── */
window.setFilter = (filter, el) => {
  activeFilter = filter;
  document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
  el.classList.add("active");
  renderItems();
};

window.filterItems = () => renderItems();

function renderItems() {
  const q    = $("search-input").value.toLowerCase();
  const grid = $("cards-grid");

  const items = allItems.filter(item => {
    if (activeFilter === "lost"  && item.type !== "lost")  return false;
    if (activeFilter === "found" && item.type !== "found") return false;
    if (activeFilter === "mine"  && item.uid !== currentUser?.uid) return false;
    if (q && !JSON.stringify(item).toLowerCase().includes(q)) return false;
    return true;
  });

  if (!items.length) {
    grid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">${activeFilter === "mine" ? "📝" : "🔎"}</div>
        <h3>${activeFilter === "mine" ? "You haven't reported anything yet" : "No items found"}</h3>
        <p>${activeFilter === "mine" ? 'Click "Report Item" to get started.' : "Try adjusting your search or filters."}</p>
      </div>`;
    return;
  }

  grid.innerHTML = items.map(item => {
    const isOwner = item.uid === currentUser?.uid;
    const date    = item.date ||
      (item.createdAt?.toDate
        ? item.createdAt.toDate().toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" })
        : "");
    return `
      <div class="item-card ${item.type}">
        ${isOwner ? '<span class="card-owner-badge">Yours</span>' : ""}
        <div class="card-badge ${item.type}">${item.type === "lost" ? "🔴 Lost" : "🟢 Found"}</div>
        <div class="card-title">${esc(item.name)}</div>
        <div class="card-desc">${esc(item.description || "No description provided.")}</div>
        <div class="card-meta">
          <span>📦 ${esc(item.category || "Uncategorised")}</span>
          <span>📍 ${esc(item.location || "Location not specified")}</span>
          ${date ? `<span>📅 ${date}</span>` : ""}
        </div>
        <div class="card-actions">
          <button class="btn btn-secondary btn-sm" onclick='showContact(${JSON.stringify(item)})'>📞 Contact</button>
          ${isOwner ? `
            <button class="btn btn-ghost btn-sm" onclick='openEdit(${JSON.stringify(item)})'>✏️ Edit</button>
            <button class="btn btn-danger btn-sm" onclick="deleteItem('${item.id}')">🗑️</button>
          ` : ""}
        </div>
      </div>`;
  }).join("");
}

/* ── MODAL ────────────────────────────────────────── */
window.openModal = () => {
  editingId = null;
  $("modal-title").textContent = "Report an Item";
  $("item-name").value     = "";
  $("item-category").value = "";
  $("item-date").value     = new Date().toISOString().split("T")[0];
  $("item-location").value = "";
  $("item-desc").value     = "";
  $("contact-name").value  = currentUser?.displayName || "";
  $("contact-info").value  = currentUser?.photoURL || currentUser?.email || "";
  $("form-error").classList.remove("show");
  selectType("lost");
  $("report-modal").classList.add("show");
};

window.openEdit = item => {
  editingId = item.id;
  $("modal-title").textContent = "Edit Report";
  $("item-name").value     = item.name     || "";
  $("item-category").value = item.category || "";
  $("item-date").value     = item.date     || "";
  $("item-location").value = item.location || "";
  $("item-desc").value     = item.description || "";
  $("contact-name").value  = item.contactName || "";
  $("contact-info").value  = item.contactInfo || "";
  $("form-error").classList.remove("show");
  selectType(item.type || "lost");
  $("report-modal").classList.add("show");
};

window.closeModal = () => $("report-modal").classList.remove("show");

window.selectType = type => {
  selectedType = type;
  $("type-lost").classList.toggle("selected",  type === "lost");
  $("type-found").classList.toggle("selected", type === "found");
};

/* ── SUBMIT ───────────────────────────────────────── */
window.submitItem = async () => {
  const name        = $("item-name").value.trim();
  const category    = $("item-category").value;
  const date        = $("item-date").value;
  const location    = $("item-location").value.trim();
  const description = $("item-desc").value.trim();
  const contactName = $("contact-name").value.trim();
  const contactInfo = $("contact-info").value.trim();
  const errEl       = $("form-error");
  errEl.classList.remove("show");

  if (!name || !category || !location || !contactName || !contactInfo) {
    errEl.textContent = "Please fill in all required fields.";
    errEl.classList.add("show"); return;
  }

  const btn = $("submit-btn");
  btn.innerHTML = '<span class="spinner"></span> Saving…';
  btn.disabled  = true;

  const data = {
    type: selectedType, name, category, date, location,
    description, contactName, contactInfo,
    uid: currentUser.uid, userEmail: currentUser.email
  };

  try {
    if (editingId) {
      await updateDoc(doc(db, "items", editingId), data);
      showToast("Item updated!", "success");
    } else {
      data.createdAt = serverTimestamp();
      await addDoc(collection(db, "items"), data);
      showToast("Item reported!", "success");
    }
    closeModal();
  } catch (e) {
    console.error("Save error:", e);
    errEl.textContent = "Failed to save. Please try again.";
    errEl.classList.add("show");
  }

  btn.innerHTML = "Submit Report";
  btn.disabled  = false;
};

/* ── DELETE ───────────────────────────────────────── */
window.deleteItem = async id => {
  if (!confirm("Are you sure you want to delete this report?")) return;
  try {
    await deleteDoc(doc(db, "items", id));
    showToast("Item deleted.", "success");
  } catch (e) {
    showToast("Failed to delete.", "error");
  }
};

/* ── CONTACT MODAL ────────────────────────────────── */
window.showContact = item => {
  $("contact-body").innerHTML = `
    <div class="contact-detail">
      <span class="contact-icon">👤</span>
      <div><strong>Reported by</strong>${esc(item.contactName)}</div>
    </div>
    <div class="contact-detail">
      <span class="contact-icon">📬</span>
      <div><strong>Contact</strong>${esc(item.contactInfo)}</div>
    </div>
    <div class="contact-detail">
      <span class="contact-icon">${item.type === "lost" ? "🔴" : "🟢"}</span>
      <div><strong>Item Type</strong>${item.type === "lost" ? "Lost" : "Found"} — ${esc(item.name)}</div>
    </div>
    <div class="contact-detail">
      <span class="contact-icon">📍</span>
      <div><strong>Location</strong>${esc(item.location)}</div>
    </div>`;
  $("contact-modal").classList.add("show");
};

window.closeContactModal = () => $("contact-modal").classList.remove("show");

/* ── BACKDROP CLICK TO CLOSE ──────────────────────── */
document.querySelectorAll(".modal-backdrop").forEach(el => {
  el.addEventListener("click", e => {
    if (e.target === el) el.classList.remove("show");
  });
});
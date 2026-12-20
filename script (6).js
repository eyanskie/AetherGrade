// AetherGrade - Stage 5 (Auth + Roles + Assignments + Dark Mode + Motivation)

let currentUser = null;
let currentRole = null;
let assignments = [];

const motivations = [
  "Success is the sum of small efforts repeated day in and day out.",
  "The expert in anything was once a beginner.",
  "Your education is a dress rehearsal for a life that is yours to lead.",
  "Don't watch the clock; do what it does. Keep going.",
  "The beautiful thing about learning is that no one can take it away from you.",
  "Push yourself, because no one else is going to do it for you.",
  "Great things never come from comfort zones.",
  "Dream bigger. Do bigger.",
  "It's not about being the best. It's about being better than you were yesterday.",
  "Hard work beats talent when talent doesn't work hard.",
  "Study while others are sleeping; work while others are loafing.",
  "The future depends on what you do today.",
  "Small progress is still progress.",
  "Believe you can and you're halfway there.",
  "Discipline is the bridge between goals and accomplishment."
];

function waitForFirebase() {
  return new Promise(resolve => {
    const check = () => {
      if (window.firebaseAuth && window.firebaseDb && window.firebaseModules) resolve();
      else setTimeout(check, 50);
    };
    check();
  });
}

function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("show"), 2800);
}

// ========== AUTH TABS ==========
document.querySelectorAll(".auth-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".auth-tab").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".auth-form").forEach(f => f.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(tab.dataset.tab + "-form").classList.add("active");
  });
});

// ========== REGISTER ==========
document.getElementById("register-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("reg-name").value.trim();
  const email = document.getElementById("reg-email").value.trim().toLowerCase();
  const pass = document.getElementById("reg-password").value;
  const role = document.getElementById("reg-role").value;
  const msg = document.getElementById("register-msg");

  if (!role) {
    msg.textContent = "Please select a role.";
    msg.className = "auth-msg err";
    return;
  }

  msg.textContent = "Creating account...";
  msg.className = "auth-msg";

  try {
    await waitForFirebase();
    const { createUserWithEmailAndPassword, updateProfile, doc, setDoc } = window.firebaseModules;
    const cred = await createUserWithEmailAndPassword(window.firebaseAuth, email, pass);
    await updateProfile(cred.user, { displayName: name });

    // Save role in Firestore
    await setDoc(doc(window.firebaseDb, "users", cred.user.uid), {
      name,
      email,
      role,
      createdAt: new Date().toISOString()
    });

    msg.textContent = "Account created! You can now login.";
    msg.className = "auth-msg ok";
    document.getElementById("register-form").reset();
    setTimeout(() => document.querySelector('.auth-tab[data-tab="login"]').click(), 1000);
  } catch (err) {
    console.error(err);
    msg.textContent = err.code === "auth/email-already-in-use" ? "Email already registered." : (err.message || "Registration failed.");
    msg.className = "auth-msg err";
  }
});

// ========== LOGIN ==========
document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("login-email").value.trim().toLowerCase();
  const pass = document.getElementById("login-password").value;
  const msg = document.getElementById("login-msg");

  msg.textContent = "Logging in...";
  msg.className = "auth-msg";

  try {
    await waitForFirebase();
    const { signInWithEmailAndPassword } = window.firebaseModules;
    await signInWithEmailAndPassword(window.firebaseAuth, email, pass);
  } catch (err) {
    msg.textContent = "Invalid email or password.";
    msg.className = "auth-msg err";
  }
});

// ========== AUTH STATE ==========
waitForFirebase().then(() => {
  window.firebaseModules.onAuthStateChanged(window.firebaseAuth, async (user) => {
    if (user) {
      currentUser = user;
      // Get role from Firestore
      try {
        const { doc, getDoc } = window.firebaseModules;
        const snap = await getDoc(doc(window.firebaseDb, "users", user.uid));
        if (snap.exists()) {
          currentRole = snap.data().role;
        } else {
          currentRole = "student"; // fallback
        }
      } catch {
        currentRole = "student";
      }
      showApp();
    } else {
      showAuth();
    }
  });
});

function showAuth() {
  document.getElementById("auth-screen").style.display = "flex";
  document.getElementById("app").classList.add("hidden");
}

function showApp() {
  document.getElementById("auth-screen").style.display = "none";
  document.getElementById("app").classList.remove("hidden");

  // Update UI with user info
  const name = currentUser.displayName || currentUser.email;
  document.getElementById("user-name").textContent = name;
  document.getElementById("user-role").textContent = currentRole === "teacher" ? "Teacher" : "Student";
  document.getElementById("user-avatar").textContent = name.charAt(0).toUpperCase();
  document.getElementById("role-badge").textContent = currentRole === "teacher" ? "Teacher" : "Student";
  document.getElementById("settings-name").textContent = name;
  document.getElementById("settings-email").textContent = currentUser.email;
  document.getElementById("settings-role").textContent = currentRole === "teacher" ? "Teacher" : "Student";
  document.getElementById("welcome-title").textContent = `Welcome back, ${name.split(" ")[0]}`;

  // Show/hide teacher-only elements
  document.querySelectorAll(".teacher-only").forEach(el => {
    el.style.display = currentRole === "teacher" ? "" : "none";
  });

  // Load data
  loadAssignments();
  showRandomMotivation();
  showPage("dashboard");
}

// ========== LOGOUT ==========
document.getElementById("logout-btn").addEventListener("click", async () => {
  try {
    await window.firebaseModules.signOut(window.firebaseAuth);
  } catch (err) {
    console.error(err);
  }
});

// ========== NAVIGATION ==========
const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("sidebar-overlay");

document.getElementById("mobileMenu").addEventListener("click", () => {
  sidebar.classList.toggle("open");
  overlay.classList.toggle("open");
});
overlay.addEventListener("click", () => {
  sidebar.classList.remove("open");
  overlay.classList.remove("open");
});

const pageNames = {
  dashboard: "Dashboard",
  classroom: "Classroom",
  students: "Students",
  grades: "Gradebook",
  assignments: "Assignments",
  reports: "Reports",
  settings: "Settings"
};

function showPage(pageName) {
  document.querySelectorAll(".page").forEach(p => p.classList.add("hidden"));
  const target = document.getElementById("page-" + pageName);
  if (target) target.classList.remove("hidden");

  document.getElementById("pageCrumb").textContent = pageNames[pageName] || "Dashboard";
  document.querySelectorAll(".nav-item[data-page]").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.page === pageName);
  });

  sidebar.classList.remove("open");
  overlay.classList.remove("open");

  if (pageName === "assignments") renderAssignments();
}

document.querySelectorAll(".nav-item[data-page]").forEach(btn => {
  btn.addEventListener("click", () => showPage(btn.dataset.page));
});

// ========== MOTIVATION ==========
function showRandomMotivation() {
  const text = motivations[Math.floor(Math.random() * motivations.length)];
  document.getElementById("motivation-text").textContent = `"${text}"`;
}

// ========== DARK MODE ==========
const themeToggle = document.getElementById("theme-toggle");
const themeLabel = document.getElementById("theme-label");

// Load saved theme
if (localStorage.getItem("aethergrade_theme") === "dark") {
  document.body.classList.add("dark");
  themeLabel.textContent = "Light Mode";
}

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const isDark = document.body.classList.contains("dark");
  themeLabel.textContent = isDark ? "Light Mode" : "Dark Mode";
  localStorage.setItem("aethergrade_theme", isDark ? "dark" : "light");
});

// ========== ASSIGNMENTS ==========
document.getElementById("btn-new-assignment")?.addEventListener("click", () => {
  document.getElementById("assignment-form-panel").classList.remove("hidden");
});

document.getElementById("btn-cancel-assign")?.addEventListener("click", () => {
  document.getElementById("assignment-form-panel").classList.add("hidden");
  document.getElementById("assignment-form").reset();
  document.getElementById("assign-msg").textContent = "";
});

document.getElementById("assignment-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = document.getElementById("assign-title").value.trim();
  const type = document.getElementById("assign-type").value;
  const desc = document.getElementById("assign-desc").value.trim();
  const due = document.getElementById("assign-due").value;
  const msg = document.getElementById("assign-msg");

  msg.textContent = "Posting...";
  msg.className = "form-msg";

  try {
    const { collection, addDoc, serverTimestamp } = window.firebaseModules;
    await addDoc(collection(window.firebaseDb, "assignments"), {
      title,
      type,
      description: desc,
      dueDate: due || null,
      createdBy: currentUser.uid,
      createdByName: currentUser.displayName || currentUser.email,
      createdAt: serverTimestamp()
    });

    msg.textContent = "Assignment posted!";
    msg.className = "form-msg ok";
    document.getElementById("assignment-form").reset();
    setTimeout(() => {
      document.getElementById("assignment-form-panel").classList.add("hidden");
      msg.textContent = "";
    }, 1000);
    toast("Assignment posted successfully");
    loadAssignments();
  } catch (err) {
    console.error(err);
    msg.textContent = "Failed to post. Please try again.";
    msg.className = "form-msg err";
  }
});

async function loadAssignments() {
  try {
    const { collection, getDocs, query, orderBy } = window.firebaseModules;
    const q = query(collection(window.firebaseDb, "assignments"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    assignments = [];
    snap.forEach(doc => assignments.push({ id: doc.id, ...doc.data() }));
    document.getElementById("stat-assignments").textContent = assignments.length;
    renderAssignments();
    renderRecentAssignments();
  } catch (err) {
    console.error("Load assignments error:", err);
  }
}

function renderAssignments() {
  const container = document.getElementById("assignments-list");
  if (!assignments.length) {
    container.innerHTML = `<p class="empty-text">No assignments or reminders yet.</p>`;
    return;
  }

  container.innerHTML = assignments.map(a => `
    <div class="assignment-card">
      <span class="type-tag ${a.type}">${a.type.toUpperCase()}</span>
      <h3>${escapeHtml(a.title)}</h3>
      <p>${escapeHtml(a.description)}</p>
      <div class="assignment-meta">
        Posted by ${escapeHtml(a.createdByName || "Teacher")}
        ${a.dueDate ? ` · Due: ${a.dueDate}` : ""}
      </div>
    </div>
  `).join("");
}

function renderRecentAssignments() {
  const container = document.getElementById("recent-assignments");
  if (!assignments.length) {
    container.innerHTML = `<p class="empty-text">No assignments yet.</p>`;
    return;
  }
  container.innerHTML = assignments.slice(0, 3).map(a => `
    <div style="padding: 8px 0; border-bottom: 1px solid var(--line);">
      <strong style="font-size:12px;">${escapeHtml(a.title)}</strong>
      <div style="font-size:10px;color:var(--muted);margin-top:2px;">${a.type} ${a.dueDate ? "· Due " + a.dueDate : ""}</div>
    </div>
  `).join("");
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Date label
const todayLabel = document.getElementById("todayLabel");
if (todayLabel) {
  todayLabel.textContent = new Date().toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric"
  }).toUpperCase();
}

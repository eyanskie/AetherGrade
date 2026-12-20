// AetherGrade - Classwork Version (Option A)
// Auth + Roles + Classwork + Comments + Submissions + Activity + Dark Mode

let currentUser = null;
let currentRole = null;
let classworks = [];
let activities = [];

const motivations = [
  "Success is the sum of small efforts repeated day in and day out.",
  "The expert in anything was once a beginner.",
  "Don't watch the clock; do what it does. Keep going.",
  "The beautiful thing about learning is that no one can take it away from you.",
  "Push yourself, because no one else is going to do it for you.",
  "Great things never come from comfort zones.",
  "It's not about being the best. It's about being better than you were yesterday.",
  "Hard work beats talent when talent doesn't work hard.",
  "Small progress is still progress.",
  "Discipline is the bridge between goals and accomplishment.",
  "Believe you can and you're halfway there.",
  "The future depends on what you do today.",
  "Study while others are sleeping; work while others are loafing.",
  "Your education is a dress rehearsal for a life that is yours to lead.",
  "Dream bigger. Do bigger."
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

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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
    await setDoc(doc(window.firebaseDb, "users", cred.user.uid), {
      name, email, role, createdAt: new Date().toISOString()
    });
    msg.textContent = "Account created! You can now login.";
    msg.className = "auth-msg ok";
    document.getElementById("register-form").reset();
    setTimeout(() => document.querySelector('.auth-tab[data-tab="login"]').click(), 900);
  } catch (err) {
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
    await window.firebaseModules.signInWithEmailAndPassword(window.firebaseAuth, email, pass);
  } catch {
    msg.textContent = "Invalid email or password.";
    msg.className = "auth-msg err";
  }
});

// ========== AUTH STATE ==========
waitForFirebase().then(() => {
  window.firebaseModules.onAuthStateChanged(window.firebaseAuth, async (user) => {
    if (user) {
      currentUser = user;
      try {
        const snap = await window.firebaseModules.getDoc(
          window.firebaseModules.doc(window.firebaseDb, "users", user.uid)
        );
        currentRole = snap.exists() ? snap.data().role : "student";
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

  const name = currentUser.displayName || currentUser.email;
  document.getElementById("user-name").textContent = name;
  document.getElementById("user-role").textContent = currentRole === "teacher" ? "Teacher" : "Student";
  document.getElementById("user-avatar").textContent = name.charAt(0).toUpperCase();
  document.getElementById("role-badge").textContent = currentRole === "teacher" ? "Teacher" : "Student";
  document.getElementById("settings-name").textContent = name;
  document.getElementById("settings-email").textContent = currentUser.email;
  document.getElementById("settings-role").textContent = currentRole === "teacher" ? "Teacher" : "Student";
  document.getElementById("welcome-title").textContent = `Welcome back, ${name.split(" ")[0]}`;

  document.querySelectorAll(".teacher-only").forEach(el => {
    el.style.display = currentRole === "teacher" ? "" : "none";
  });

  loadClassworks();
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
  classwork: "Classwork",
  activity: "Activity",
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

  if (pageName === "classwork") renderClassworks();
  if (pageName === "activity") renderActivity();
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

// ========== COPY INVITE CODE ==========
document.getElementById("btn-copy-code")?.addEventListener("click", () => {
  const code = document.getElementById("invite-code").textContent;
  navigator.clipboard.writeText(code).then(() => {
    toast("Invitation code copied!");
  }).catch(() => {
    toast("Could not copy. Please copy manually.");
  });
});

// ========== CLASSWORK ==========
document.getElementById("btn-new-classwork")?.addEventListener("click", () => {
  document.getElementById("classwork-form-panel").classList.remove("hidden");
});

document.getElementById("btn-cancel-cw")?.addEventListener("click", () => {
  document.getElementById("classwork-form-panel").classList.add("hidden");
  document.getElementById("classwork-form").reset();
  document.getElementById("cw-msg").textContent = "";
});

document.getElementById("classwork-form")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = document.getElementById("cw-title").value.trim();
  const type = document.getElementById("cw-type").value.trim();
  const desc = document.getElementById("cw-desc").value.trim();
  const due = document.getElementById("cw-due").value;
  const msg = document.getElementById("cw-msg");

  msg.textContent = "Posting...";
  msg.className = "form-msg";

  try {
    const { collection, addDoc, serverTimestamp } = window.firebaseModules;
    await addDoc(collection(window.firebaseDb, "classworks"), {
      title,
      typeOfWork: type,
      description: desc,
      dueDate: due || null,
      createdBy: currentUser.uid,
      createdByName: currentUser.displayName || currentUser.email,
      createdAt: serverTimestamp(),
      submissions: [],
      comments: []
    });

    // Also add to activity
    await addDoc(collection(window.firebaseDb, "activities"), {
      type: "new_classwork",
      title: title,
      message: `${currentUser.displayName || "Teacher"} posted new classwork: ${title}`,
      createdAt: serverTimestamp()
    });

    msg.textContent = "Classwork posted!";
    msg.className = "form-msg ok";
    document.getElementById("classwork-form").reset();
    setTimeout(() => {
      document.getElementById("classwork-form-panel").classList.add("hidden");
      msg.textContent = "";
    }, 800);
    toast("Classwork posted successfully");
    loadClassworks();
  } catch (err) {
    console.error(err);
    msg.textContent = "Failed to post. Please try again.";
    msg.className = "form-msg err";
  }
});

async function loadClassworks() {
  try {
    const { collection, getDocs, query, orderBy } = window.firebaseModules;
    const q = query(collection(window.firebaseDb, "classworks"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    classworks = [];
    snap.forEach(d => classworks.push({ id: d.id, ...d.data() }));
    document.getElementById("stat-classwork").textContent = classworks.length;
    renderClassworks();
    renderRecentClasswork();
    loadActivities();
  } catch (err) {
    console.error("Load classworks error:", err);
  }
}

function renderClassworks() {
  const container = document.getElementById("classwork-list");
  if (!classworks.length) {
    container.innerHTML = `<p class="empty-text">No classwork posted yet.</p>`;
    return;
  }

  container.innerHTML = classworks.map(cw => {
    const submissions = cw.submissions || [];
    const comments = cw.comments || [];
    const hasSubmitted = submissions.some(s => s.uid === currentUser.uid);

    return `
    <div class="assignment-card" id="cw-${cw.id}">
      <span class="type-tag assignment">${escapeHtml(cw.typeOfWork || "Classwork")}</span>
      <h3>${escapeHtml(cw.title)}</h3>
      <p>${escapeHtml(cw.description)}</p>
      <div class="assignment-meta">
        Posted by ${escapeHtml(cw.createdByName || "Teacher")}
        ${cw.dueDate ? ` · Due: ${cw.dueDate}` : ""}
        · ${submissions.length} submitted
      </div>

      <!-- Submitted Students -->
      <div style="margin-top:12px;">
        <strong style="font-size:12px;">Students who submitted (${submissions.length})</strong>
        <div style="font-size:12px;color:var(--muted);margin-top:4px;">
          ${submissions.length ? submissions.map(s => escapeHtml(s.name)).join(", ") : "No one has submitted yet."}
        </div>
      </div>

      <!-- Submit Button (Student) -->
      ${currentRole === "student" ? `
        <div style="margin-top:12px;">
          ${hasSubmitted
            ? `<span class="pill success">You already submitted</span>`
            : `<button class="btn-primary" onclick="submitClasswork('${cw.id}')">Mark as Submitted</button>`
          }
        </div>
      ` : ""}

      <!-- Comments Section -->
      <div style="margin-top:16px;border-top:1px solid var(--line);padding-top:12px;">
        <strong style="font-size:12px;">Discussion (${comments.length})</strong>
        <div id="comments-${cw.id}" style="margin-top:8px;">
          ${comments.length ? comments.map(c => `
            <div style="padding:8px 0;border-bottom:1px solid var(--line);font-size:12px;">
              <strong>${escapeHtml(c.name)}</strong>
              <span style="color:var(--muted);font-size:10px;"> · ${c.time || ""}</span>
              <div style="margin-top:2px;">${escapeHtml(c.text)}</div>
            </div>
          `).join("") : `<p style="font-size:12px;color:var(--muted);">No comments yet.</p>`}
        </div>

        <div style="display:flex;gap:8px;margin-top:10px;">
          <input type="text" id="comment-input-${cw.id}" placeholder="Write a comment or @mention..." 
            style="flex:1;padding:8px 10px;border-radius:8px;border:1px solid var(--line);background:var(--canvas);color:var(--ink);font-size:12px;">
          <button class="btn-primary" onclick="postComment('${cw.id}')">Post</button>
        </div>
      </div>
    </div>
  `}).join("");
}

function renderRecentClasswork() {
  const container = document.getElementById("recent-classwork");
  if (!classworks.length) {
    container.innerHTML = `<p class="empty-text">No classwork yet.</p>`;
    return;
  }
  container.innerHTML = classworks.slice(0, 3).map(cw => `
    <div style="padding:8px 0;border-bottom:1px solid var(--line);">
      <strong style="font-size:12px;">${escapeHtml(cw.title)}</strong>
      <div style="font-size:10px;color:var(--muted);margin-top:2px;">${escapeHtml(cw.typeOfWork)} ${cw.dueDate ? "· Due " + cw.dueDate : ""}</div>
    </div>
  `).join("");
}

// Submit Classwork (Student)
window.submitClasswork = async function(cwId) {
  try {
    const { doc, updateDoc, arrayUnion } = window.firebaseModules;
    const ref = doc(window.firebaseDb, "classworks", cwId);
    await updateDoc(ref, {
      submissions: arrayUnion({
        uid: currentUser.uid,
        name: currentUser.displayName || currentUser.email,
        submittedAt: new Date().toISOString()
      })
    });
    toast("Marked as submitted!");
    loadClassworks();
  } catch (err) {
    console.error(err);
    toast("Failed to submit. Try again.");
  }
};

// Post Comment
window.postComment = async function(cwId) {
  const input = document.getElementById(`comment-input-${cwId}`);
  const text = input.value.trim();
  if (!text) return;

  try {
    const { doc, updateDoc, arrayUnion, collection, addDoc, serverTimestamp } = window.firebaseModules;
    const ref = doc(window.firebaseDb, "classworks", cwId);
    const comment = {
      uid: currentUser.uid,
      name: currentUser.displayName || currentUser.email,
      text,
      time: new Date().toLocaleString()
    };
    await updateDoc(ref, {
      comments: arrayUnion(comment)
    });

    // Add to activity if it's a mention
    if (text.includes("@")) {
      await addDoc(collection(window.firebaseDb, "activities"), {
        type: "mention",
        title: "New mention",
        message: `${currentUser.displayName || "Someone"} mentioned in a classwork discussion.`,
        createdAt: serverTimestamp()
      });
    }

    input.value = "";
    toast("Comment posted");
    loadClassworks();
  } catch (err) {
    console.error(err);
    toast("Failed to post comment.");
  }
};

// ========== ACTIVITY ==========
async function loadActivities() {
  try {
    const { collection, getDocs, query, orderBy } = window.firebaseModules;
    const q = query(collection(window.firebaseDb, "activities"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    activities = [];
    snap.forEach(d => activities.push({ id: d.id, ...d.data() }));
    renderActivity();
  } catch (err) {
    console.error("Load activities error:", err);
  }
}

function renderActivity() {
  const container = document.getElementById("activity-list");
  if (!activities.length) {
    container.innerHTML = `<p class="empty-text">No recent activity.</p>`;
    return;
  }
  container.innerHTML = activities.map(a => `
    <div class="assignment-card">
      <strong style="font-size:13px;">${escapeHtml(a.title || a.type)}</strong>
      <p style="font-size:12px;color:var(--muted);margin-top:4px;">${escapeHtml(a.message)}</p>
    </div>
  `).join("");
}

// Date
const todayLabel = document.getElementById("todayLabel");
if (todayLabel) {
  todayLabel.textContent = new Date().toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric"
  }).toUpperCase();
}

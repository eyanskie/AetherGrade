// AetherGrade - Full Version (Students + Gradebook + Announcements + Classwork)
let currentUser = null, currentRole = null, hasJoinedClass = false;
let students = [], grades = [], classworks = [], announcements = [], activities = [];
const CLASS_CODE = "K8P2X9";

const motivations = [
  "Success is the sum of small efforts repeated day in and day out.",
  "The expert in anything was once a beginner.",
  "Don't watch the clock; do what it does. Keep going.",
  "Push yourself, because no one else is going to do it for you.",
  "Great things never come from comfort zones.",
  "Hard work beats talent when talent doesn't work hard.",
  "Small progress is still progress.",
  "Discipline is the bridge between goals and accomplishment.",
  "Believe you can and you're halfway there.",
  "The future depends on what you do today."
];

function waitForFirebase() {
  return new Promise(r => { const c = () => window.firebaseAuth && window.firebaseModules ? r() : setTimeout(c, 40); c(); });
}
function toast(m) { const e = document.getElementById("toast"); e.textContent = m; e.classList.add("show"); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove("show"), 2800); }
function escapeHtml(s) { return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
function scoreToGrade(s) {
  if (s >= 96) return "1.00"; if (s >= 94) return "1.25"; if (s >= 91) return "1.50";
  if (s >= 89) return "1.75"; if (s >= 86) return "2.00"; if (s >= 83) return "2.25";
  if (s >= 80) return "2.50"; if (s >= 77) return "2.75"; if (s >= 75) return "3.00";
  if (s >= 70) return "4.00"; return "5.00";
}
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2,7); }

// AUTH TABS
document.querySelectorAll(".auth-tab").forEach(t => t.addEventListener("click", () => {
  document.querySelectorAll(".auth-tab").forEach(x => x.classList.remove("active"));
  document.querySelectorAll(".auth-form").forEach(x => x.classList.remove("active"));
  t.classList.add("active");
  document.getElementById(t.dataset.tab + "-form").classList.add("active");
}));

// REGISTER
document.getElementById("register-form").addEventListener("submit", async e => {
  e.preventDefault();
  const name = document.getElementById("reg-name").value.trim();
  const email = document.getElementById("reg-email").value.trim().toLowerCase();
  const pass = document.getElementById("reg-password").value;
  const role = document.getElementById("reg-role").value;
  const msg = document.getElementById("register-msg");
  if (!role) { msg.textContent = "Select a role."; msg.className = "auth-msg err"; return; }
  msg.textContent = "Creating account..."; msg.className = "auth-msg";
  try {
    await waitForFirebase();
    const { createUserWithEmailAndPassword, updateProfile, doc, setDoc } = window.firebaseModules;
    const cred = await createUserWithEmailAndPassword(window.firebaseAuth, email, pass);
    await updateProfile(cred.user, { displayName: name });
    await setDoc(doc(window.firebaseDb, "users", cred.user.uid), {
      name, email, role, joinedClass: role === "teacher", createdAt: new Date().toISOString()
    });
    msg.textContent = "Account created! Please login."; msg.className = "auth-msg ok";
    document.getElementById("register-form").reset();
    setTimeout(() => document.querySelector('.auth-tab[data-tab="login"]').click(), 900);
  } catch (err) {
    msg.textContent = err.code === "auth/email-already-in-use" ? "Email already registered." : (err.message || "Failed");
    msg.className = "auth-msg err";
  }
});

// LOGIN
document.getElementById("login-form").addEventListener("submit", async e => {
  e.preventDefault();
  const msg = document.getElementById("login-msg");
  msg.textContent = "Logging in..."; msg.className = "auth-msg";
  try {
    await waitForFirebase();
    await window.firebaseModules.signInWithEmailAndPassword(
      window.firebaseAuth,
      document.getElementById("login-email").value.trim().toLowerCase(),
      document.getElementById("login-password").value
    );
  } catch { msg.textContent = "Invalid email or password."; msg.className = "auth-msg err"; }
});

// AUTH STATE
waitForFirebase().then(() => {
  window.firebaseModules.onAuthStateChanged(window.firebaseAuth, async user => {
    if (!user) { showAuth(); return; }
    currentUser = user;
    try {
      const snap = await window.firebaseModules.getDoc(window.firebaseModules.doc(window.firebaseDb, "users", user.uid));
      if (snap.exists()) {
        const d = snap.data();
        currentRole = d.role || "student";
        hasJoinedClass = d.joinedClass === true || currentRole === "teacher";
      } else { currentRole = "student"; hasJoinedClass = false; }
    } catch { currentRole = "student"; hasJoinedClass = false; }

    if (currentRole === "student" && !hasJoinedClass) showJoinScreen();
    else showApp();
  });
});

function showAuth() {
  document.getElementById("auth-screen").style.display = "flex";
  document.getElementById("join-screen").classList.add("hidden");
  document.getElementById("app").classList.add("hidden");
}
function showJoinScreen() {
  document.getElementById("auth-screen").style.display = "none";
  document.getElementById("join-screen").classList.remove("hidden");
  document.getElementById("app").classList.add("hidden");
}
function showApp() {
  document.getElementById("auth-screen").style.display = "none";
  document.getElementById("join-screen").classList.add("hidden");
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

  document.querySelectorAll(".teacher-only").forEach(el => el.style.display = currentRole === "teacher" ? "" : "none");

  loadAllData();
  showRandomMotivation();
  showPage("dashboard");
}

// JOIN CLASS
document.getElementById("btn-join-class").addEventListener("click", async () => {
  const code = document.getElementById("join-code").value.trim().toUpperCase();
  const msg = document.getElementById("join-msg");
  if (code !== CLASS_CODE) { msg.textContent = "Invalid invitation code."; msg.className = "auth-msg err"; return; }
  msg.textContent = "Joining..."; msg.className = "auth-msg";
  try {
    const { doc, updateDoc, setDoc } = window.firebaseModules;
    await updateDoc(doc(window.firebaseDb, "users", currentUser.uid), { joinedClass: true, classCode: CLASS_CODE });
    await setDoc(doc(window.firebaseDb, "classMembers", currentUser.uid), {
      uid: currentUser.uid, name: currentUser.displayName || currentUser.email,
      email: currentUser.email, role: "student", joinedAt: new Date().toISOString()
    });
    hasJoinedClass = true;
    toast("Joined BSIT 1D successfully!");
    showApp();
  } catch (err) { console.error(err); msg.textContent = "Failed to join."; msg.className = "auth-msg err"; }
});
document.getElementById("btn-logout-join").addEventListener("click", () => window.firebaseModules.signOut(window.firebaseAuth));
document.getElementById("logout-btn").addEventListener("click", () => window.firebaseModules.signOut(window.firebaseAuth));

// NAVIGATION
const sidebar = document.getElementById("sidebar"), overlay = document.getElementById("sidebar-overlay");
document.getElementById("mobileMenu").addEventListener("click", () => { sidebar.classList.toggle("open"); overlay.classList.toggle("open"); });
overlay.addEventListener("click", () => { sidebar.classList.remove("open"); overlay.classList.remove("open"); });

const pageNames = { dashboard:"Dashboard", classroom:"Classroom", students:"Students", grades:"Gradebook", classwork:"Classwork", announcements:"Announcements", activity:"Activity", reports:"Reports", settings:"Settings" };
function showPage(p) {
  document.querySelectorAll(".page").forEach(x => x.classList.add("hidden"));
  const t = document.getElementById("page-" + p); if (t) t.classList.remove("hidden");
  document.getElementById("pageCrumb").textContent = pageNames[p] || "Dashboard";
  document.querySelectorAll(".nav-item[data-page]").forEach(b => b.classList.toggle("active", b.dataset.page === p));
  sidebar.classList.remove("open"); overlay.classList.remove("open");
  if (p === "students") renderStudents();
  if (p === "grades") { populateStudentSelect(); renderGrades(); }
  if (p === "classwork") renderClassworks();
  if (p === "announcements") renderAnnouncements();
  if (p === "activity") renderActivity();
  if (p === "reports") renderReport();
  if (p === "dashboard") updateDashboard();
}
document.querySelectorAll(".nav-item[data-page]").forEach(b => b.addEventListener("click", () => showPage(b.dataset.page)));

// THEME + MOTIVATION
function showRandomMotivation() { document.getElementById("motivation-text").textContent = `"${motivations[Math.floor(Math.random()*motivations.length)]}"`; }
const themeLabel = document.getElementById("theme-label");
if (localStorage.getItem("aethergrade_theme") === "dark") { document.body.classList.add("dark"); themeLabel.textContent = "Light Mode"; }
document.getElementById("theme-toggle").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const d = document.body.classList.contains("dark");
  themeLabel.textContent = d ? "Light Mode" : "Dark Mode";
  localStorage.setItem("aethergrade_theme", d ? "dark" : "light");
});
document.getElementById("btn-copy-code")?.addEventListener("click", () => navigator.clipboard.writeText(CLASS_CODE).then(() => toast("Code copied!")));

// ========== LOAD ALL DATA ==========
async function loadAllData() {
  await Promise.all([loadStudents(), loadGrades(), loadClassworks(), loadAnnouncements(), loadActivities()]);
  updateDashboard();
}

async function loadStudents() {
  try {
    const snap = await window.firebaseModules.getDocs(window.firebaseModules.collection(window.firebaseDb, "students"));
    students = []; snap.forEach(d => students.push({ id: d.id, ...d.data() }));
    document.getElementById("stat-students").textContent = students.length;
    document.getElementById("class-student-count").textContent = students.length;
  } catch (e) { console.error(e); }
}
async function loadGrades() {
  try {
    const snap = await window.firebaseModules.getDocs(window.firebaseModules.collection(window.firebaseDb, "grades"));
    grades = []; snap.forEach(d => grades.push({ id: d.id, ...d.data() }));
  } catch (e) { console.error(e); }
}
async function loadClassworks() {
  try {
    const q = window.firebaseModules.query(window.firebaseModules.collection(window.firebaseDb, "classworks"), window.firebaseModules.orderBy("createdAt", "desc"));
    const snap = await window.firebaseModules.getDocs(q);
    classworks = []; snap.forEach(d => classworks.push({ id: d.id, ...d.data() }));
    document.getElementById("stat-classwork").textContent = classworks.length;
  } catch (e) { console.error(e); }
}
async function loadAnnouncements() {
  try {
    const q = window.firebaseModules.query(window.firebaseModules.collection(window.firebaseDb, "announcements"), window.firebaseModules.orderBy("createdAt", "desc"));
    const snap = await window.firebaseModules.getDocs(q);
    announcements = []; snap.forEach(d => announcements.push({ id: d.id, ...d.data() }));
    document.getElementById("stat-announcements").textContent = announcements.length;
  } catch (e) { console.error(e); }
}
async function loadActivities() {
  try {
    const q = window.firebaseModules.query(window.firebaseModules.collection(window.firebaseDb, "activities"), window.firebaseModules.orderBy("createdAt", "desc"));
    const snap = await window.firebaseModules.getDocs(q);
    activities = []; snap.forEach(d => activities.push({ id: d.id, ...d.data() }));
  } catch (e) { console.error(e); }
}

function updateDashboard() {
  // Average
  if (grades.length) {
    const avg = grades.reduce((s, g) => s + Number(g.score), 0) / grades.length;
    document.getElementById("stat-average").textContent = avg.toFixed(1);
  } else document.getElementById("stat-average").textContent = "—";

  // Recent activity
  const box = document.getElementById("dashboard-activity");
  if (!activities.length) box.innerHTML = `<p class="empty-text">No recent activity.</p>`;
  else box.innerHTML = activities.slice(0, 5).map(a => `
    <div style="padding:8px 0;border-bottom:1px solid var(--line);font-size:12px;">
      <strong>${escapeHtml(a.title || a.type)}</strong>
      <div style="color:var(--muted);margin-top:2px;">${escapeHtml(a.message)}</div>
    </div>`).join("");
}

// ========== STUDENTS ==========
document.getElementById("btn-add-student")?.addEventListener("click", () => {
  document.getElementById("student-form-title").textContent = "Add Student";
  document.getElementById("student-edit-id").value = "";
  document.getElementById("student-form").reset();
  document.getElementById("student-form-panel").classList.remove("hidden");
});
document.getElementById("btn-cancel-student")?.addEventListener("click", () => {
  document.getElementById("student-form-panel").classList.add("hidden");
});

document.getElementById("student-form")?.addEventListener("submit", async e => {
  e.preventDefault();
  const editId = document.getElementById("student-edit-id").value;
  const studentId = document.getElementById("student-id").value.trim();
  const name = document.getElementById("student-name").value.trim();
  const email = document.getElementById("student-email").value.trim();
  const status = document.getElementById("student-status").value;
  const msg = document.getElementById("student-msg");
  msg.textContent = "Saving..."; msg.className = "form-msg";

  try {
    const { doc, setDoc, collection, addDoc } = window.firebaseModules;
    const data = { studentId, name, email, status, updatedAt: new Date().toISOString() };
    if (editId) {
      await setDoc(doc(window.firebaseDb, "students", editId), data, { merge: true });
    } else {
      data.createdAt = new Date().toISOString();
      await addDoc(collection(window.firebaseDb, "students"), data);
    }
    msg.textContent = "Saved!"; msg.className = "form-msg ok";
    document.getElementById("student-form").reset();
    setTimeout(() => { document.getElementById("student-form-panel").classList.add("hidden"); msg.textContent = ""; }, 700);
    toast("Student saved");
    await loadStudents();
    renderStudents();
  } catch (err) { console.error(err); msg.textContent = "Failed to save."; msg.className = "form-msg err"; }
});

function renderStudents() {
  const q = (document.getElementById("student-search")?.value || "").toLowerCase();
  let list = students;
  if (q) list = students.filter(s => s.name.toLowerCase().includes(q) || (s.studentId||"").toLowerCase().includes(q));
  const box = document.getElementById("students-list");
  if (!list.length) { box.innerHTML = `<p class="empty-text">No students found.</p>`; return; }

  box.innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>STUDENT ID</th><th>NAME</th><th>EMAIL</th><th>STATUS</th>${currentRole==="teacher"?"<th></th>":""}</tr></thead>
    <tbody>${list.map(s => `
      <tr>
        <td>${escapeHtml(s.studentId)}</td>
        <td><strong>${escapeHtml(s.name)}</strong></td>
        <td>${escapeHtml(s.email||"—")}</td>
        <td><span class="pill ${s.status==="Active"?"success":""}">${escapeHtml(s.status||"Active")}</span></td>
        ${currentRole==="teacher" ? `<td>
          <button class="btn-ghost" style="padding:4px 8px;font-size:11px" onclick="editStudent('${s.id}')">Edit</button>
          <button class="btn-ghost" style="padding:4px 8px;font-size:11px;color:var(--red)" onclick="deleteStudent('${s.id}')">Delete</button>
        </td>` : ""}
      </tr>`).join("")}
    </tbody></table></div>`;
}
document.getElementById("student-search")?.addEventListener("input", renderStudents);

window.editStudent = function(id) {
  const s = students.find(x => x.id === id); if (!s) return;
  document.getElementById("student-form-title").textContent = "Edit Student";
  document.getElementById("student-edit-id").value = id;
  document.getElementById("student-id").value = s.studentId || "";
  document.getElementById("student-name").value = s.name || "";
  document.getElementById("student-email").value = s.email || "";
  document.getElementById("student-status").value = s.status || "Active";
  document.getElementById("student-form-panel").classList.remove("hidden");
};
window.deleteStudent = async function(id) {
  if (!confirm("Delete this student?")) return;
  try {
    await window.firebaseModules.deleteDoc(window.firebaseModules.doc(window.firebaseDb, "students", id));
    toast("Student deleted");
    await loadStudents(); renderStudents();
  } catch (e) { toast("Failed to delete"); }
};

// ========== GRADES ==========
function populateStudentSelect() {
  const sel = document.getElementById("grade-student");
  if (!sel) return;
  sel.innerHTML = `<option value="">Select student</option>` + students.map(s =>
    `<option value="${s.id}" data-name="${escapeHtml(s.name)}">${escapeHtml(s.studentId)} — ${escapeHtml(s.name)}</option>`).join("");
  // subjects
  const subjects = [...new Set(grades.map(g => g.subject))].sort();
  document.getElementById("subject-list").innerHTML = subjects.map(s => `<option value="${escapeHtml(s)}">`).join("");
}

document.getElementById("btn-add-grade")?.addEventListener("click", () => {
  document.getElementById("grade-edit-id").value = "";
  document.getElementById("grade-form").reset();
  populateStudentSelect();
  document.getElementById("grade-form-panel").classList.remove("hidden");
});
document.getElementById("btn-cancel-grade")?.addEventListener("click", () => {
  document.getElementById("grade-form-panel").classList.add("hidden");
});

document.getElementById("grade-form")?.addEventListener("submit", async e => {
  e.preventDefault();
  const editId = document.getElementById("grade-edit-id").value;
  const studentSel = document.getElementById("grade-student");
  const studentDocId = studentSel.value;
  const studentName = studentSel.options[studentSel.selectedIndex]?.dataset.name || "";
  const subject = document.getElementById("grade-subject").value.trim();
  const term = document.getElementById("grade-term").value;
  const score = parseFloat(document.getElementById("grade-score").value);
  const msg = document.getElementById("grade-msg");

  if (!studentDocId || isNaN(score)) { msg.textContent = "Please fill all required fields."; msg.className = "form-msg err"; return; }
  msg.textContent = "Saving..."; msg.className = "form-msg";

  try {
    const { doc, setDoc, collection, addDoc } = window.firebaseModules;
    const data = {
      studentDocId, studentName, subject, term, score,
      grade: scoreToGrade(score),
      updatedAt: new Date().toISOString()
    };
    if (editId) {
      await setDoc(doc(window.firebaseDb, "grades", editId), data, { merge: true });
    } else {
      data.createdAt = new Date().toISOString();
      await addDoc(collection(window.firebaseDb, "grades"), data);
    }
    msg.textContent = "Saved!"; msg.className = "form-msg ok";
    setTimeout(() => { document.getElementById("grade-form-panel").classList.add("hidden"); msg.textContent = ""; }, 700);
    toast("Grade saved");
    await loadGrades(); renderGrades(); updateDashboard();
  } catch (err) { console.error(err); msg.textContent = "Failed to save grade."; msg.className = "form-msg err"; }
});

function renderGrades() {
  const termF = document.getElementById("filter-term")?.value || "";
  const q = (document.getElementById("grade-search")?.value || "").toLowerCase();
  let list = grades;
  if (termF) list = list.filter(g => g.term === termF);
  if (q) list = list.filter(g => (g.studentName||"").toLowerCase().includes(q) || (g.subject||"").toLowerCase().includes(q));

  const box = document.getElementById("grades-list");
  if (!list.length) { box.innerHTML = `<p class="empty-text">No grade records found.</p>`; return; }

  box.innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>STUDENT</th><th>SUBJECT</th><th>TERM</th><th>SCORE</th><th>GRADE</th>${currentRole==="teacher"?"<th></th>":""}</tr></thead>
    <tbody>${list.map(g => `
      <tr>
        <td><strong>${escapeHtml(g.studentName)}</strong></td>
        <td>${escapeHtml(g.subject)}</td>
        <td>${escapeHtml(g.term)}</td>
        <td>${g.score}</td>
        <td><span class="pill success">${g.grade}</span></td>
        ${currentRole==="teacher" ? `<td>
          <button class="btn-ghost" style="padding:4px 8px;font-size:11px" onclick="editGrade('${g.id}')">Edit</button>
          <button class="btn-ghost" style="padding:4px 8px;font-size:11px;color:var(--red)" onclick="deleteGrade('${g.id}')">Delete</button>
        </td>` : ""}
      </tr>`).join("")}
    </tbody></table></div>`;
}
document.getElementById("filter-term")?.addEventListener("change", renderGrades);
document.getElementById("grade-search")?.addEventListener("input", renderGrades);

window.editGrade = function(id) {
  const g = grades.find(x => x.id === id); if (!g) return;
  populateStudentSelect();
  document.getElementById("grade-edit-id").value = id;
  document.getElementById("grade-student").value = g.studentDocId || "";
  document.getElementById("grade-subject").value = g.subject || "";
  document.getElementById("grade-term").value = g.term || "Prelim";
  document.getElementById("grade-score").value = g.score;
  document.getElementById("grade-form-panel").classList.remove("hidden");
};
window.deleteGrade = async function(id) {
  if (!confirm("Delete this grade record?")) return;
  try {
    await window.firebaseModules.deleteDoc(window.firebaseModules.doc(window.firebaseDb, "grades", id));
    toast("Grade deleted");
    await loadGrades(); renderGrades(); updateDashboard();
  } catch { toast("Failed to delete"); }
};

// ========== CLASSWORK (simplified from previous) ==========
document.getElementById("btn-new-classwork")?.addEventListener("click", () => document.getElementById("classwork-form-panel").classList.remove("hidden"));
document.getElementById("btn-cancel-cw")?.addEventListener("click", () => { document.getElementById("classwork-form-panel").classList.add("hidden"); document.getElementById("classwork-form").reset(); });

document.getElementById("classwork-form")?.addEventListener("submit", async e => {
  e.preventDefault();
  const msg = document.getElementById("cw-msg");
  msg.textContent = "Posting..."; msg.className = "form-msg";
  try {
    const { collection, addDoc, serverTimestamp } = window.firebaseModules;
    await addDoc(collection(window.firebaseDb, "classworks"), {
      title: document.getElementById("cw-title").value.trim(),
      typeOfWork: document.getElementById("cw-type").value.trim(),
      description: document.getElementById("cw-desc").value.trim(),
      dueDate: document.getElementById("cw-due").value || null,
      createdBy: currentUser.uid,
      createdByName: currentUser.displayName || currentUser.email,
      createdAt: serverTimestamp(),
      submissions: [], comments: []
    });
    await addDoc(collection(window.firebaseDb, "activities"), {
      type: "classwork", title: "New Classwork",
      message: `${currentUser.displayName || "Teacher"} posted new classwork.`,
      createdAt: serverTimestamp()
    });
    msg.textContent = "Posted!"; msg.className = "form-msg ok";
    setTimeout(() => { document.getElementById("classwork-form-panel").classList.add("hidden"); document.getElementById("classwork-form").reset(); msg.textContent=""; }, 700);
    toast("Classwork posted");
    await loadClassworks(); renderClassworks(); loadActivities();
  } catch (err) { console.error(err); msg.textContent = "Failed."; msg.className = "form-msg err"; }
});

function renderClassworks() {
  const box = document.getElementById("classwork-list");
  if (!classworks.length) { box.innerHTML = `<p class="empty-text">No classwork yet.</p>`; return; }
  box.innerHTML = classworks.map(cw => {
    const subs = cw.submissions || [];
    const mySub = subs.find(s => s.uid === currentUser.uid);
    return `<div class="assignment-card">
      <span class="type-tag assignment">${escapeHtml(cw.typeOfWork)}</span>
      <h3>${escapeHtml(cw.title)}</h3>
      <p>${escapeHtml(cw.description)}</p>
      <div class="assignment-meta">By ${escapeHtml(cw.createdByName)} ${cw.dueDate ? "· Due "+cw.dueDate : ""} · ${subs.length} submitted</div>
      <div style="margin-top:10px;font-size:12px"><strong>Submitted:</strong> ${subs.length ? subs.map(s=>escapeHtml(s.name)).join(", ") : "None yet"}</div>
      ${currentRole==="student" ? `<div style="margin-top:12px">
        ${mySub ? `<span class="pill success">Submitted</span>` : 
          `<button class="btn-primary" onclick="submitWork('${cw.id}')">Mark as Submitted</button>`}
      </div>` : ""}
    </div>`;
  }).join("");
}
window.submitWork = async function(id) {
  try {
    await window.firebaseModules.updateDoc(window.firebaseModules.doc(window.firebaseDb, "classworks", id), {
      submissions: window.firebaseModules.arrayUnion({
        uid: currentUser.uid, name: currentUser.displayName || currentUser.email,
        submittedAt: new Date().toISOString()
      })
    });
    toast("Submitted!");
    await loadClassworks(); renderClassworks();
  } catch { toast("Failed to submit"); }
};

// ========== ANNOUNCEMENTS ==========
document.getElementById("btn-new-announcement")?.addEventListener("click", () => document.getElementById("announcement-form-panel").classList.remove("hidden"));
document.getElementById("btn-cancel-ann")?.addEventListener("click", () => { document.getElementById("announcement-form-panel").classList.add("hidden"); document.getElementById("announcement-form").reset(); });

document.getElementById("announcement-form")?.addEventListener("submit", async e => {
  e.preventDefault();
  const msg = document.getElementById("ann-msg");
  msg.textContent = "Posting..."; msg.className = "form-msg";
  try {
    const { collection, addDoc, serverTimestamp } = window.firebaseModules;
    await addDoc(collection(window.firebaseDb, "announcements"), {
      title: document.getElementById("ann-title").value.trim(),
      message: document.getElementById("ann-message").value.trim(),
      createdBy: currentUser.uid,
      createdByName: currentUser.displayName || currentUser.email,
      createdAt: serverTimestamp()
    });
    await addDoc(collection(window.firebaseDb, "activities"), {
      type: "announcement", title: "New Announcement",
      message: `${currentUser.displayName || "Teacher"} posted an announcement.`,
      createdAt: serverTimestamp()
    });
    msg.textContent = "Posted!"; msg.className = "form-msg ok";
    setTimeout(() => { document.getElementById("announcement-form-panel").classList.add("hidden"); document.getElementById("announcement-form").reset(); msg.textContent=""; }, 700);
    toast("Announcement posted");
    await loadAnnouncements(); renderAnnouncements(); loadActivities();
  } catch (err) { console.error(err); msg.textContent = "Failed."; msg.className = "form-msg err"; }
});

function renderAnnouncements() {
  const box = document.getElementById("announcements-list");
  if (!announcements.length) { box.innerHTML = `<p class="empty-text">No announcements yet.</p>`; return; }
  box.innerHTML = announcements.map(a => `
    <div class="assignment-card">
      <h3>${escapeHtml(a.title)}</h3>
      <p>${escapeHtml(a.message)}</p>
      <div class="assignment-meta">By ${escapeHtml(a.createdByName || "Teacher")}</div>
    </div>`).join("");
}

// ========== ACTIVITY & REPORTS ==========
function renderActivity() {
  const box = document.getElementById("activity-list");
  if (!activities.length) { box.innerHTML = `<p class="empty-text">No recent activity.</p>`; return; }
  box.innerHTML = activities.map(a => `
    <div class="assignment-card">
      <strong style="font-size:13px">${escapeHtml(a.title || a.type)}</strong>
      <p style="font-size:12px;color:var(--muted);margin-top:4px">${escapeHtml(a.message)}</p>
    </div>`).join("");
}

function renderReport() {
  const box = document.getElementById("report-content");
  if (!grades.length) { box.innerHTML = `<p class="empty-text">Add grades first to generate reports.</p>`; return; }

  // Simple standing by average
  const byStudent = {};
  grades.forEach(g => {
    if (!byStudent[g.studentName]) byStudent[g.studentName] = [];
    byStudent[g.studentName].push(Number(g.score));
  });
  const ranking = Object.keys(byStudent).map(name => ({
    name,
    avg: byStudent[name].reduce((a,b)=>a+b,0) / byStudent[name].length,
    count: byStudent[name].length
  })).sort((a,b) => b.avg - a.avg);

  box.innerHTML = `<div class="table-wrap"><table>
    <thead><tr><th>RANK</th><th>STUDENT</th><th>AVERAGE</th><th>RECORDS</th></tr></thead>
    <tbody>${ranking.map((r,i) => `
      <tr>
        <td><strong>${i+1}</strong></td>
        <td>${escapeHtml(r.name)}</td>
        <td>${r.avg.toFixed(2)}</td>
        <td>${r.count}</td>
      </tr>`).join("")}
    </tbody></table></div>`;
}

// Date
const todayLabel = document.getElementById("todayLabel");
if (todayLabel) todayLabel.textContent = new Date().toLocaleDateString("en-US", { weekday:"long", month:"long", day:"numeric" }).toUpperCase();

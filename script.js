
// AetherGrade starter interface
// This version uses demonstration content only. Firebase will be connected later.

const navigationButtons = document.querySelectorAll("[data-page]");
const pageTitle = document.getElementById("pageTitle");
const pageCrumb = document.getElementById("pageCrumb");
const pageSubtitle = document.getElementById("pageSubtitle");
const sidebar = document.getElementById("sidebar");
const mobileMenu = document.getElementById("mobileMenu");

const pageInformation = {
  dashboard: {
    title: "Good morning, Teacher",
    crumb: "Dashboard",
    subtitle: "Here is what's happening in your classroom today."
  },
  classroom: {
    title: "Classroom",
    crumb: "Classroom",
    subtitle: "Manage your BSIT 1D classroom and its details."
  },
  students: {
    title: "Students",
    crumb: "Students",
    subtitle: "View and organize students in your classroom."
  },
  grades: {
    title: "Gradebook",
    crumb: "Gradebook",
    subtitle: "Review and manage academic performance records."
  },
  reports: {
    title: "Reports",
    crumb: "Reports",
    subtitle: "Prepare summaries of classroom performance."
  },
  settings: {
    title: "Settings",
    crumb: "Settings",
    subtitle: "Manage your AetherGrade preferences."
  }
};

function showPage(pageName) {
  const page = pageInformation[pageName];

  if (!page) {
    return;
  }

  pageTitle.textContent = page.title;
  pageCrumb.textContent = page.crumb;
  pageSubtitle.textContent = page.subtitle;

  document.querySelectorAll(".nav-item[data-page]").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === pageName);
  });

  sidebar.classList.remove("open");
}

navigationButtons.forEach((button) => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

mobileMenu.addEventListener("click", () => {
  sidebar.classList.toggle("open");
});

document.getElementById("addStudentButton").addEventListener("click", () => {
  alert("Student registration will be added in a later development step. This starter version uses sample data only.");
});

const todayLabel = document.getElementById("todayLabel");
const today = new Date();

todayLabel.textContent = today.toLocaleDateString("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric"
}).toUpperCase();

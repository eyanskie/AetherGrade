// AetherGrade - Stage 2 Interface

const navigationButtons = document.querySelectorAll("[data-page]");
const pageCrumb = document.getElementById("pageCrumb");
const sidebar = document.getElementById("sidebar");
const mobileMenu = document.getElementById("mobileMenu");

const pageNames = {
  dashboard: "Dashboard",
  classroom: "Classroom",
  students: "Students",
  grades: "Gradebook",
  reports: "Reports",
  settings: "Settings"
};

function showPage(pageName) {
  // Hide all pages
  document.querySelectorAll(".page").forEach((page) => {
    page.classList.add("hidden");
  });

  // Show selected page
  const target = document.getElementById("page-" + pageName);
  if (target) {
    target.classList.remove("hidden");
  }

  // Update breadcrumb
  pageCrumb.textContent = pageNames[pageName] || "Dashboard";

  // Update active nav button
  document.querySelectorAll(".nav-item[data-page]").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === pageName);
  });

  // Close mobile sidebar
  sidebar.classList.remove("open");
}

// Navigation click
navigationButtons.forEach((button) => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

// Mobile menu toggle
mobileMenu.addEventListener("click", () => {
  sidebar.classList.toggle("open");
});

// Add student button (placeholder)
const addStudentButton = document.getElementById("addStudentButton");
if (addStudentButton) {
  addStudentButton.addEventListener("click", () => {
    alert("Student registration will be added in a later development step.\nThis is still the demo interface.");
  });
}

// Set today's date
const todayLabel = document.getElementById("todayLabel");
if (todayLabel) {
  const today = new Date();
  todayLabel.textContent = today.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric"
  }).toUpperCase();
}

// Show dashboard by default
showPage("dashboard");

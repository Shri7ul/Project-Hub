"use strict";

const state = {
  projects: [],
  activeCategory: "All",
  query: "",
};

const els = {
  html: document.documentElement,
  themeToggle: document.getElementById("themeToggle"),
  exploreButton: document.getElementById("exploreButton"),
  projectCount: document.getElementById("projectCount"),
  categoryCount: document.getElementById("categoryCount"),
  resultSummary: document.getElementById("resultSummary"),
  search: document.getElementById("projectSearch"),
  filters: document.getElementById("categoryFilters"),
  grid: document.getElementById("projectsGrid"),
  emptyState: document.getElementById("emptyState"),
  dataFrame: document.getElementById("projectDataFrame"),
};

const icons = {
  ai: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8 14.8 9l6.8 1-4.9 4.8 1.2 6.8L12 18.4l-6.1 3.2 1.2-6.8L2.2 10 9 9 12 2.8Z"/></svg>',
  university: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2.5 8l9.5 5 9.5-5L12 3Zm-6 9.5v4.1c0 1.7 2.7 3.4 6 3.4s6-1.7 6-3.4v-4.1l-6 3.2-6-3.2Z"/></svg>',
  automation: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.3 2h5.4l.7 3a8.7 8.7 0 0 1 2 1.2l2.9-.9 2.7 4.8-2.2 2.1v2.4l2.2 2.1-2.7 4.8-2.9-.9a8.7 8.7 0 0 1-2 1.2l-.7 3H9.3l-.7-3a8.7 8.7 0 0 1-2-1.2l-2.9.9L1 16.7l2.2-2.1v-2.4L1 10.1l2.7-4.8 2.9.9a8.7 8.7 0 0 1 2-1.2l.7-3Zm2.7 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"/></svg>',
  web: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.5C3 4.1 4.1 3 5.5 3h13C19.9 3 21 4.1 21 5.5v13c0 1.4-1.1 2.5-2.5 2.5h-13C4.1 21 3 19.9 3 18.5v-13Zm2.2 3.3h13.6V5.5H5.5c-.2 0-.3.1-.3.3v3Zm0 2.2v7.5c0 .2.1.3.3.3h13c.2 0 .3-.1.3-.3V11H5.2Z"/></svg>',
  personal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.2 10.7 20C5.8 15.6 2.5 12.6 2.5 8.9A5.1 5.1 0 0 1 7.7 3.8c1.7 0 3.3.8 4.3 2 1-1.2 2.6-2 4.3-2a5.1 5.1 0 0 1 5.2 5.1c0 3.7-3.3 6.7-8.2 11.1L12 21.2Z"/></svg>',
  default: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 6.5v11L12 22l8-4.5v-11L12 2Zm0 2.8 5.4 3L12 10.9 6.6 7.8 12 4.8Zm-5.8 5.1 4.7 2.7v6.1l-4.7-2.6V9.9Zm6.9 8.8v-6.1l4.7-2.7v6.2l-4.7 2.6Z"/></svg>',
};

document.addEventListener("DOMContentLoaded", init);

function init() {
  syncThemeButton();
  bindEvents();
  loadProjects().then(setProjects).catch(showLoadError);
}

function bindEvents() {
  els.themeToggle.addEventListener("click", toggleTheme);

  els.exploreButton.addEventListener("click", () => {
    document.getElementById("projects").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  els.search.addEventListener("input", (event) => {
    state.query = event.target.value.trim().toLowerCase();
    renderProjects();
  });

  els.filters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (!button) return;

    state.activeCategory = button.dataset.category;
    updateFilterButtons();
    renderProjects();
  });
}

async function loadProjects() {
  try {
    const response = await fetch("projects.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error("Unable to load projects.json");
    }
    return response.json();
  } catch (error) {
    return readProjectsFromFrame();
  }
}

function readProjectsFromFrame() {
  return new Promise((resolve, reject) => {
    const read = () => {
      try {
        const text = els.dataFrame.contentDocument?.body?.textContent?.trim();
        if (!text) {
          reject(new Error("projects.json is empty or unavailable"));
          return;
        }
        resolve(JSON.parse(text));
      } catch (error) {
        reject(error);
      }
    };

    if (els.dataFrame.contentDocument?.readyState === "complete") {
      read();
      return;
    }

    els.dataFrame.addEventListener("load", read, { once: true });
    els.dataFrame.addEventListener("error", () => reject(new Error("Unable to load projects.json")), { once: true });
  });
}

function setProjects(projects) {
  state.projects = Array.isArray(projects) ? projects : [];

  els.projectCount.textContent = state.projects.length.toString();
  els.categoryCount.textContent = new Set(state.projects.map((project) => project.category)).size.toString();

  renderProjects();
}

function renderProjects() {
  const filteredProjects = state.projects.filter(matchesFilters);

  els.grid.replaceChildren(...filteredProjects.map(createProjectCard));
  els.emptyState.hidden = filteredProjects.length > 0;
  els.resultSummary.textContent = getResultSummary(filteredProjects.length);
}

function matchesFilters(project) {
  const categoryMatch = state.activeCategory === "All" || project.category === state.activeCategory;
  const searchable = [
    project.name,
    project.description,
    project.category,
    ...(project.technologies || []),
  ]
    .join(" ")
    .toLowerCase();

  return categoryMatch && searchable.includes(state.query);
}

function createProjectCard(project, index) {
  const card = document.createElement("article");
  card.className = "project-card";
  card.style.animationDelay = `${Math.min(index * 45, 240)}ms`;

  const tags = (project.technologies || [])
    .map((tag) => `<li>${escapeHtml(tag)}</li>`)
    .join("");

  card.innerHTML = `
    <div class="project-card-header">
      <span class="project-card-icon">${getProjectIcon(project.icon)}</span>
      <span class="project-category">${escapeHtml(project.category)}</span>
    </div>
    <h3>${escapeHtml(project.name)}</h3>
    <p>${escapeHtml(project.description)}</p>
    <ul class="tag-list" aria-label="${escapeHtml(project.name)} technologies">${tags}</ul>
    <div class="project-actions">
      ${createProjectLink(project.liveUrl, "Live Demo", true)}
      ${createProjectLink(project.githubUrl, "GitHub", false)}
    </div>
  `;

  return card;
}

function createProjectLink(url, label, isPrimary) {
  const icon =
    label === "GitHub"
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .9a11.1 11.1 0 0 0-3.5 21.6c.6.1.8-.2.8-.6v-2.1c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.2-1.7-1.2-1.7-1-.7.1-.7.1-.7 1.1.1 1.7 1.2 1.7 1.2 1 .1.8 1.9 2.8 1.4.1-.7.4-1.2.7-1.5-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.2-.1-.3-.5-1.6.1-3.2 0 0 1-.3 3.3 1.2a11.4 11.4 0 0 1 6 0C17.9 4.7 19 5 19 5c.6 1.6.2 2.9.1 3.2.8.9 1.2 1.9 1.2 3.2 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.2c0 .4.2.7.8.6A11.1 11.1 0 0 0 12 .9Z"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';

  if (!url) {
    return `<span class="project-link ${label === "GitHub" ? "github" : ""} is-disabled" aria-disabled="true" title="${label} link not added yet">${icon}${label}</span>`;
  }

  return `
    <a class="project-link ${isPrimary ? "primary" : ""} ${label === "GitHub" ? "github" : ""}" href="${escapeAttribute(url)}" target="_blank" rel="noopener noreferrer">
      ${icon}
      ${label}
    </a>
  `;
}

function getProjectIcon(iconName) {
  return icons[iconName] || icons.default;
}

function getResultSummary(count) {
  const noun = count === 1 ? "project" : "projects";
  if (state.activeCategory === "All" && !state.query) {
    return `${count} ${noun}`;
  }
  return `Showing ${count} ${noun}`;
}

function updateFilterButtons() {
  els.filters.querySelectorAll("[data-category]").forEach((button) => {
    const isActive = button.dataset.category === state.activeCategory;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function toggleTheme() {
  const nextTheme = els.html.dataset.theme === "dark" ? "light" : "dark";
  els.html.dataset.theme = nextTheme;
  try {
    localStorage.setItem("theme", nextTheme);
  } catch (error) {
    // Browsers can block localStorage on local files; the toggle should still work for the session.
  }
  syncThemeButton();
}

function syncThemeButton() {
  const isDark = els.html.dataset.theme === "dark";
  els.themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
  document.querySelector('meta[name="theme-color"]').setAttribute("content", isDark ? "#090909" : "#ffffff");
}

function showLoadError() {
  els.resultSummary.textContent = "Projects unavailable";
  els.emptyState.hidden = false;
  els.emptyState.textContent = "Could not load projects.json.";
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttribute(value = "") {
  return escapeHtml(value).replaceAll("`", "&#096;");
}

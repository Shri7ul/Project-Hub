"use strict";

const categoryOrder = [
  "AI & Machine Learning",
  "AI Agents & Automation",
  "Web Applications",
  "Computer Vision",
  "Developer Tools",
  "IoT",
  "Creative Experiments",
];

const state = {
  projects: [],
  activeCategory: "All",
  query: "",
};

const actionFields = [
  ["github", "GitHub"],
  ["live", "Live Demo"],
  ["video", "Demo Video"],
  ["documentation", "Docs"],
  ["pypi", "PyPI"],
  ["linkedin", "LinkedIn"],
  ["paper", "Paper"],
  ["drive", "Drive Demo"],
];

const els = {
  html: document.documentElement,
  themeToggle: document.getElementById("themeToggle"),
  projectCount: document.getElementById("projectCount"),
  categoryCount: document.getElementById("categoryCount"),
  totalCount: document.getElementById("totalCount"),
  featuredCount: document.getElementById("featuredCount"),
  resultSummary: document.getElementById("resultSummary"),
  search: document.getElementById("projectSearch"),
  filters: document.getElementById("categoryFilters"),
  featuredGrid: document.getElementById("featuredProjects"),
  groups: document.getElementById("projectGroups"),
  emptyState: document.getElementById("emptyState"),
  dataFrame: document.getElementById("projectDataFrame"),
};

document.addEventListener("DOMContentLoaded", init);

function init() {
  syncThemeButton();
  bindEvents();
  loadProjects().then(setProjects).catch(showLoadError);
}

function bindEvents() {
  els.themeToggle.addEventListener("click", toggleTheme);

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

  const categories = getCategories();
  const featuredProjects = state.projects.filter((project) => project.featured);

  els.projectCount.textContent = `${state.projects.length}+`;
  els.categoryCount.textContent = categories.length.toString();
  els.totalCount.textContent = state.projects.length.toString();
  els.featuredCount.textContent = featuredProjects.length.toString();

  renderFilters(categories);
  renderProjects();
}

function getCategories() {
  const categories = new Set(state.projects.map((project) => project.category).filter(Boolean));
  return categoryOrder.filter((category) => categories.has(category));
}

function renderFilters(categories) {
  const buttons = ["All", ...categories].map((category) => {
    const button = document.createElement("button");
    const isActive = category === state.activeCategory;

    button.className = `filter-button${isActive ? " is-active" : ""}`;
    button.type = "button";
    button.dataset.category = category;
    button.setAttribute("aria-pressed", String(isActive));
    button.textContent = category;

    return button;
  });

  els.filters.replaceChildren(...buttons);
}

function renderProjects() {
  const filteredProjects = state.projects.filter(matchesFilters);
  const featuredProjects = filteredProjects.filter((project) => project.featured);
  const moreProjects = filteredProjects.filter((project) => !project.featured);

  els.featuredGrid.replaceChildren(...featuredProjects.map((project) => createProjectCard(project, true)));
  renderGroups(moreProjects);

  const hasResults = filteredProjects.length > 0;
  els.emptyState.hidden = hasResults;
  els.resultSummary.textContent = getResultSummary(filteredProjects.length);
}

function renderGroups(projects) {
  const groups = categoryOrder
    .map((category) => ({
      category,
      projects: projects.filter((project) => project.category === category),
    }))
    .filter((group) => group.projects.length > 0);

  const groupNodes = groups.map((group) => {
    const section = document.createElement("section");
    section.className = "project-group";
    section.setAttribute("aria-label", group.category);

    const header = document.createElement("div");
    header.className = "group-heading";

    const title = document.createElement("h3");
    title.textContent = group.category;

    const count = document.createElement("p");
    count.textContent = `${group.projects.length} ${group.projects.length === 1 ? "system" : "systems"}`;

    const grid = document.createElement("div");
    grid.className = "compact-grid";
    grid.append(...group.projects.map((project) => createProjectCard(project, false)));

    header.append(title, count);
    section.append(header, grid);
    return section;
  });

  els.groups.replaceChildren(...groupNodes);
}

function matchesFilters(project) {
  const categoryMatch = state.activeCategory === "All" || project.category === state.activeCategory;
  const searchable = [
    project.title,
    project.category,
    project.status,
    project.description,
    ...(project.technologies || []),
  ]
    .join(" ")
    .toLowerCase();

  return categoryMatch && searchable.includes(state.query);
}

function createProjectCard(project, isFeatured) {
  const card = document.createElement("article");
  card.className = `project-card${isFeatured ? " is-featured" : ""}`;

  const body = document.createElement("div");
  body.className = "project-body";

  const meta = document.createElement("div");
  meta.className = "project-meta";
  meta.append(createPill(project.category));

  const title = document.createElement("h3");
  title.textContent = project.title || "Untitled System";

  const description = document.createElement("p");
  description.className = "project-value";
  description.textContent = project.description || "";

  const tags = document.createElement("ul");
  tags.className = "tag-list";
  tags.setAttribute("aria-label", `${project.title || "System"} core technologies`);
  (project.technologies || []).slice(0, 5).forEach((tag) => {
    const item = document.createElement("li");
    item.textContent = tag;
    tags.append(item);
  });

  const actions = createProjectActions(project);

  body.append(meta, title, description, tags);
  if (actions.childElementCount > 0) {
    body.append(actions);
  }

  if (isFeatured) {
    card.append(createProjectVisual(project), body);
  } else {
    card.append(body);
  }

  return card;
}

function createProjectVisual(project) {
  const wrapper = project.live ? document.createElement("a") : document.createElement("div");
  wrapper.className = "project-visual";

  if (project.live) {
    wrapper.href = project.live;
    wrapper.target = "_blank";
    wrapper.rel = "noopener noreferrer";
    wrapper.setAttribute("aria-label", `Open ${project.title}`);
  }

  if (project.screenshot) {
    const image = document.createElement("img");
    image.src = project.screenshot;
    image.alt = project.screenshotAlt || `${project.title} screenshot`;
    image.width = 1440;
    image.height = 900;
    image.loading = "lazy";
    image.decoding = "async";
    wrapper.append(image);
    return wrapper;
  }

  const preview = document.createElement("div");
  preview.className = "system-preview";
  preview.setAttribute("aria-hidden", "true");

  const label = document.createElement("span");
  label.textContent = project.visual || project.title || "AI system";

  const rails = document.createElement("div");
  rails.className = "preview-rails";
  rails.append(document.createElement("i"), document.createElement("i"), document.createElement("i"));

  preview.append(label, rails);
  wrapper.append(preview);
  return wrapper;
}

function createPill(label) {
  const pill = document.createElement("span");
  pill.className = "status-pill";
  pill.textContent = label;
  return pill;
}

function createProjectActions(project) {
  const actions = document.createElement("div");
  actions.className = "project-actions";

  actionFields.forEach(([field, label]) => {
    const url = project[field];
    if (!url) return;
    actions.append(createProjectLink(url, label));
  });

  return actions;
}

function createProjectLink(url, label) {
  const link = document.createElement("a");
  link.className = "project-link";
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = label;
  return link;
}

function getResultSummary(count) {
  const noun = count === 1 ? "system" : "systems";
  if (state.activeCategory === "All" && !state.query) {
    return `${count} ${noun} indexed`;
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
  document.querySelector('meta[name="theme-color"]').setAttribute("content", isDark ? "#000000" : "#ffffff");
}

function showLoadError() {
  els.resultSummary.textContent = "Systems unavailable";
  els.emptyState.hidden = false;
  els.emptyState.textContent = "Could not load projects.json.";
}

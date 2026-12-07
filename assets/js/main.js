document.addEventListener("DOMContentLoaded", () => {
  // Mobile navigation toggle
  const navToggle = document.querySelector(".nav-toggle");
  const navLinks = document.querySelector(".nav-links");
  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  // Event delegation for BibTeX toggle & copy buttons (supports dynamically synced papers)
  document.addEventListener("click", async (e) => {
    const toggleBtn = e.target.closest("[data-bibtex-toggle]");
    if (toggleBtn) {
      const targetId = toggleBtn.getAttribute("data-bibtex-toggle");
      const box = document.getElementById(targetId);
      if (box) {
        box.classList.toggle("open");
      }
      return;
    }

    const copyBtn = e.target.closest("[data-copy-target]");
    if (copyBtn) {
      const targetId = copyBtn.getAttribute("data-copy-target");
      const box = document.getElementById(targetId);
      if (!box) return;
      try {
        await navigator.clipboard.writeText(box.textContent.trim());
        const original = copyBtn.textContent;
        copyBtn.textContent = "Copied BibTeX!";
        setTimeout(() => {
          copyBtn.textContent = original;
        }, 1800);
      } catch (err) {
        console.error("Clipboard copy failed", err);
      }
    }
  });

  // Category filtering (Skills & MOOCs pages)
  const filterButtons = document.querySelectorAll("[data-filter]");
  const filterItems = document.querySelectorAll("[data-category]");
  const searchInput = document.getElementById("page-search");

  let activeCategory = "all";
  let searchQuery = "";

  function applyFilters() {
    filterItems.forEach((item) => {
      const cats = (item.getAttribute("data-category") || "").split(" ");
      const text = item.textContent.toLowerCase();
      const matchesCat = activeCategory === "all" || cats.includes(activeCategory);
      const matchesSearch = !searchQuery || text.includes(searchQuery);
      item.style.display = matchesCat && matchesSearch ? "" : "none";
    });
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeCategory = btn.getAttribute("data-filter") || "all";
      applyFilters();
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      searchQuery = (e.target.value || "").trim().toLowerCase();
      applyFilters();
    });
  }
});

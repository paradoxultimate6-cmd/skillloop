/* SkillLoop client-side UI enhancements: mobile nav, flash alerts, delete modal, loading buttons. */

document.addEventListener("DOMContentLoaded", () => {
  // 1. Mobile Navigation Drawer Toggle
  const menuBtn = document.querySelector("[data-mobile-toggle]");
  const drawer = document.querySelector("[data-mobile-drawer]");
  if (menuBtn && drawer) {
    menuBtn.addEventListener("click", () => {
      const isOpen = drawer.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", String(isOpen));
    });
  }

  // 2. Dismissible Flash Messages
  document.querySelectorAll("[data-dismiss-flash]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const alertEl = btn.closest(".flash-alert");
      if (alertEl) {
        alertEl.remove();
      }
    });
  });

  // 3. Delete Account Confirmation Modal (replaces browser confirm/alert)
  const openDeleteBtn = document.querySelector("[data-open-delete-modal]");
  const deleteModal = document.querySelector("[data-delete-modal]");
  const closeDeleteBtns = document.querySelectorAll("[data-close-delete-modal]");

  if (openDeleteBtn && deleteModal) {
    openDeleteBtn.addEventListener("click", () => {
      deleteModal.classList.add("is-open");
    });

    closeDeleteBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        deleteModal.classList.remove("is-open");
      });
    });

    deleteModal.addEventListener("click", (event) => {
      if (event.target === deleteModal) {
        deleteModal.classList.remove("is-open");
      }
    });
  }

  // 4. Subtle Loading State on Form Submission
  document.querySelectorAll("form[data-loading-form]").forEach((form) => {
    form.addEventListener("submit", () => {
      const submitBtn = form.querySelector('button[type="submit"], input[type="submit"]');
      if (submitBtn) {
        submitBtn.classList.add("is-loading");
      }
    });
  });
});

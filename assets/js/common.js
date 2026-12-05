// common.js - version avec menu hamburger + vignettes
console.log('common.js loaded');

(function () {
  "use strict";

  const NAV = [
    { href: "index.html", label: "Tableau de bord", icon: "📊" },
    { href: "categories.html", label: "Catégories", icon: "👥" },
    { href: "matchs.html", label: "Matchs", icon: "⚽" },
    { href: "presences.html", label: "Présences", icon: "✅" },
    { href: "documents.html", label: "Documents", icon: "📄" },
    { href: "terrains.html", label: "Terrains", icon: "🏕" },
    { href: "convocations.html", label: "Convocations", icon: "📬" },
    { href: "blessures.html", label: "Blessures", icon: "🩹" },
    { href: "contacts.html", label: "Contacts", icon: "📞" },
    { href: "export.html", label: "Export", icon: "📤" },
    { href: "statistiques.html", label: "Statistiques", icon: "📈" },
    { href: "journal.html", label: "Journal", icon: "📓" },
    { href: "parametres.html", label: "Paramètres", icon: "⚙️" },
    { href: "mon-compte.html", label: "Mon compte", icon: "👤" }
  ];

  function buildShell() {
    if (document.querySelector("header")) return;

    const fallback = document.getElementById("fm-boot-fallback");
    if (fallback) fallback.remove();

    const shell = `
      <header><div class="logo">MIMOUNI Soccer Stats</div></header>
      <button class="floating-burger" id="burger" aria-label="Menu"><span class="burger-mark"><i></i><i></i><i></i></span></button>
      <div id="overlay"></div>
      <nav id="menu">
        <div class="nav-header">
          <div class="nav-brand">
            <img src="assets/images/favicon.svg" alt="">
            <div><strong>MIMOUNI Soccer Stats</strong><small>Menu</small></div>
          </div>
        </div>
        <div class="nav-grid">
          ${NAV.map(item => `
            <a class="nav-card" href="${item.href}">
              <span class="nav-card-icon">${item.icon}</span>
              <span>${item.label}</span>
              <b>›</b>
            </a>
          `).join("")}
        </div>
      </nav>
    `;
    document.body.insertAdjacentHTML("afterbegin", shell);

    const burger = document.getElementById("burger");
    const menu = document.getElementById("menu");
    const overlay = document.getElementById("overlay");
    if (burger && menu && overlay) {
      const toggle = () => {
        menu.classList.toggle("open");
        overlay.classList.toggle("open");
      };
      burger.addEventListener("click", toggle);
      overlay.addEventListener("click", toggle);
    }

    if (!document.getElementById("main")) {
      document.body.insertAdjacentHTML("beforeend", `<main id="main"><h1>Tableau de bord</h1><p>Application prête.</p></main>`);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildShell);
  } else {
    buildShell();
  }
})();

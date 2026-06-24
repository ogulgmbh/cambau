(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const escapeHTML = (value) => String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

  const setupMenu = () => {
    const toggle = $(".menu-toggle");
    const navPanel = $(".nav-panel");
    const backdrop = $("[data-menu-close]");
    if (!toggle || !navPanel) return;

    const setMenu = (open) => {
      document.body.classList.toggle("menu-open", open);
      document.documentElement.classList.toggle("menu-open", open);
      navPanel.classList.toggle("is-open", open);
      toggle.classList.toggle("is-active", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Menü schließen" : "Menü öffnen");
      if (backdrop) backdrop.hidden = !open;
    };

    const toggleMenu = (event) => {
      event.preventDefault();
      setMenu(!document.body.classList.contains("menu-open"));
    };

    let lastMenuToggle = 0;
    const guardedToggle = (event) => {
      const now = Date.now();
      if (now - lastMenuToggle < 180) {
        event.preventDefault();
        return;
      }
      lastMenuToggle = now;
      toggleMenu(event);
    };

    toggle.addEventListener("pointerup", guardedToggle);
    toggle.addEventListener("click", guardedToggle);

    toggle.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") toggleMenu(event);
    });

    backdrop?.addEventListener("click", () => setMenu(false));

    navPanel.addEventListener("click", (event) => {
      const link = event.target.closest("a");
      if (!link) return;
      const dropdownItem = link.closest(".has-dropdown");
      if (dropdownItem && link.classList.contains("nav-link") && window.innerWidth <= 1100) {
        event.preventDefault();
        dropdownItem.classList.toggle("is-expanded");
        return;
      }
      setMenu(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setMenu(false);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 1100) setMenu(false);
    });
  };

  const setupContactForms = () => {
    $$(".contact-form").forEach((form) => {
      if (form.matches("[data-reference-request-form], [data-reference-admin-form]")) return;
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const data = new FormData(form);
        const body = [
          `Name: ${data.get("name") || ""}`,
          `Kontakt: ${data.get("kontakt") || ""}`,
          `Leistungsbereich: ${data.get("leistung") || ""}`,
          "",
          data.get("nachricht") || "",
        ].join("\n");
        const subject = encodeURIComponent("Anfrage über die CAMBAU Webseite");
        window.location.href = `mailto:info@cambau.de?subject=${subject}&body=${encodeURIComponent(body)}`;
      });
    });
  };

  const downloadTextFile = (filename, text) => {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const referenceTextFromData = (data) => [
    "CAMBAU Referenz",
    "===============",
    `Titel: ${data.get("titel") || data.get("leistung") || "-"}`,
    `Kategorie / Leistung: ${data.get("kategorie") || data.get("leistung") || "-"}`,
    `Ort: ${data.get("ort") || "-"}`,
    `Bewertung: ${data.get("bewertung") || "★★★★★"}`,
    `Bild: ${data.get("bild") || "-"}`,
    `Name: ${data.get("name") || "-"}`,
    `Kontakt: ${data.get("kontakt") || "-"}`,
    "",
    "Text:",
    data.get("text") || "-",
    "",
    "Status: wartet auf Admin-Freigabe / manuelle Veröffentlichung",
    `Erstellt am: ${new Date().toLocaleString("de-DE")}`,
  ].join("\n");

  const setupReferenceModeration = () => {
    const requestForm = $("[data-reference-request-form]");
    const adminForm = $("[data-reference-admin-form]");
    const previewButton = $("[data-reference-preview-button]");
    const preview = $("[data-reference-preview]");

    requestForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(requestForm);
      const subject = encodeURIComponent("CAMBAU Referenz zur Freigabe");
      const body = encodeURIComponent(referenceTextFromData(data));
      window.location.href = `mailto:info@cambau.de?subject=${subject}&body=${body}`;
    });

    const updatePreview = () => {
      if (!adminForm || !preview) return;
      const data = new FormData(adminForm);
      const title = data.get("titel") || "Referenztitel";
      const text = data.get("text") || "Nach dem Ausfüllen erscheint hier eine Vorschau für den freigegebenen Eintrag.";
      const rating = data.get("bewertung") || "★★★★★";
      preview.querySelector(".stars").textContent = rating;
      preview.querySelector("h3").textContent = title;
      preview.querySelector("p").textContent = text;
    };

    previewButton?.addEventListener("click", updatePreview);

    adminForm?.addEventListener("input", updatePreview);
    adminForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      updatePreview();
      const data = new FormData(adminForm);
      const text = [
        referenceTextFromData(data).replace("Status: wartet auf Admin-Freigabe / manuelle Veröffentlichung", "Status: vom Admin freigegeben"),
        "",
        "HTML-Vorschlag:",
        `<article class="reference-card"><div class="stars">${escapeHTML(data.get("bewertung") || "★★★★★")}</div><h3>${escapeHTML(data.get("titel") || "Referenz")}</h3><p>${escapeHTML(data.get("text") || "")}</p><span class="status-pill">Freigegeben</span></article>`,
      ].join("\n");
      const date = new Date().toISOString().slice(0, 10);
      downloadTextFile(`cambau-referenz-freigabe-${date}.txt`, text);
    });
  };

  const clampProgress = (value) => Math.max(0, Math.min(100, Number(value) || 0));

  const imagePath = (filename) => {
    const clean = String(filename || "").trim().replace(/^assets\/images\//, "");
    if (!/^[a-z0-9äöüÄÖÜß._/-]+$/i.test(clean)) return "";
    return `assets/images/${clean}`;
  };

  const documentPath = (filename) => {
    const clean = String(filename || "").trim().replace(/^assets\/docs\//, "");
    if (!/^[a-z0-9äöüÄÖÜß._/-]+$/i.test(clean)) return "";
    return `assets/docs/${clean}`;
  };

  const projectFromAdminForm = (form) => {
    const data = new FormData(form);
    const images = String(data.get("images") || "")
      .split(/\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);
    const documents = String(data.get("documents") || "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [file, type, title, note] = line.split("|").map((part) => String(part || "").trim());
        return {
          title: title || file || "Dokument",
          type: type || "Dokument",
          date: new Date().toISOString().slice(0, 10),
          file,
          note: note || "Dokument wurde von CAMBAU für den Kundenzugang bereitgestellt.",
        };
      });

    return {
      code: String(data.get("code") || "").trim(),
      pin: String(data.get("pin") || "").trim(),
      title: String(data.get("title") || "CAMBAU Projekt").trim(),
      customer: String(data.get("customer") || "").trim(),
      address: String(data.get("address") || "").trim(),
      progress: clampProgress(data.get("progress")),
      status: String(data.get("status") || "Projekt in Bearbeitung").trim(),
      summary: "Projektfortschritt, Bilder und Beschreibungen wurden von CAMBAU für den Kundenzugang vorbereitet.",
      updates: [
        {
          date: new Date().toISOString().slice(0, 10),
          title: String(data.get("updateTitle") || "Baustellen-Update").trim(),
          text: String(data.get("updateText") || "Aktueller Fortschritt wurde dokumentiert.").trim(),
          images,
        },
      ],
      documents,
    };
  };

  const renderProject = (project, root) => {
    if (!project || !root) return;
    const progress = clampProgress(project.progress);
    root.querySelector("[data-project-title]")?.replaceChildren(document.createTextNode(project.title || "CAMBAU Projekt"));

    const meta = [project.customer, project.address].filter(Boolean).join(" · ");
    const metaTarget = root.querySelector("[data-project-meta]");
    if (metaTarget) metaTarget.textContent = meta || "Projektübersicht";

    const statusTarget = root.querySelector("[data-project-status]");
    if (statusTarget) statusTarget.textContent = project.status || "Kundenzugang aktiv";

    const label = root.querySelector("[data-project-progress-label]");
    if (label) label.textContent = `${progress}%`;

    const bar = root.querySelector("[data-project-progress-bar]");
    if (bar) bar.style.width = `${progress}%`;

    const summary = root.querySelector("[data-project-summary]");
    if (summary) summary.textContent = project.summary || project.status || "Projektfortschritt wurde von CAMBAU vorbereitet.";

    const updatesTarget = root.querySelector("[data-project-updates]") || root.querySelector(".project-updates");
    if (updatesTarget) {
      updatesTarget.innerHTML = "";

      (project.updates || []).forEach((update) => {
        const article = document.createElement("article");
        article.className = "project-update";

        const safeImages = (update.images || []).map(imagePath).filter(Boolean);
        const imagesHTML = safeImages.length
          ? `<div class="project-images">${safeImages.map((src) => `<img src="${escapeHTML(src)}" alt="${escapeHTML(update.title || "Projektbild")}">`).join("")}</div>`
          : "";

        article.innerHTML = [
          `<time>${escapeHTML(update.date || "")}</time>`,
          `<h3>${escapeHTML(update.title || "Baustellen-Update")}</h3>`,
          `<p>${escapeHTML(update.text || "")}</p>`,
          imagesHTML,
        ].join("");
        updatesTarget.appendChild(article);
      });
    }

    const documentsTarget = root.querySelector("[data-project-documents]");
    if (documentsTarget) {
      documentsTarget.innerHTML = "";
      const documents = project.documents || [];
      if (!documents.length) {
        documentsTarget.innerHTML = "<p>Für dieses Projekt sind noch keine Rechnungen oder Dokumente hinterlegt.</p>";
      }
      documents.forEach((documentItem) => {
        const href = documentPath(documentItem.file);
        const card = document.createElement("article");
        card.className = "document-card";
        card.innerHTML = `
          <div>
            <h4>${escapeHTML(documentItem.title || "Dokument")}</h4>
            <p>${escapeHTML(documentItem.type || "Dokument")} · ${escapeHTML(documentItem.date || "")}</p>
            <p>${escapeHTML(documentItem.note || "")}</p>
          </div>
          ${href ? `<a class="button button--dark" href="${escapeHTML(href)}" download>Öffnen</a>` : "<span class=\"status-pill\">Fehlt</span>"}
        `;
        documentsTarget.appendChild(card);
      });
    }
  };

  const setupProjectPortal = () => {
    const loginForm = $("[data-project-login-form]");
    const dashboard = $("[data-project-dashboard]");
    const empty = $("[data-project-empty]");
    const adminForm = $("[data-project-admin-form]");
    const generateButton = $("[data-project-generate-login]");
    const previewButton = $("[data-project-preview-button]");
    const adminPreview = $("[data-project-admin-preview]");
    let activeProject = null;

    const getProjects = () => Array.isArray(window.CAMBAU_PROJECTS) ? window.CAMBAU_PROJECTS : [];

    loginForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = new FormData(loginForm);
      const code = String(data.get("code") || "").trim().toUpperCase();
      const pin = String(data.get("pin") || "").trim();
      const project = getProjects().find((item) => String(item.code || "").toUpperCase() === code && String(item.pin || "") === pin);

      if (!project) {
        loginForm.setAttribute("data-error", "true");
        alert("Projekt-Code oder PIN wurde nicht gefunden.");
        return;
      }

      loginForm.removeAttribute("data-error");
      if (empty) empty.hidden = true;
      if (dashboard) {
        dashboard.hidden = false;
        activeProject = project;
        renderProject(project, dashboard);
        dashboard.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });

    $("[data-project-message-form]")?.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!activeProject) return;
      const data = new FormData(event.currentTarget);
      const message = String(data.get("message") || "").trim();
      if (!message) return;
      const body = [
        "Kundenportal Nachricht",
        "=====================",
        `Projekt: ${activeProject.title || "-"}`,
        `Projekt-Code: ${activeProject.code || "-"}`,
        `Kunde: ${activeProject.customer || "-"}`,
        "",
        "Nachricht:",
        message,
      ].join("\n");
      window.location.href = `mailto:info@cambau.de?subject=${encodeURIComponent("Nachricht aus dem CAMBAU Kundenportal")}&body=${encodeURIComponent(body)}`;
    });

    const updateAdminPreview = () => {
      if (!adminForm || !adminPreview) return;
      const project = projectFromAdminForm(adminForm);
      adminPreview.innerHTML = `
        <div class="portal-dashboard__head">
          <div>
            <span class="eyebrow">Projektstatus</span>
            <h2 data-project-title></h2>
            <p data-project-meta></p>
          </div>
          <span class="status-pill" data-project-status></span>
        </div>
        <div class="progress-wrap">
          <div class="progress-wrap__meta"><span>Fortschritt</span><strong data-project-progress-label></strong></div>
          <div class="progress-bar"><span data-project-progress-bar></span></div>
        </div>
        <div class="project-summary" data-project-summary></div>
        <div class="project-updates" data-project-updates></div>
      `;
      renderProject(project, adminPreview);
    };

    generateButton?.addEventListener("click", () => {
      if (!adminForm) return;
      const suffix = Math.random().toString(36).slice(2, 7).toUpperCase();
      const pin = String(Math.floor(1000 + Math.random() * 9000));
      adminForm.elements.code.value = `CAMBAU-${suffix}`;
      adminForm.elements.pin.value = pin;
      updateAdminPreview();
    });

    previewButton?.addEventListener("click", updateAdminPreview);
    adminForm?.addEventListener("input", updateAdminPreview);
    adminForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const project = projectFromAdminForm(adminForm);
      if (!project.code || !project.pin) {
        alert("Bitte zuerst Projekt-Code und PIN eintragen oder generieren.");
        return;
      }
      const nextProjects = getProjects().filter((item) => String(item.code || "").toUpperCase() !== project.code.toUpperCase());
      nextProjects.push(project);
      const data = `window.CAMBAU_PROJECTS = ${JSON.stringify(nextProjects, null, 2)};\n`;
      downloadTextFile("project-data.js", data);
    });
  };

  const setupReveal = () => {
    const items = $$(".section, .hero__quicklinks, .service-card, .process-card, .gallery-grid figure, .service-detail, .faq-item");
    if (!items.length || !("IntersectionObserver" in window)) {
      items.forEach((element) => element.classList.add("is-visible"));
      return;
    }

    document.documentElement.classList.add("reveal-ready");
    items.forEach((element, index) => {
      element.classList.add("reveal");
      if (index % 3 === 1) element.classList.add("reveal-delay-1");
      if (index % 3 === 2) element.classList.add("reveal-delay-2");
    });

    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.14 });

    items.forEach((element) => revealObserver.observe(element));
  };

  const setupCarousels = () => {
    const tracks = $$(".gallery-grid, .mini-gallery");

    tracks.forEach((track) => {
      if (track.dataset.carouselReady === "true") return;
      const slides = Array.from(track.children).filter((child) => child.matches("figure, a, article"));
      if (slides.length < 2 || !track.parentNode) return;

      track.dataset.carouselReady = "true";
      track.classList.add("is-carousel-track");
      track.setAttribute("tabindex", "0");

      const frame = document.createElement("div");
      frame.className = track.classList.contains("mini-gallery")
        ? "media-carousel media-carousel--mini"
        : "media-carousel media-carousel--gallery";
      track.parentNode.insertBefore(frame, track);
      frame.appendChild(track);

      const prev = document.createElement("button");
      prev.className = "carousel-button carousel-button--prev";
      prev.type = "button";
      prev.setAttribute("aria-label", "Vorheriges Bild");
      prev.textContent = "‹";

      const next = document.createElement("button");
      next.className = "carousel-button carousel-button--next";
      next.type = "button";
      next.setAttribute("aria-label", "Nächstes Bild");
      next.textContent = "›";

      const dots = document.createElement("div");
      dots.className = "carousel-dots";
      dots.setAttribute("aria-label", "Bildauswahl");

      const dotButtons = slides.map((_, index) => {
        const dot = document.createElement("button");
        dot.className = "carousel-dot";
        dot.type = "button";
        dot.setAttribute("aria-label", `Bild ${index + 1} anzeigen`);
        dot.addEventListener("click", () => {
          track.scrollTo({ left: slides[index].offsetLeft - track.offsetLeft, behavior: "smooth" });
        });
        dots.appendChild(dot);
        return dot;
      });

      const currentIndex = () => {
        const left = track.scrollLeft + track.clientWidth / 2;
        let index = 0;
        let distance = Infinity;
        slides.forEach((slide, slideIndex) => {
          const center = slide.offsetLeft + slide.clientWidth / 2;
          const diff = Math.abs(center - left);
          if (diff < distance) {
            distance = diff;
            index = slideIndex;
          }
        });
        return index;
      };

      const updateDots = () => {
        const active = currentIndex();
        dotButtons.forEach((dot, index) => dot.classList.toggle("is-active", index === active));
      };

      const scrollBySlide = (direction) => {
        const active = currentIndex();
        const target = Math.max(0, Math.min(slides.length - 1, active + direction));
        track.scrollTo({ left: slides[target].offsetLeft - track.offsetLeft, behavior: "smooth" });
      };

      let ticking = false;
      track.addEventListener("scroll", () => {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(() => {
          updateDots();
          ticking = false;
        });
      }, { passive: true });

      prev.addEventListener("click", () => scrollBySlide(-1));
      next.addEventListener("click", () => scrollBySlide(1));
      window.addEventListener("resize", updateDots);

      frame.append(prev, next, dots);
      updateDots();
    });
  };

  const setupAssistant = () => {
    const panel = $("[data-assistant-panel]");
    const openButton = $("[data-assistant-open]");
    const closeButton = $("[data-assistant-close]");
    const form = $("[data-assistant-form]");
    const mailButton = $("[data-assistant-mail]");
    const messages = $("[data-assistant-messages]");
    const chat = $("[data-assistant-chat]");
    const memoryKey = "cambau-assistant-memory";

    if (!panel) return;

    const readMemory = () => {
      try {
        return JSON.parse(localStorage.getItem(memoryKey)) || {};
      } catch {
        return {};
      }
    };

    let memory = readMemory();

    const saveMemory = () => {
      try {
        localStorage.setItem(memoryKey, JSON.stringify(memory));
      } catch {
        /* local storage can be unavailable in private mode */
      }
    };

    const appendBubble = (type, message, trusted = false) => {
      if (!messages) return;
      const bubble = document.createElement("p");
      bubble.className = `assistant-bubble assistant-bubble--${type}`;
      bubble.innerHTML = trusted ? message : escapeHTML(message);
      messages.appendChild(bubble);
      messages.scrollTop = messages.scrollHeight;
    };

    const syncFromForm = () => {
      if (!form) return;
      const data = new FormData(form);
      ["leistung", "name", "kontakt", "adresse", "termin", "beschreibung"].forEach((key) => {
        const clean = String(data.get(key) || "").trim();
        if (clean) memory[key] = clean;
      });
      saveMemory();
    };

    const fillForm = () => {
      if (!form) return;
      ["leistung", "name", "kontakt", "adresse", "termin", "beschreibung"].forEach((key) => {
        const field = form.elements[key];
        if (field && memory[key] && !field.value) field.value = memory[key];
      });
    };

    const rememberFromText = (text) => {
      const lower = text.toLowerCase();
      const nameMatch = text.match(/(?:ich heiße|ich heisse|mein name ist)\s+([a-zäöüß .-]{2,60})/i);
      const emailMatch = text.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i);
      const phoneMatch = text.match(/(?:telefon|handy|mobil|nummer|rufnummer)\D*(\+?\d[\d\s/()-]{5,})/i);
      const appointmentMatch = text.match(/(?:termin|zeit|datum)\D*([a-z0-9äöüß .,:-]{4,80})/i);
      const serviceMatches = [
        { test: /(innen|außen|aussen|putz)/, value: "Innen- und Außenputz" },
        { test: /(sanierung|altbau)/, value: "Altbausanierung" },
        { test: /trockenbau/, value: "Trockenbau" },
        { test: /(farbe|farbgestaltung)/, value: "Farbgestaltung" },
        { test: /stuck/, value: "Stuckarbeiten" },
        { test: /(dämmung|daemmung|fassade)/, value: "Wärmedämmung / Fassaden" },
        { test: /(akustik|schallschutz)/, value: "Akustik und Schallschutz" },
      ];
      const service = serviceMatches.find((item) => item.test.test(lower));

      if (nameMatch) memory.name = nameMatch[1].trim();
      if (emailMatch) memory.kontakt = emailMatch[0];
      if (phoneMatch) memory.kontakt = phoneMatch[1].trim();
      if (appointmentMatch) memory.termin = appointmentMatch[1].trim();
      if (service && !memory.leistung) memory.leistung = service.value;
      if (text.length > 18) memory.beschreibung = text.trim();
      saveMemory();
    };

    const answer = (question) => {
      const text = question.trim();
      const lower = text.toLowerCase();
      rememberFromText(text);

      if (!text) return "Schreiben Sie kurz Ihre Frage oder Ihr Projekt.";

      if (/(leistung|was macht|angebot|innen|außen|aussen|putz|trockenbau|sanierung|dämmung|daemmung|fassade|stuck|akustik|schallschutz)/.test(lower)) {
        return "CAMBAU bietet Innen- und Außenputz, Altbausanierung, Trockenbau, Farbgestaltung, Stuckarbeiten, Wärmedämmung / Fassaden sowie Akustik und Schallschutz. Die Übersicht finden Sie auf der Seite <a href=\"leistungen.html\">Leistungen</a>.";
      }

      if (/(kontakt|telefon|handy|mobil|whatsapp|mail|email|e-mail|erreichbar|anrufen)/.test(lower)) {
        return "Sie erreichen CAMBAU unter <a href=\"tel:+4970414097993\">07041 / 4097993</a>, mobil/WhatsApp unter <a href=\"tel:+4917680197991\">0176 / 801 97 991</a> oder per E-Mail an <a href=\"mailto:info@cambau.de\">info@cambau.de</a>.";
      }

      if (/(termin|beratung|kostenvoranschlag|angebot|preis|kosten|ablauf|start)/.test(lower)) {
        return "Der Ablauf ist: Beratung, Kostenvoranschlag und Umsetzung. Für eine Anfrage tragen Sie unten Leistung, Name, Kontakt und Projektbeschreibung ein. Danach kann eine Anfrage-Datei erstellt werden.";
      }

      if (/(adresse|ort|wo|mühlacker|muehlacker|region|gebiet)/.test(lower)) {
        return "CAMBAU sitzt in der Ludwig-Thoma-Str. 3, 75417 Mühlacker und arbeitet in Mühlacker, im Enzkreis und nach Absprache auch in der Umgebung.";
      }

      if (/(öffnung|oeffnung|zeiten|büro|buero|wann)/.test(lower)) {
        return "Die Telefonzeiten sind Montag bis Freitag von 8.15 bis 12.15 Uhr. WhatsApp und E-Mail können Sie jederzeit senden.";
      }

      if (/(firma|wer|cambau|über euch|ueber euch|meister|fachbetrieb)/.test(lower)) {
        return "CAMBAU ist ein Stuckateur Fachbetrieb aus Mühlacker mit Leistungen rund um Putz, Sanierung, Trockenbau, Fassaden, Wärmedämmung, Farbgestaltung und Beratung.";
      }

      if (/(bild|bilder|galerie|referenz|referenzen|projekt)/.test(lower)) {
        return "Bilder finden Sie in der <a href=\"galerie.html\">Galerie</a>. Auf Handy können die Bildbereiche jetzt seitlich gewischt und mit Pfeilen bedient werden.";
      }

      if (/(anfrage|datei|formular|speichern)/.test(lower)) {
        return "Füllen Sie unten die Felder aus. Mit „Anfrage-Datei erstellen“ wird daraus eine Textdatei, die an CAMBAU gesendet werden kann.";
      }

      const greeting = memory.name ? ` ${escapeHTML(memory.name)},` : "";
      return `Danke${greeting} ich habe die Nachricht für die Anfrage vorgemerkt. Für eine schnelle Einschätzung helfen Leistung, Ort, Terminwunsch und ein paar Bilder vom Objekt.`;
    };

    const buildText = () => {
      syncFromForm();
      const data = form ? new FormData(form) : new FormData();
      return [
        "CAMBAU Anfrage",
        "==============",
        `Leistung: ${data.get("leistung") || memory.leistung || "-"}`,
        `Name: ${data.get("name") || memory.name || "-"}`,
        `Kontakt: ${data.get("kontakt") || memory.kontakt || "-"}`,
        `Ort / Objektadresse: ${data.get("adresse") || memory.adresse || "-"}`,
        `Terminwunsch: ${data.get("termin") || memory.termin || "-"}`,
        "",
        "Beschreibung:",
        data.get("beschreibung") || memory.beschreibung || "-",
        "",
        `Erstellt am: ${new Date().toLocaleString("de-DE")}`,
      ].join("\n");
    };

    const openPanel = () => {
      panel.hidden = false;
      chat?.elements.question?.focus();
    };

    fillForm();
    openButton?.addEventListener("click", openPanel);
    closeButton?.addEventListener("click", () => {
      panel.hidden = true;
    });

    chat?.addEventListener("submit", (event) => {
      event.preventDefault();
      const input = chat.elements.question;
      const question = String(input.value || "").trim();
      if (!question) return;
      appendBubble("user", question);
      appendBubble("bot", answer(question), true);
      input.value = "";
      fillForm();
    });

    form?.addEventListener("submit", (event) => {
      event.preventDefault();
      const text = buildText();
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `cambau-anfrage-${new Date().toISOString().slice(0, 10)}.txt`;
      link.click();
      URL.revokeObjectURL(link.href);
      appendBubble("bot", "<strong>Anfrage-Datei erstellt.</strong> Die Datei kann gespeichert oder an CAMBAU gesendet werden.", true);
    });

    mailButton?.addEventListener("click", () => {
      const text = buildText();
      const subject = encodeURIComponent("CAMBAU Anfrage / Terminwunsch");
      window.location.href = `mailto:info@cambau.de?subject=${subject}&body=${encodeURIComponent(text)}`;
    });
  };

  document.addEventListener("DOMContentLoaded", () => {
    setupMenu();
    setupContactForms();
    setupReferenceModeration();
    setupProjectPortal();
    setupReveal();
    setupCarousels();
    setupAssistant();
  });
})();

/* ============================================================
   APARECIDO MÍDIA — Interações do site
   Sem dependências externas. Progressivo: o conteúdo funciona
   sem JS; o JS apenas enriquece a experiência.
   ============================================================ */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Ano atual no rodapé ---------- */
  var anoEl = document.getElementById("ano");
  if (anoEl) anoEl.textContent = String(new Date().getFullYear());

  /* ---------- Header: estado ao rolar ---------- */
  var header = document.querySelector(".header");
  function onScroll() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 10);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Menu mobile ---------- */
  var navToggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("menu-principal");

  function setMenu(open) {
    if (!nav || !navToggle) return;
    nav.classList.toggle("nav--open", open);
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    navToggle.setAttribute("aria-label", open ? "Fechar menu de navegação" : "Abrir menu de navegação");
    document.body.style.overflow = open ? "hidden" : "";
  }

  if (navToggle && nav) {
    navToggle.addEventListener("click", function () {
      setMenu(!nav.classList.contains("nav--open"));
    });

    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("nav--open")) {
        setMenu(false);
        navToggle.focus();
      }
    });

    document.addEventListener("click", function (e) {
      if (
        nav.classList.contains("nav--open") &&
        !nav.contains(e.target) &&
        !navToggle.contains(e.target)
      ) {
        setMenu(false);
      }
    });
  }

  /* ---------- Revelação ao rolar ---------- */
  var revealEls = document.querySelectorAll("[data-reveal]");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var revealObs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach(function (el) { revealObs.observe(el); });
  }

  /* ---------- Link ativo na navegação ---------- */
  var sections = document.querySelectorAll("main section[id]");
  var navLinks = document.querySelectorAll(".nav__link[href^='#']:not(.nav__link--cta)");
  if ("IntersectionObserver" in window && sections.length) {
    var activeObs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var id = entry.target.getAttribute("id");
          navLinks.forEach(function (link) {
            link.classList.toggle("is-active", link.getAttribute("href") === "#" + id);
          });
        });
      },
      { rootMargin: "-38% 0px -54% 0px" }
    );
    sections.forEach(function (sec) { activeObs.observe(sec); });
  }

  /* ---------- FAQ (acordeão acessível) ---------- */
  document.querySelectorAll(".faq-item").forEach(function (item) {
    var btn = item.querySelector(".faq-item__btn");
    var panel = item.querySelector(".faq-item__panel");
    if (!btn || !panel) return;

    btn.addEventListener("click", function () {
      var isOpen = item.classList.contains("is-open");

      /* Fecha os demais itens (comportamento acordeão). */
      document.querySelectorAll(".faq-item.is-open").forEach(function (other) {
        if (other === item) return;
        other.classList.remove("is-open");
        var otherBtn = other.querySelector(".faq-item__btn");
        if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
      });

      item.classList.toggle("is-open", !isOpen);
      btn.setAttribute("aria-expanded", !isOpen ? "true" : "false");
    });
  });

  /* ---------- CTA de serviço → pré-preenche o formulário ---------- */
  var objetivoSelect = document.getElementById("f-objetivo");
  var mensagemField = document.getElementById("f-mensagem");

  document.querySelectorAll("[data-service]").forEach(function (cta) {
    cta.addEventListener("click", function () {
      var servico = cta.getAttribute("data-service");
      if (mensagemField && !mensagemField.value.trim()) {
        mensagemField.value = "Tenho interesse em: " + servico + ".";
      }
      /* Foco amigável após a rolagem suave. */
      window.setTimeout(function () {
        var nome = document.getElementById("f-nome");
        if (nome) nome.focus({ preventScroll: true });
      }, reduceMotion ? 0 : 650);
    });
  });

  /* ---------- Formulário: validação + resumo honesto ---------- */
  var form = document.getElementById("form-diagnostico");
  var donePanel = document.getElementById("form-done");
  var summaryEl = document.getElementById("form-summary");
  var statusEl = document.getElementById("form-status");
  var submitBtn = document.getElementById("form-submit");
  var copyStatus = document.getElementById("copy-status");

  var validators = {
    "f-nome": function (v) {
      if (!v.trim()) return "Informe o seu nome.";
      if (v.trim().length < 2) return "O nome parece curto demais.";
      return "";
    },
    "f-objetivo": function (v) {
      return v ? "" : "Selecione o objetivo principal.";
    },
    "f-contato": function (v) {
      if (!v.trim()) return "Informe um canal de contato.";
      if (v.trim().length < 5) return "Informe um telefone, WhatsApp ou e-mail válido.";
      return "";
    }
  };

  function validateField(input) {
    var check = validators[input.id];
    if (!check) return true;
    var msg = check(input.value);
    var field = input.closest(".field");
    var errorEl = document.getElementById("err-" + input.id.replace("f-", ""));
    if (field) field.classList.toggle("has-error", Boolean(msg));
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    if (errorEl) errorEl.textContent = msg;
    return !msg;
  }

  if (form) {
    Object.keys(validators).forEach(function (id) {
      var input = document.getElementById(id);
      if (!input) return;
      input.addEventListener("blur", function () { validateField(input); });
      input.addEventListener("input", function () {
        if (input.getAttribute("aria-invalid") === "true") validateField(input);
      });
      input.addEventListener("change", function () {
        if (input.getAttribute("aria-invalid") === "true") validateField(input);
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      var valid = true;
      var firstInvalid = null;
      Object.keys(validators).forEach(function (id) {
        var input = document.getElementById(id);
        if (!input) return;
        if (!validateField(input)) {
          valid = false;
          if (!firstInvalid) firstInvalid = input;
        }
      });

      if (!valid) {
        if (statusEl) {
          statusEl.textContent = "Revise os campos destacados antes de continuar.";
          statusEl.className = "form__status is-error";
        }
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      /* Estado de carregamento do botão (o resumo é preparado localmente). */
      var label = submitBtn.querySelector(".btn__label");
      var loading = submitBtn.querySelector(".btn__loading");
      submitBtn.disabled = true;
      if (label) label.hidden = true;
      if (loading) loading.hidden = false;
      if (statusEl) {
        statusEl.textContent = "";
        statusEl.className = "form__status";
      }

      window.setTimeout(function () {
        var nome = document.getElementById("f-nome").value.trim();
        var empresa = document.getElementById("f-empresa").value.trim();
        var segmento = document.getElementById("f-segmento").value;
        var objetivo = objetivoSelect ? objetivoSelect.value : "";
        var contato = document.getElementById("f-contato").value.trim();
        var mensagem = mensagemField ? mensagemField.value.trim() : "";

        var linhas = [
          "Solicitação de diagnóstico — Aparecido Mídia",
          "",
          "Nome: " + nome,
          "Empresa: " + (empresa || "não informado"),
          "Segmento: " + (segmento || "não informado"),
          "Objetivo: " + objetivo,
          "Contato: " + contato
        ];
        if (mensagem) linhas.push("Mensagem: " + mensagem);

        if (summaryEl) summaryEl.textContent = linhas.join("\n");

        form.hidden = true;
        if (donePanel) {
          donePanel.hidden = false;
          var title = donePanel.querySelector(".form-done__title");
          if (title) {
            title.setAttribute("tabindex", "-1");
            title.focus({ preventScroll: true });
          }
          donePanel.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        }

        submitBtn.disabled = false;
        if (label) label.hidden = false;
        if (loading) loading.hidden = true;
      }, 700);
    });
  }

  /* ---------- Ações do resumo ---------- */
  var copyBtn = document.getElementById("done-copy");
  if (copyBtn && summaryEl) {
    copyBtn.addEventListener("click", function () {
      var texto = summaryEl.textContent;
      function ok() {
        if (copyStatus) copyStatus.textContent = "Resumo copiado para a área de transferência.";
      }
      function fail() {
        if (copyStatus) copyStatus.textContent = "Não foi possível copiar automaticamente. Selecione e copie o resumo acima.";
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(texto).then(ok).catch(fail);
      } else {
        try {
          var tmp = document.createElement("textarea");
          tmp.value = texto;
          tmp.setAttribute("readonly", "");
          tmp.style.position = "absolute";
          tmp.style.left = "-9999px";
          document.body.appendChild(tmp);
          tmp.select();
          document.execCommand("copy");
          document.body.removeChild(tmp);
          ok();
        } catch (err) {
          fail();
        }
      }
    });
  }

  var editBtn = document.getElementById("done-edit");
  if (editBtn && form && donePanel) {
    editBtn.addEventListener("click", function () {
      donePanel.hidden = true;
      form.hidden = false;
      if (copyStatus) copyStatus.textContent = "";
      var nome = document.getElementById("f-nome");
      if (nome) nome.focus({ preventScroll: true });
    });
  }
})();

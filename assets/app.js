(function () {
  "use strict";

  var FA = "۰۱۲۳۴۵۶۷۸۹";
  var LETTERS = ["الف", "ب", "ج", "د", "هـ", "و"];
  var years = window.EXAM_YEARS || [];
  var books = window.EXAM_BOOKS || {};

  function fa(value) {
    return String(value).replace(/\d/g, function (d) { return FA[+d]; });
  }

  function esc(text) {
    return String(text).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  /* متن داده‌ها: {{...}} یعنی عبارت لاتین/فرمول که باید جدا و چپ‌به‌راست نمایش داده شود */
  function rich(text) {
    return esc(text)
      .replace(/\{\{(.+?)\}\}/g, '<span class="ltr" dir="ltr">$1</span>')
      .replace(/\n/g, "<br>");
  }

  function $(id) { return document.getElementById(id); }

  function metaOf(year) {
    for (var i = 0; i < years.length; i++) {
      if (years[i].year === year) return years[i];
    }
    return null;
  }

  /* null یعنی صفحهٔ اصلی (انتخاب سال) */
  function currentYear() {
    var m = /^#y(\d{4})$/.exec(location.hash || "");
    if (!m) return null;
    var y = +m[1];
    return metaOf(y) ? y : null;
  }

  var LOGO_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 7.2C10.5 6 8.4 5.5 4.6 5.5v11.3c3.8 0 5.9.5 7.4 1.7 1.5-1.2 3.6-1.7 7.4-1.7V5.5c-3.8 0-5.9.5-7.4 1.7z"/><path d="M12 7.2v11.3"/><path d="M8.3 9.4v3.2M6.7 11h3.2"/></svg>';

  function renderHome() {
    var cards = years.map(function (y) {
      if (y.available) {
        return (
          '<button type="button" class="year-card" data-year="' + y.year + '">' +
            '<span class="yc-year">' + fa(y.year) + "</span>" +
            '<span class="yc-meta">' + esc(y.date) + " · " + fa(y.questions) + " سؤال</span>" +
            '<span class="yc-badge yc-ready">آماده</span>' +
          "</button>"
        );
      }
      return (
        '<div class="year-card pending">' +
          '<span class="yc-year">' + fa(y.year) + "</span>" +
          '<span class="yc-meta">دفترچهٔ این سال هنوز آماده نیست</span>' +
          '<span class="yc-badge">در دست ساخت</span>' +
        "</div>"
      );
    }).join("");

    return (
      '<div class="landing">' +
        '<header class="hero">' +
          '<div class="hero-logo">' + LOGO_SVG + "</div>" +
          "<h1>دفترچه‌های سؤالات آزمون لیسانس به پزشکی</h1>" +
          "<p>سال مورد نظر را انتخاب کنید تا سؤالات آن نمایش داده شود.</p>" +
        "</header>" +
        '<section class="year-grid" aria-label="سال‌های آزمون">' + cards + "</section>" +
      "</div>"
    );
  }

  function renderSidebar(active) {
    $("yearList").innerHTML = years.map(function (y) {
      var meta = y.available ? fa(y.questions) + " سؤال · " + y.date : "در دست ساخت";
      return (
        '<button type="button" class="year-btn' + (y.year === active ? " active" : "") + (y.available ? "" : " pending") +
        '" data-year="' + y.year + '">' +
        '<span class="year-num">' + fa(y.year) + "</span>" +
        '<span class="year-meta">' + esc(meta) + "</span>" +
        "</button>"
      );
    }).join("");
  }

  function renderToolbar(year, hasBook) {
    if (year === null) { $("toolbar").innerHTML = ""; return; }
    $("toolbar").innerHTML =
      '<div class="toolbar-title"><span class="dot"></span>دفترچهٔ سال ' + fa(year) + "</div>" +
      '<div class="toolbar-actions">' +
      '<button type="button" class="btn-back" data-home>فهرست سال‌ها</button>' +
      '<button type="button" class="btn-pdf" id="btnPdf"' + (hasBook ? "" : " disabled") + ">" +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M5 21h14"/></svg>' +
      "دریافت PDF" +
      "</button></div>";
  }

  function renderQuestion(q) {
    var long = q.options.some(function (o) { return o.length > 58; });
    return (
      '<article class="q" id="q-' + q.n + '">' +
        '<div class="q-head">' +
          '<span class="q-num">' + fa(q.n) + "</span>" +
          '<div class="q-body">' +
            '<p class="q-text">' + rich(q.text) + "</p>" +
            (q.image ? '<div class="figure-chart"><img src="' + esc(q.image) + '" alt="' + esc(q.imageAlt || "") + '" loading="lazy" decoding="async"></div>' : "") +
            (!q.image && q.figure ? '<div class="figure-note">' + rich(q.figure) + "</div>" : "") +
            '<ol class="opts ' + (long ? "opts-long" : "opts-short") + '">' +
              q.options.map(function (o, i) {
                return '<li><span class="opt-letter">' + LETTERS[i] + '</span><span class="opt-text">' + rich(o) + "</span></li>";
              }).join("") +
            "</ol>" +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function blockNumbers(section) {
    var nums = [];
    section.blocks.forEach(function (b) {
      (b.items || []).forEach(function (q) { nums.push(q.n); });
    });
    return nums;
  }

  function renderSection(section, index) {
    var nums = blockNumbers(section);
    var range = "";
    if (nums.length) {
      var min = Math.min.apply(null, nums);
      var max = Math.max.apply(null, nums);
      range = min === max ? "سؤال " + fa(min) : "سؤالات " + fa(min) + " تا " + fa(max);
    }

    var blocks = section.blocks.map(function (b) {
      var items = (b.items || []).map(renderQuestion).join("");
      if (b.kind === "case") {
        return (
          '<div class="case">' +
            (b.lead ? '<div class="case-lead">' + rich(b.lead) + "</div>" : "") +
            '<div class="case-body">' + rich(b.body) + "</div>" +
          "</div>" + items
        );
      }
      return items;
    }).join("");

    return (
      '<section class="subject" id="sec-' + index + '">' +
        '<div class="subject-head"><h2>' + esc(section.title) + "</h2>" +
          (range ? '<span class="subject-range">' + range + "</span>" : "") +
        "</div>" + blocks +
      "</section>"
    );
  }

  function renderBook(year, meta) {
    var book = books[String(year)];
    if (!book || !book.sections || !book.sections.length) return null;

    var toc = book.sections.map(function (s, i) {
      var nums = blockNumbers(s);
      var min = Math.min.apply(null, nums);
      var max = Math.max.apply(null, nums);
      return (
        '<button type="button" class="toc-chip" data-sec="sec-' + i + '">' +
          esc(s.title) + "<small>" + fa(min) + "–" + fa(max) + "</small>" +
        "</button>"
      );
    }).join("");

    return (
      '<div class="paper">' +
        '<header class="cover">' +
          '<div class="cover-kicker">آزمون لیسانس به پزشکی · دفترچهٔ سؤالات</div>' +
          "<h1>" + esc(meta.date) + "</h1>" +
          '<p class="cover-sub">' + esc(meta.title) + "</p>" +
          '<div class="badges">' +
            '<span class="badge">' + fa(meta.questions) + " سؤال</span>" +
            '<span class="badge">' + fa(meta.pages) + " صفحه</span>" +
            '<span class="badge">زمان آزمون: ' + fa(meta.duration) + " دقیقه</span>" +
          "</div>" +
          (meta.editNote ? '<p class="cover-note">' + rich(meta.editNote) + "</p>" : "") +
        "</header>" +
        '<nav class="toc" aria-label="درس‌ها">' + toc + "</nav>" +
        book.sections.map(renderSection).join("") +
      "</div>"
    );
  }

  function renderEmpty(year) {
    return (
      '<div class="paper"><div class="empty">' +
        "<p>دفترچهٔ سال " + fa(year) + " در دست ساخت</p>" +
      "</div></div>"
    );
  }

  function render() {
    var year = currentYear();
    var home = year === null;
    var meta = home ? null : metaOf(year);
    var html = home ? renderHome() : renderBook(year, meta);
    var hasBook = !home && !!html;

    document.body.classList.toggle("is-home", home);
    renderSidebar(year);
    renderToolbar(year, hasBook);
    $("content").innerHTML = html || renderEmpty(year);

    var btn = $("btnPdf");
    if (btn) btn.addEventListener("click", function () { exportPdf(year); });
  }

  var toastTimer = null;
  function toast(message) {
    var el = $("toast");
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 4200);
  }

  function exportPdf(year) {
    var previous = document.title;
    document.title = "آزمون لیسانس به پزشکی - " + fa(year);
    toast("در پنجرهٔ چاپ، مقصد را «ذخیره به‌صورت PDF» انتخاب کنید.");
    setTimeout(function () {
      window.print();
      document.title = previous;
    }, 250);
  }

  document.addEventListener("click", function (e) {
    var yearBtn = e.target.closest(".year-btn, .year-card");
    if (yearBtn && !yearBtn.disabled) {
      var y = yearBtn.getAttribute("data-year");
      if (location.hash === "#y" + y) {
        render();
      } else {
        location.hash = "y" + y;
      }
      window.scrollTo(0, 0);
      return;
    }

    var homeBtn = e.target.closest("[data-home]");
    if (homeBtn) {
      if (location.hash && location.hash !== "#") {
        location.hash = "";
      } else {
        window.scrollTo(0, 0);
      }
      return;
    }

    var chip = e.target.closest(".toc-chip");
    if (chip) {
      var target = $(chip.getAttribute("data-sec"));
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    var go = e.target.closest("[data-go]");
    if (go) {
      location.hash = "y" + go.getAttribute("data-go");
      window.scrollTo(0, 0);
    }
  });

  window.addEventListener("hashchange", function () {
    render();
    window.scrollTo(0, 0);
  });

  /* دکمهٔ بازگشت به بالا */
  var toTop = $("toTop");
  var scrollTicking = false;
  function updateToTop() {
    scrollTicking = false;
    var show = window.pageYOffset > 600;
    if (show !== toTop.classList.contains("show")) toTop.classList.toggle("show", show);
  }
  window.addEventListener("scroll", function () {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(updateToTop);
    }
  }, { passive: true });

  toTop.addEventListener("click", function () {
    window.scrollTo(0, 0);
  });

  render();
  updateToTop();
})();

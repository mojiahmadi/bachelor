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

  function latestAvailable() {
    var best = null;
    for (var i = 0; i < years.length; i++) {
      if (years[i].available && (best === null || years[i].year > best)) best = years[i].year;
    }
    return best;
  }

  function currentYear() {
    var m = /^#y(\d{4})$/.exec(location.hash || "");
    if (m) {
      var y = +m[1];
      if (metaOf(y)) return y;
    }
    return latestAvailable() || (years.length ? years[0].year : 1397);
  }

  function renderSidebar(active) {
    $("yearList").innerHTML = years.map(function (y) {
      var meta = y.available ? fa(y.questions) + " سؤال · " + y.date : "در انتظار دفترچه";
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
    $("toolbar").innerHTML =
      '<div class="toolbar-title"><span class="dot"></span>دفترچهٔ سال ' + fa(year) + "</div>" +
      '<button type="button" class="btn-pdf" id="btnPdf"' + (hasBook ? "" : " disabled") + ">" +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M5 21h14"/></svg>' +
      "دریافت PDF" +
      "</button>";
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
    var latest = latestAvailable();
    return (
      '<div class="paper"><div class="empty">' +
        '<div class="empty-mark">' + fa(year) + "</div>" +
        "<h2>دفترچهٔ سال " + fa(year) + " هنوز اضافه نشده است</h2>" +
        "<p>دفترچه‌ها یکی‌یکی اضافه می‌شوند. هر سال که آماده شود، سؤالاتش در همین صفحه نمایش داده می‌شود و دکمهٔ «دریافت PDF» فعال می‌شود.</p>" +
        (latest && latest !== year
          ? '<button type="button" class="btn-ghost" data-go="' + latest + '">رفتن به دفترچهٔ ' + fa(latest) + "</button>"
          : "") +
      "</div></div>"
    );
  }

  function render() {
    var year = currentYear();
    var meta = metaOf(year);
    var html = renderBook(year, meta);
    var hasBook = !!html;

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
    var yearBtn = e.target.closest(".year-btn");
    if (yearBtn) {
      var y = yearBtn.getAttribute("data-year");
      if (location.hash === "#y" + y) {
        render();
      } else {
        location.hash = "y" + y;
      }
      window.scrollTo(0, 0);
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

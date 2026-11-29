/* KB'S BRAIN BANK — PDF.js canvas viewer (works where <iframe> PDFs do not: Android Chrome, iOS).
   Loads the vendored pdfjs-dist build on first use and renders pages lazily. */
(function () {
  "use strict";

  const BASE = "./assets/vendor/pdfjs/";
  const VERSION = "3.11.174";
  let _libPromise = null;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = () => reject(new Error("Could not load " + src));
      document.head.appendChild(s);
    });
  }

  function loadLib() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (!_libPromise) {
      _libPromise = loadScript(BASE + "pdf.min.js?v=" + VERSION).then(() => {
        const lib = window.pdfjsLib;
        if (!lib) throw new Error("pdf.js did not initialise");
        lib.GlobalWorkerOptions.workerSrc = new URL(
          BASE + "pdf.worker.min.js?v=" + VERSION,
          document.baseURI
        ).href;
        return lib;
      });
      _libPromise.catch(() => { _libPromise = null; });
    }
    return _libPromise;
  }

  /**
   * Render a PDF from raw bytes into `container`.
   * Returns { destroy() }. Rejects if the document cannot be parsed or no page renders.
   */
  async function mount(container, data) {
    const lib = await loadLib();
    const task = lib.getDocument({ data, isEvalSupported: false });
    const pdf = await task.promise;
    const total = pdf.numPages;

    container.innerHTML = `
      <div class="pdfv">
        <div class="pdfv__bar">
          <span class="pdfv__page" aria-live="polite">Page 1 / ${total}</span>
          <span class="pdfv__zoom">
            <button type="button" class="btn btn-ghost btn-sm" data-pdfv="out" aria-label="Zoom out">−</button>
            <button type="button" class="btn btn-ghost btn-sm" data-pdfv="in" aria-label="Zoom in">+</button>
          </span>
        </div>
        <div class="pdfv__scroll" tabindex="0"></div>
      </div>`;
    const scroller = container.querySelector(".pdfv__scroll");
    const label = container.querySelector(".pdfv__page");

    let zoom = 1;
    let destroyed = false;
    let observer = null;
    let rendered = 0;
    let firstPageW = 612;
    let firstPageH = 792;
    const pages = [];

    const first = await pdf.getPage(1);
    const v0 = first.getViewport({ scale: 1 });
    firstPageW = v0.width;
    firstPageH = v0.height;

    function cssWidth() {
      const avail = Math.max(240, scroller.clientWidth - 16);
      return Math.min(avail, 1100) * zoom;
    }

    async function renderPage(entry) {
      if (entry.done || entry.busy || destroyed) return;
      entry.busy = true;
      try {
        const page = entry.num === 1 ? first : await pdf.getPage(entry.num);
        if (destroyed || entry.gen !== gen) return;
        const base = page.getViewport({ scale: 1 });
        const scale = cssWidth() / base.width;
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        const vp = page.getViewport({ scale: scale * dpr });
        const canvas = document.createElement("canvas");
        canvas.width = Math.floor(vp.width);
        canvas.height = Math.floor(vp.height);
        canvas.style.width = Math.floor(vp.width / dpr) + "px";
        canvas.style.height = Math.floor(vp.height / dpr) + "px";
        entry.box.style.height = canvas.style.height;
        entry.box.style.width = canvas.style.width;
        await page.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
        if (destroyed || entry.gen !== gen) return;
        entry.box.innerHTML = "";
        entry.box.appendChild(canvas);
        entry.done = true;
        rendered += 1;
      } catch (err) {
        if (!destroyed) console.warn("[EBB pdf] page", entry.num, err && err.message);
      } finally {
        entry.busy = false;
      }
    }

    let gen = 0;
    function build() {
      gen += 1;
      if (observer) observer.disconnect();
      scroller.innerHTML = "";
      pages.length = 0;
      const w = cssWidth();
      const h = Math.round((w * firstPageH) / firstPageW);
      for (let n = 1; n <= total; n += 1) {
        const box = document.createElement("div");
        box.className = "pdfv__page-box";
        box.dataset.page = String(n);
        box.style.width = Math.round(w) + "px";
        box.style.height = h + "px";
        scroller.appendChild(box);
        pages.push({ num: n, box, done: false, busy: false, gen });
      }
      observer = new IntersectionObserver(
        (items) => {
          items.forEach((it) => {
            if (!it.isIntersecting) return;
            const entry = pages[Number(it.target.dataset.page) - 1];
            if (entry) renderPage(entry);
          });
        },
        { root: scroller, rootMargin: "600px 0px" }
      );
      pages.forEach((p) => observer.observe(p.box));
    }

    function updateLabel() {
      const mid = scroller.scrollTop + scroller.clientHeight / 3;
      let cur = 1;
      for (const p of pages) {
        if (p.box.offsetTop <= mid) cur = p.num;
        else break;
      }
      label.textContent = "Page " + cur + " / " + total;
    }

    scroller.addEventListener("scroll", updateLabel, { passive: true });
    container.querySelector(".pdfv__zoom").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pdfv]");
      if (!btn) return;
      const ratio = (scroller.scrollTop + scroller.clientHeight / 2) / Math.max(1, scroller.scrollHeight);
      zoom = Math.min(3, Math.max(0.6, zoom + (btn.dataset.pdfv === "in" ? 0.25 : -0.25)));
      build();
      scroller.scrollTop = ratio * scroller.scrollHeight - scroller.clientHeight / 2;
    });

    build();

    // The first page must render, otherwise let the caller fall back to download.
    await renderPage(pages[0]);
    if (!pages[0].done) {
      destroyed = true;
      try { task.destroy(); } catch (_) { /* ignore */ }
      throw new Error("PDF page 1 did not render");
    }

    return {
      destroy() {
        destroyed = true;
        if (observer) observer.disconnect();
        try { task.destroy(); } catch (_) { /* ignore */ }
      },
    };
  }

  window.EBBPdf = { mount };
})();

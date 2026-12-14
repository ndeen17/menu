(function () {
  const menu = window.MENU;
  const $ = (s) => document.querySelector(s);
  const main = $("#menu"), catsEl = $("#cats"), nav = $(".cats");
  const search = $("#search"), empty = $("#empty");
  const sheet = $("#sheet");

  const naira = (v) => (v === 0 ? "Complimentary" : "₦" + v.toLocaleString("en-NG"));
  const pad = (n) => String(n).padStart(3, "0");
  const imgSrc = (it) => (it.img === null ? null : "images/" + (typeof it.n === "number" ? pad(it.n) : "0" + it.n) + ".jpg");
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fold = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i").toLowerCase();

  const lookup = new Map();
  menu.forEach((cat) => cat.items.forEach((it) => {
    it.key = cat.id + "-" + it.n;
    it.cat = cat;
    it.search = fold(it.name + " " + cat.name + " " + (it.note || "") + " " + (it.desc || ""));
    lookup.set(it.key, it);
  }));

  // ---------- Render ----------
  catsEl.innerHTML = menu.map((c) => `<a href="#${c.id}" data-cat="${c.id}">${esc(c.name)}</a>`).join("");

  function highlight(name, q) {
    if (!q) return esc(name);
    const f = fold(name), i = f.indexOf(q);
    if (i < 0) return esc(name);
    return esc(name.slice(0, i)) + "<mark>" + esc(name.slice(i, i + q.length)) + "</mark>" + esc(name.slice(i + q.length));
  }

  function media(it) {
    const src = imgSrc(it);
    return src
      ? `<img src="${src}" alt="${esc(it.name)}" loading="lazy" decoding="async">`
      : `<span class="ph" aria-hidden="true">${esc(it.name[0])}</span>`;
  }

  function itemHTML(it, q) {
    const meta = [
      it.spicy ? `<span class="tag">Spicy</span>` : "",
      it.note ? `<span>${esc(it.note)}</span>` : "",
      it.unavailable ? `<span class="tag">Unavailable</span>` : ""
    ].join("");
    return `<button class="item${it.unavailable ? " is-off" : ""}" data-key="${it.key}">
      <div class="thumb">${media(it)}</div>
      <div><p class="item-name">${highlight(it.name, q)}</p>${meta ? `<div class="item-meta">${meta}</div>` : ""}${it.desc ? `<p class="item-desc">${esc(it.desc)}</p>` : ""}</div>
      <span class="price${it.price === 0 ? " free" : ""}">${naira(it.price)}</span>
    </button>`;
  }

  function render(q = "") {
    let total = 0;
    main.innerHTML = menu.map((cat) => {
      const items = q ? cat.items.filter((it) => it.search.includes(q)) : cat.items;
      catsEl.querySelector(`[data-cat="${cat.id}"]`).hidden = items.length === 0;
      if (!items.length) return "";
      total += items.length;
      return `<section class="section" id="${cat.id}">
        <div class="section-head"><h2>${esc(cat.name)}</h2><span class="count">${items.length} ${items.length === 1 ? "item" : "items"}</span></div>
        ${cat.blurb && !q ? `<p class="blurb">${esc(cat.blurb)}</p>` : ""}
        <div class="grid">${items.map((it) => itemHTML(it, q)).join("")}</div>
      </section>`;
    }).join("");
    empty.hidden = total > 0;
    $("#empty-q").textContent = search.value.trim();
    observeSections();
  }

  // ---------- Scroll spy ----------
  let io;
  function setActive(id) {
    catsEl.querySelectorAll("a").forEach((a) => {
      const on = a.dataset.cat === id;
      a.classList.toggle("active", on);
      if (on) {
        const t = catsEl, l = a.offsetLeft - t.clientWidth / 2 + a.clientWidth / 2;
        t.scrollTo({ left: l, behavior: "smooth" });
      }
    });
  }
  function observeSections() {
    if (io) io.disconnect();
    io = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (vis[0]) setActive(vis[0].target.id);
    }, { rootMargin: "-80px 0px -70% 0px" });
    main.querySelectorAll(".section").forEach((s) => io.observe(s));
  }

  new IntersectionObserver(([e]) => nav.classList.toggle("stuck", !e.isIntersecting))
    .observe($(".hero"));

  // ---------- Search ----------
  let t;
  search.addEventListener("input", () => {
    clearTimeout(t);
    t = setTimeout(() => {
      render(fold(search.value.trim()));
      if (search.value.trim() && main.firstElementChild) {
        const top = nav.getBoundingClientRect().top;
        if (top > 0) window.scrollTo({ top: window.scrollY + top, behavior: "smooth" });
      }
    }, 120);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== search && !sheet.open) {
      e.preventDefault(); search.focus();
    } else if (e.key === "Escape" && document.activeElement === search) {
      search.value = ""; render(); search.blur();
    }
  });

  // ---------- Detail sheet ----------
  main.addEventListener("click", (e) => {
    const btn = e.target.closest(".item");
    if (!btn) return;
    const it = lookup.get(btn.dataset.key);
    $("#sheet-media").innerHTML = media(it);
    $("#sheet-cat").textContent = it.cat.name;
    $("#sheet-name").textContent = it.name;
    $("#sheet-note").textContent = [it.spicy && "Spicy", it.note, it.unavailable && "Currently unavailable"].filter(Boolean).join(" · ");
    $("#sheet-desc").textContent = it.desc || "";
    $("#sheet-price").textContent = naira(it.price);
    sheet.showModal();
  });
  sheet.addEventListener("click", (e) => { if (e.target === sheet) sheet.close(); });

  render();
})();

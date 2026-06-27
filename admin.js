/* ============================================================
   TJEZ Photography — admin laag
   ------------------------------------------------------------
   - Beheert de inlog-status (Supabase Auth)
   - Laadt door de fotograaf toegevoegde foto's per categorie
   - Laat ingelogde beheerders foto's toevoegen en verwijderen
   Werkt op elke pagina. Op galerij-pagina's (met data-category op
   <body>) verschijnen ook de upload-/verwijderknoppen.
   Zonder ingevulde Supabase-config blijft de site gewoon werken
   als statische website.
   ============================================================ */
(function () {
  "use strict";

  const URL = window.TJEZ_SUPABASE_URL;
  const KEY = window.TJEZ_SUPABASE_ANON_KEY;
  const BUCKET = "photos";
  const TABLE = "photos";

  const configured =
    URL && KEY &&
    !/JOUW/i.test(URL) && !/JOUW/i.test(KEY) &&
    window.supabase && typeof window.supabase.createClient === "function";

  if (!configured) {
    // Niet geconfigureerd: site werkt statisch verder, geen admin.
    return;
  }

  const sb = window.supabase.createClient(URL, KEY);
  const body = document.body;
  const category = body.dataset.category || null; // alleen op galerij-pagina's
  const grid = document.querySelector(".grid");

  /* ---------------- kleine helpers ---------------- */
  function el(tag, cls, html) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }

  let toastTimer;
  function toast(msg, ms = 3000) {
    let t = document.querySelector(".admin-toast");
    if (!t) { t = el("div", "admin-toast"); document.body.appendChild(t); }
    t.textContent = msg;
    requestAnimationFrame(() => t.classList.add("show"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), ms);
  }

  /* ---------------- footer beheer-link ---------------- */
  function mountFooterLink(session) {
    const bottom = document.querySelector(".footer-bottom");
    if (!bottom) return;
    let link = bottom.querySelector(".admin-foot");
    if (!link) {
      link = el("a", "admin-foot");
      bottom.appendChild(link);
    }
    if (session) {
      link.textContent = "Beheer ↗";
      link.href = category ? "#" : "index.html";
      link.onclick = (e) => { if (category) { e.preventDefault(); window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }); } };
    } else {
      link.textContent = "Beheer";
      link.href = "login.html";
      link.onclick = null;
    }
  }

  /* ---------------- admin bar ---------------- */
  function mountAdminBar(session) {
    let bar = document.querySelector(".admin-bar");
    if (!session) { if (bar) bar.remove(); return; }
    if (!bar) { bar = el("div", "admin-bar"); document.body.appendChild(bar); }
    bar.innerHTML = "";

    const who = el("span", "who", "Ingelogd");
    bar.appendChild(who);

    if (category) {
      const add = el("button", "admin-btn primary", "+ Foto toevoegen");
      add.addEventListener("click", openUpload);
      bar.appendChild(add);
    }

    const out = el("button", "admin-btn ghost", "Uitloggen");
    out.addEventListener("click", async () => {
      await sb.auth.signOut();
      toast("Uitgelogd");
    });
    bar.appendChild(out);
  }

  /* ---------------- foto's laden ---------------- */
  async function loadPhotos() {
    if (!grid || !category) return;
    // verwijder eerder ingevoegde db-foto's
    grid.querySelectorAll(".db-figure").forEach((n) => n.remove());

    const { data, error } = await sb
      .from(TABLE)
      .select("*")
      .eq("category", category)
      .order("created_at", { ascending: false });

    if (error) { console.warn("Foto's laden mislukt:", error.message); return; }

    (data || []).forEach((row) => grid.prepend(buildFigure(row)));
  }

  function buildFigure(row) {
    const fig = el("figure", "db-figure");
    const img = el("img");
    img.loading = "lazy";
    img.src = row.url;
    img.alt = row.caption || "Foto";
    fig.appendChild(img);

    if (row.caption) {
      fig.appendChild(el("figcaption", null, row.caption));
    }

    const del = el("button", "photo-del", "&times;");
    del.title = "Verwijderen";
    del.addEventListener("click", (e) => {
      e.preventDefault();
      removePhoto(row, fig);
    });
    fig.appendChild(del);
    return fig;
  }

  /* ---------------- toevoegen ---------------- */
  function openUpload() {
    const input = el("input");
    input.type = "file";
    input.accept = "image/*";
    input.style.display = "none";
    document.body.appendChild(input);
    input.addEventListener("change", async () => {
      const file = input.files && input.files[0];
      input.remove();
      if (!file) return;
      const caption = window.prompt("Bijschrift (optioneel):", "") || "";
      await uploadPhoto(file, caption.trim());
    });
    input.click();
  }

  async function uploadPhoto(file, caption) {
    try {
      toast("Bezig met uploaden…", 8000);
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `${category}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const up = await sb.storage.from(BUCKET).upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type || "image/jpeg",
      });
      if (up.error) throw up.error;

      const { data: pub } = sb.storage.from(BUCKET).getPublicUrl(path);

      const ins = await sb.from(TABLE).insert({
        category,
        url: pub.publicUrl,
        path,
        caption,
      });
      if (ins.error) throw ins.error;

      await loadPhotos();
      toast("Foto toegevoegd ✓");
    } catch (err) {
      console.error(err);
      toast("Uploaden mislukt: " + (err.message || err));
    }
  }

  /* ---------------- verwijderen ---------------- */
  async function removePhoto(row, figEl) {
    if (!window.confirm("Deze foto verwijderen?")) return;
    try {
      if (row.path) await sb.storage.from(BUCKET).remove([row.path]);
      const del = await sb.from(TABLE).delete().eq("id", row.id);
      if (del.error) throw del.error;
      if (figEl) figEl.remove();
      toast("Foto verwijderd ✓");
    } catch (err) {
      console.error(err);
      toast("Verwijderen mislukt: " + (err.message || err));
    }
  }

  /* ---------------- init ---------------- */
  async function applySession(session) {
    body.classList.toggle("is-admin", !!session);
    mountFooterLink(session);
    mountAdminBar(session);
  }

  (async function init() {
    const { data } = await sb.auth.getSession();
    await applySession(data.session);
    if (category) await loadPhotos();

    sb.auth.onAuthStateChange((_event, session) => {
      applySession(session);
    });
  })();
})();

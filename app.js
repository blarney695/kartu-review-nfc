(() => {
  const config = window.NFC_REVIEW_CONFIG || {};
  const apiUrl = config.API_URL || "";
  const code = new URLSearchParams(location.search).get("c")?.trim().toUpperCase();
  const $ = (id) => document.getElementById(id);
  const modal = $("modal");
  let card;
  const validReviewUrl = (value) => { try { const u = new URL(value); return u.protocol === "https:" && ((u.hostname === "search.google.com" && u.pathname === "/local/writereview" && /^[A-Za-z0-9_-]{10,200}$/.test(u.searchParams.get("placeid") || "")) || (u.hostname === "g.page" && /^\/r\/[^/]+\/review\/?$/.test(u.pathname))); } catch { return false; } };

  function show(id) { $(id).hidden = false; }
  function hide(id) { $(id).hidden = true; }
  function popup(title, text) { $("modal-content").innerHTML = "<h2>" + escapeHtml(title) + "</h2><p>" + escapeHtml(text) + "</p>"; modal.showModal(); }
  function escapeHtml(value) { return String(value).replace(/[&<>'"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c])); }
  function validApi() { return apiUrl.startsWith("https://script.google.com/macros/s/"); }
  async function request(action, payload = {}) {
    if (!validApi()) throw new Error("API belum dihubungkan. Ikuti README untuk memasang Google Apps Script.");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    let response;
    try { response = action === "get"
      ? await fetch(apiUrl + "?action=get&cardId=" + encodeURIComponent(payload.cardId), { signal: controller.signal })
      : await fetch(apiUrl, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action, ...payload }), signal: controller.signal });
    } finally { clearTimeout(timeout); }
    if (!response.ok) throw new Error("Server tidak tersedia (" + response.status + ").");
    let data;
    try { data = await response.json(); } catch { throw new Error("Respons server tidak valid."); }
    if (!data.ok) throw new Error(data.error || "Terjadi kesalahan.");
    return data;
  }
  function renderReview() {
    if (!validReviewUrl(card.reviewUrl)) throw new Error("Tujuan review kartu tidak valid.");
    // Activated cards send customers directly to Google's review form.
    // Owner may use ?manage=1 to inspect and edit the card.
    if (new URLSearchParams(location.search).get("manage") !== "1") {
      window.location.replace(card.reviewUrl);
      return;
    }
    $("store-name").textContent = card.storeName || "Kartu aktif";
    $("google-review-link").href = card.reviewUrl;
    $("manage-card-link").href = "reset.html?c=" + encodeURIComponent(code);
    show("review");
  }
  function renderActivation() { $("activation-card-id").textContent = code; show("activation"); }
  async function initialise() {
    hide("loading");
    if (!code || !/^[A-Z0-9_-]{4,40}$/.test(code)) return show("not-found");
    try {
      const data = await request("get", { cardId: code });
      if (data.card) { card = data.card; renderReview(); } else renderActivation();
    } catch (error) { popup("Server bermasalah", error.message); $("loading").textContent = "Gagal memeriksa kartu. Muat ulang halaman untuk mencoba lagi."; show("loading"); }
  }
  $("activation-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const reviewUrl = form.get("reviewUrl").trim();
    if (!validReviewUrl(reviewUrl)) return popup("Link Google belum benar", "Tempel link HTTPS dari tombol Minta ulasan di Google Business Profile.");
    try {
      await request("activate", { cardId: code, storeName: form.get("storeName").trim(), reviewUrl, pin: form.get("pin") });
      popup("Kartu aktif", "Kartu siap digunakan. Simpan PIN untuk perubahan di masa depan.");
      event.currentTarget.reset();
      $("activation").hidden = true;
      const link = document.createElement("a");
      link.href = reviewUrl; link.target = "_blank"; link.rel = "noopener"; link.className = "button-link primary";
      link.textContent = "Buka Google Review";
      $("activation").insertAdjacentElement("afterend", link);
    } catch (error) { popup("Aktivasi gagal", error.message); }
  });
  $("modal-close").addEventListener("click", () => modal.close());
  initialise();
})();

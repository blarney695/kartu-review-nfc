(() => {
  "use strict";
  const PICKER_ORIGIN = "https://hero-review-v2.blarney695-qr.workers.dev";
  const LINK_PREFIX = "https://search.google.com/local/writereview?placeid=";
  const urlInput = document.querySelector('input[name="reviewUrl"]');
  if (!urlInput) return;

  const launch = document.createElement("button");
  launch.type = "button";
  launch.className = "secondary";
  launch.textContent = "Cari nama tempat otomatis (demo)";
  launch.style.cssText = "margin-top:0;width:100%;border:1px solid #d7d0e7;";
  urlInput.closest("label").insertAdjacentElement("afterend", launch);

  const help = document.createElement("p");
  help.className = "hint";
  help.textContent = "Cari bisnis tanpa Place ID manual. Memerlukan kode akses demo HERO Review; untuk pengelola kartu, bukan pelanggan.";
  launch.insertAdjacentElement("afterend", help);

  const dialog = document.createElement("dialog");
  dialog.style.cssText = "padding:12px;width:min(96vw,760px);max-width:none;height:min(90dvh,820px);";
  dialog.setAttribute("aria-label", "Cari tempat untuk Google Review");
  const close = document.createElement("button");
  close.type = "button";
  close.className = "secondary";
  close.textContent = "Tutup pencarian";
  close.style.cssText = "margin-bottom:8px;width:100%;";
  const frame = document.createElement("iframe");
  frame.title = "HERO Review — Cari Tempat";
  frame.style.cssText = "border:0;width:100%;height:calc(100% - 64px);";
  frame.referrerPolicy = "no-referrer";
  dialog.append(close, frame);
  document.body.append(dialog);

  launch.addEventListener("click", () => {
    frame.src = PICKER_ORIGIN + "/?embed=1";
    dialog.showModal();
  });
  const dismiss = () => {
    dialog.close();
    frame.removeAttribute("src");
  };
  close.addEventListener("click", dismiss);
  dialog.addEventListener("close", () => frame.removeAttribute("src"));

  window.addEventListener("message", (event) => {
    if (event.origin !== PICKER_ORIGIN || event.source !== frame.contentWindow) return;
    const data = event.data;
    if (!data || data.type !== "HERO_PLACE_SELECTED") return;
    if (typeof data.placeId !== "string" || !/^[A-Za-z0-9_-]{10,200}$/.test(data.placeId)) return;
    urlInput.value = LINK_PREFIX + encodeURIComponent(data.placeId);
    urlInput.dispatchEvent(new Event("input", { bubbles: true }));
    const nameInput = document.querySelector('input[name="storeName"]');
    if (nameInput && typeof data.name === "string" && data.name.trim()) {
      nameInput.value = data.name.trim().slice(0, 80);
    }
    dismiss();
    urlInput.focus();
  });
})();

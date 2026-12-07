/* ==========================================
   ALEX & NATA — WEDDING INVITATION
   LOADER → OPENING → MAIN INVITATION
========================================== */

/* ==========================================
1. ELEMENT REFERENCES
========================================== */
const loader = document.getElementById("loader");
const openingScreen = document.getElementById("openingScreen");
const invitation = document.getElementById("invitation");
const guestRecipientName = document.getElementById("guestRecipientName");

const openButton = document.getElementById("openInvitationBtn");

const music = document.getElementById("weddingMusic");
const musicToggle = document.getElementById("musicToggle");

const countdown = document.getElementById("countdown");

const rsvpForm = document.getElementById("rsvpForm");
const guestList = document.getElementById("guestList");
const guestPagination = document.getElementById("guestPagination");
const totalGuests = document.getElementById("totalGuests");
const formStatus = document.getElementById("formStatus");
const attendanceSelect = document.getElementById("attendance");
const guestCountSelect = document.getElementById("guestCount");

/* ==========================================
2. INITIAL PAGE STATE
========================================== */
document.body.classList.add("opening-active");

if (invitation) {
  invitation.style.opacity = "0";
  invitation.style.visibility = "hidden";
  invitation.setAttribute("aria-hidden", "true");
}

let invitationOpened = false;
let isPlaying = false;

function syncMusicUI(playing) {
  isPlaying = Boolean(playing);
  if (musicToggle) {
    musicToggle.textContent = isPlaying ? "Ⅱ" : "♫";
    musicToggle.setAttribute("aria-pressed", String(isPlaying));
  }
}

/* ==========================================
3. LOADER SYSTEM
========================================== */
window.addEventListener("load", () => {
  setTimeout(() => {
    loader?.classList.add("hide");

    setTimeout(() => {
      if (loader) {
        loader.style.display = "none";
      }
    }, 1000);
  }, 1700);
});


function initGuestNameFromURL() {
  if (!guestRecipientName) return;

  const params = new URLSearchParams(window.location.search);
  const rawTo = params.get("to");
  if (!rawTo) return;

  // Bersihkan spasi berlebih & karakter kontrol, sambil mendukung format + maupun spasi
  const cleanedName = rawTo
    .replace(/\+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);

  if (cleanedName) {
    guestRecipientName.textContent = cleanedName;
  }
}

/* ==========================================
4. OPEN INVITATION
========================================== */
openButton?.addEventListener("click", async () => {
  if (invitationOpened) return;
  invitationOpened = true;

  openingScreen?.classList.add("hide");

  if (invitation) {
    invitation.style.visibility = "visible";
    requestAnimationFrame(() => {
      invitation.style.opacity = "1";
    });
    invitation.setAttribute("aria-hidden", "false");
    invitation.classList.add("ready");
  }

  document.body.classList.remove("opening-active");

  setTimeout(() => {
    if (openingScreen) {
      openingScreen.style.display = "none";
    }
  }, 1000);

  if (music) {
    try {
      await music.play();
      syncMusicUI(true);
    } catch (error) {
      syncMusicUI(false);
      console.warn("Musik belum dapat diputar:", error);
    }
  }
});

/* ==========================================
5. COUNTDOWN SYSTEM
========================================== */
if (countdown && countdown.dataset.date) {
  const targetDate = new Date(countdown.dataset.date).getTime();

  if (!Number.isNaN(targetDate)) {
    function updateCountdown() {
      const distance = Math.max(0, targetDate - Date.now());

      const values = {
        days: Math.floor(distance / (1000 * 60 * 60 * 24)),
        hours: Math.floor((distance / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((distance / (1000 * 60)) % 60),
        seconds: Math.floor((distance / 1000) % 60),
      };

      Object.entries(values).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) {
          element.textContent = String(value).padStart(2, "0");
        }
      });
    }

    updateCountdown();
    const timerId = setInterval(updateCountdown, 1000);
    window.addEventListener("beforeunload", () => clearInterval(timerId));
  } else {
    console.warn("Format tanggal countdown tidak valid:", countdown.dataset.date);
  }
}

/* ==========================================
6. MUSIC PLAYER
========================================== */
musicToggle?.addEventListener("click", async () => {
  if (!music) return;

  try {
    if (isPlaying) {
      music.pause();
      syncMusicUI(false);
    } else {
      await music.play();
      syncMusicUI(true);
    }
  } catch (error) {
    syncMusicUI(false);
    console.warn("Musik belum dapat diputar:", error);
  }
});

music?.addEventListener("pause", () => syncMusicUI(false));
music?.addEventListener("play", () => syncMusicUI(true));

/* ==========================================
   7. RSVP SYSTEM (DIRECT TO SPREADSHEET)
========================================== */
const RSVP_API_URL = "https://script.google.com/macros/s/AKfycbynmCOgwxzv7f-6jZwW7qcaVU2w2QKvpnaicAJ06KBsjAcxIqDuE-vR9RUGZBbvWhDM/exec";
const ITEMS_PER_PAGE = 5;

let currentPage = 1;
let rsvpData = [];

async function loadRSVPFromSheet() {
  if (!guestList) return;

  if (!RSVP_API_URL || RSVP_API_URL.includes("MASUKKAN_URL")) {
    renderGuestList();
    return;
  }

  try {
    const response = await fetch(`${RSVP_API_URL}?t=${Date.now()}`, {
      method: "GET",
    });
    const result = await response.json();

    if (result.status === "success" && Array.isArray(result.data)) {
      rsvpData = result.data;
      renderGuestList();
    } else {
      throw new Error(result.message || "Respon tidak valid");
    }
  } catch (error) {
    console.error("Gagal membaca data dari Spreadsheet:", error);
    if (formStatus) {
      formStatus.textContent = "Gagal memuat data dari Spreadsheet. Cek izin Web App / koneksi.";
    }
    renderGuestList();
  }
}

/* ==========================================
   8. RENDER GUEST LIST & PAGINATION (MAX 5)
========================================== */
function renderPagination(totalPages) {
  if (!guestPagination) return;
  guestPagination.innerHTML = "";

  if (totalPages <= 1) return;

  const createBtn = (label, page, disabled = false, active = false) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "page-btn" + (active ? " active" : "");
    btn.textContent = label;
    btn.disabled = disabled;

    if (!disabled && !active) {
      btn.addEventListener("click", () => {
        currentPage = page;
        renderGuestList();
      });
    }
    return btn;
  };

  guestPagination.appendChild(createBtn("‹", currentPage - 1, currentPage === 1));

  for (let page = 1; page <= totalPages; page++) {
    guestPagination.appendChild(
      createBtn(String(page), page, false, page === currentPage)
    );
  }

  guestPagination.appendChild(
    createBtn("›", currentPage + 1, currentPage === totalPages)
  );
}

function renderGuestList() {
  if (!guestList) return;

  guestList.innerHTML = "";

  if (totalGuests) {
    totalGuests.textContent = String(rsvpData.length);
  }

  if (rsvpData.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-guest";

    const title = document.createElement("span");
    title.textContent = "YOUR MESSAGE COULD BE HERE.";

    const description = document.createElement("p");
    description.textContent = "Belum ada konfirmasi kehadiran.";

    empty.append(title, description);
    guestList.appendChild(empty);
    renderPagination(0);
    return;
  }

  const orderedData = [...rsvpData].reverse();
  const totalPages = Math.ceil(orderedData.length / ITEMS_PER_PAGE);
  currentPage = Math.min(Math.max(1, currentPage), totalPages);

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const visibleGuests = orderedData.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const fragment = document.createDocumentFragment();

  visibleGuests.forEach((guest) => {
    const isAttending = guest.attendance === "Hadir";
    const guestCount = isAttending ? Math.max(1, Number(guest.count) || 1) : 0;

    const card = document.createElement("article");
    card.className = "guest-card";

    const info = document.createElement("div");
    info.className = "guest-info";

    const name = document.createElement("h4");
    name.textContent = guest.name || "Tamu Undangan";

    const infoDetail = document.createElement("p");
    infoDetail.className = "guest-attendance-note";
    infoDetail.textContent = isAttending
      ? "Akan hadir di acara pernikahan."
      : "Mohon maaf belum dapat hadir.";

    const message = document.createElement("p");
    message.className = "guest-wish";
    message.textContent = guest.message || "Tidak ada ucapan.";

    info.append(name, infoDetail, message);

    const meta = document.createElement("div");
    meta.className = "guest-meta";

    const status = document.createElement("span");
    status.className = "guest-status" + (isAttending ? "" : " is-absent");
    status.textContent = (guest.attendance || "KONFIRMASI").toUpperCase();

    const number = document.createElement("span");
    number.className = "guest-number";
    number.textContent = guestCount === 1 ? "1 GUEST" : `${guestCount} GUESTS`;

    meta.append(status, number);
    card.append(info, meta);
    fragment.appendChild(card);
  });

  guestList.appendChild(fragment);
  renderPagination(totalPages);
}

/* ==========================================
   9. ATTENDANCE SELECTION & GUEST INPUT
========================================== */
attendanceSelect?.addEventListener("change", function () {
  if (!guestCountSelect) return;

  if (this.value === "Tidak Hadir") {
    guestCountSelect.value = "0";
    guestCountSelect.disabled = true;
    guestCountSelect.required = false;
  } else {
    guestCountSelect.disabled = false;
    guestCountSelect.required = true;
    if (!guestCountSelect.value || Number(guestCountSelect.value) < 1) {
      guestCountSelect.value = "1";
    }
  }
});

guestCountSelect?.addEventListener("input", function () {
  if (this.disabled) return;
  const parsed = parseInt(this.value, 10);
  if (Number.isNaN(parsed) || parsed < 1) {
    this.value = "";
  } else {
    this.value = String(parsed);
  }
});

/* ==========================================
   10. SUBMIT RSVP TO SPREADSHEET
========================================== */
rsvpForm?.addEventListener("submit", async function (event) {
  event.preventDefault();

  const nameInput = document.getElementById("guestName");
  const messageInput = document.getElementById("guestMessage");
  const submitBtn = rsvpForm.querySelector('button[type="submit"]');

  const name = nameInput ? nameInput.value.trim().replace(/\s+/g, " ") : "";
  const attendance = attendanceSelect ? attendanceSelect.value : "";
  const rawCount = guestCountSelect ? parseInt(guestCountSelect.value, 10) : 1;
  const count =
    attendance === "Hadir"
      ? Number.isNaN(rawCount) || rawCount < 1
        ? 1
        : rawCount
      : 0;
  const message = messageInput ? messageInput.value.trim() : "";

  if (!name || !attendance) {
    if (formStatus) {
      formStatus.textContent = "Mohon lengkapi nama dan status kehadiran terlebih dahulu.";
    }
    return;
  }

  if (!RSVP_API_URL || RSVP_API_URL.includes("MASUKKAN_URL")) {
    if (formStatus) {
      formStatus.textContent = "URL Google Apps Script belum diisi.";
    }
    return;
  }

  const payload = {
    name,
    attendance,
    count,
    message,
  };

  if (submitBtn) submitBtn.disabled = true;
  if (formStatus) formStatus.textContent = "Mengirim ke Spreadsheet...";

  try {
    await fetch(RSVP_API_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    });

    rsvpForm.reset();
    if (guestCountSelect) {
      guestCountSelect.disabled = false;
      guestCountSelect.required = true;
      guestCountSelect.value = "1";
    }

    currentPage = 1;
    if (formStatus) {
      formStatus.textContent = "Terima kasih! Data sudah dikirim ke Spreadsheet.";
    }

    // Ambil ulang data langsung dari Spreadsheet agar yang tampil memang dari Sheet
    setTimeout(loadRSVPFromSheet, 1200);
  } catch (error) {
    console.error("Gagal mengirim ke Spreadsheet:", error);
    if (formStatus) {
      formStatus.textContent = "Gagal mengirim ke Spreadsheet. Periksa koneksi dan coba lagi.";
    }
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

/* ==========================================
11. COPY BANK ACCOUNT
========================================== */
function copyAccountNumber(number, btn) {
  navigator.clipboard.writeText(number).then(() => {
    const original = btn.textContent;
    btn.textContent = "Tersalin";
    setTimeout(() => {
      btn.textContent = original;
    }, 1800);
  });
}

/* ==========================================
12. LUXURY SCROLL ANIMATION (UP & DOWN)
========================================== */
function initScrollAnimations() {
  const lines = document.querySelectorAll(
    ".masthead-line, .loader-line, .opening-short-line, .opening-divider, .closing-divider"
  );

  const mediaEls = document.querySelectorAll(
    ".photo, .intro-main-photo, .chapter-photo-card, .spread-photo-top, .spread-photo-framed, .story-image, .gallery-item"
  );

  const textEls = document.querySelectorAll(
    ".eyebrow, .story-main-title, .story-dropcap, .story-side-note, .story-spaced-label, .story-frame-footer, .chapter-num, .chapter-title, .chapter-subcredit, .chapter-maker, .chapter-copy, .chapter-photo-label, .spread-top-label, .spread-name, .spread-parents, .spread-ig-link, .story-copy h2, .story-copy p, .event-section h2, .event-date, .event-grid article, .text-link, .countdown-section .eyebrow, .countdown, .gallery-description, .gift-eyebrow, .gift-title, .gift-copy, .gift-card, .rsvp-heading h2, .rsvp-note, .rsvp-form-wrapper, .guest-list-heading, .closing h2, .closing p, .closing-video-content > p, .closing-video-content > h2, .closing-couple-name, .creator-credits"
  );

  lines.forEach((el, i) => {
    el.classList.add("lux-anim", "lux-line");
    if (
      el.classList.contains("closing-divider") ||
      el.classList.contains("opening-divider")
    ) {
      el.classList.add("lux-line-center");
    }
    el.style.setProperty("--lux-delay", `${(i % 4) * 150}ms`);
  });

  mediaEls.forEach((el, i) => {
    el.classList.add("lux-anim", "lux-media");
    el.style.setProperty("--lux-delay", `${(i % 4) * 150}ms`);
  });

  textEls.forEach((el, i) => {
    el.classList.add("lux-anim", "lux-text");
    el.style.setProperty("--lux-delay", `${(i % 4) * 155}ms`);
  });

  const allTargets = [...lines, ...mediaEls, ...textEls];
  if (!allTargets.length) return;

  if (!("IntersectionObserver" in window)) {
    allTargets.forEach((el) => el.classList.add("is-lux-visible"));
    return;
  }

  let lastScrollY = window.scrollY;

  const observer = new IntersectionObserver(
    (entries) => {
      const currentScrollY = window.scrollY;
      const goingDown = currentScrollY >= lastScrollY;
      lastScrollY = currentScrollY;

      entries.forEach((entry) => {
        entry.target.dataset.luxDir = goingDown ? "down" : "up";

        if (entry.isIntersecting) {
          entry.target.classList.add("is-lux-visible");
        } else {
          entry.target.classList.remove("is-lux-visible");
        }
      });
    },
    {
      threshold: 0.1,
      rootMargin: "0px 0px -24px 0px",
    }
  );

  allTargets.forEach((el) => observer.observe(el));
}

/* ==========================================
13. GALLERY LIGHTBOX & DOWNLOAD
========================================== */
function initGalleryLightbox() {
  const galleryItems = document.querySelectorAll(".gallery-item");
  if (!galleryItems.length) return;

  let lightbox = document.getElementById("galleryLightbox");
  if (!lightbox) {
    lightbox = document.createElement("div");
    lightbox.id = "galleryLightbox";
    lightbox.className = "lightbox-modal";
    lightbox.setAttribute("role", "dialog");
    lightbox.setAttribute("aria-modal", "true");
    lightbox.setAttribute("aria-label", "Pratinjau Foto Galeri");
    lightbox.setAttribute("aria-hidden", "true");

    lightbox.innerHTML = `
      <div class="lightbox-backdrop" data-close-lightbox="true"></div>
      <div class="lightbox-dialog">
        <button type="button" class="lightbox-close" id="lightboxClose" aria-label="Tutup pratinjau">&times;</button>
        <div class="lightbox-media">
          <img id="lightboxImg" src="" alt="" />
        </div>
        <div class="lightbox-bar">
          <span id="lightboxCaption" class="lightbox-caption"></span>
          <a id="lightboxDownload" class="lightbox-download" href="#" download>
            DOWNLOAD &#8595;
          </a>
        </div>
      </div>
    `;

    document.body.appendChild(lightbox);
  }

  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxDownload = document.getElementById("lightboxDownload");
  const lightboxClose = document.getElementById("lightboxClose");

  function openLightbox(src, caption, altText, index) {
    if (!lightbox || !lightboxImg) return;

    lightboxImg.src = src;
    lightboxImg.alt = altText || caption || "Foto galeri";

    if (lightboxCaption) {
      lightboxCaption.textContent = caption || `PHOTOGRAPH ${index + 1}`;
    }

    if (lightboxDownload) {
      lightboxDownload.href = src;
      const cleanName = (caption || `moment-${index + 1}`)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      lightboxDownload.setAttribute("download", `${cleanName || "wedding-photo"}.jpg`);
    }

    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = document.body.classList.contains("opening-active")
      ? "hidden"
      : "";
  }

  galleryItems.forEach((item, index) => {
    const img = item.querySelector("img");
    if (!img) return;

    const figcaption = item.querySelector("figcaption");
    const captionText = figcaption ? figcaption.textContent.trim() : img.alt.trim();

    item.style.cursor = "pointer";
    item.setAttribute("tabindex", "0");
    item.setAttribute("role", "button");
    item.setAttribute("aria-label", `Lihat foto ${captionText || index + 1}`);

    item.addEventListener("click", () => {
      openLightbox(img.currentSrc || img.src, captionText, img.alt, index);
    });

    item.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openLightbox(img.currentSrc || img.src, captionText, img.alt, index);
      }
    });
  });

  lightboxDownload?.addEventListener("click", async (e) => {
    const url = lightboxDownload.getAttribute("href");
    const baseFilename = (lightboxDownload.getAttribute("download") || "photo.jpg").replace(
      /\.[a-z0-9]+$/i,
      ""
    );
    if (!url || url === "#") return;

    // Jika dibuka lewat file:// lokal, biarkan atribut download bawaan browser bekerja langsung
    if (window.location.protocol === "file:") return;

    try {
      e.preventDefault();
      const response = await fetch(url);
      if (!response.ok) throw new Error("Gagal mengambil gambar");
      const blob = await response.blob();
      const extMap = {
        "image/png": "png",
        "image/webp": "webp",
        "image/gif": "gif",
        "image/jpeg": "jpg",
      };
      const ext = extMap[blob.type] || "jpg";
      const blobUrl = URL.createObjectURL(blob);

      const tempLink = document.createElement("a");
      tempLink.href = blobUrl;
      tempLink.download = `${baseFilename}.${ext}`;
      document.body.appendChild(tempLink);
      tempLink.click();
      tempLink.remove();

      setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
    } catch {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  });

  lightboxClose?.addEventListener("click", closeLightbox);

  lightbox?.addEventListener("click", (e) => {
    if (e.target.dataset.closeLightbox === "true") {
      closeLightbox();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox?.classList.contains("open")) {
      closeLightbox();
    }
  });
}

/* ==========================================
   14. INITIALIZE ALL
========================================== */
initGuestNameFromURL();
renderGuestList();
loadRSVPFromSheet();
initScrollAnimations();
initGalleryLightbox();

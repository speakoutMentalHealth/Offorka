const ALLOWED_PAYMENT_LINKS = new Set(["https://paystack.shop/pay/public","https://paystack.shop/pay/institute","https://paystack.shop/pay/lets-talk"]);

const bookingModal = document.querySelector("#bookingModal");
const bookingService = document.querySelector("#bookingService");
const bookingMeta = document.querySelector("#bookingMeta");
const bookingPayButton = document.querySelector("#bookingPayButton");

document.querySelectorAll("[data-paid-booking]").forEach(button => {
  button.addEventListener("click", () => {
    const service = button.dataset.service || "Private Consultation";
    const duration = button.dataset.duration || "";
    const price = button.dataset.price || "";

    bookingService.textContent = service;
    bookingMeta.textContent = `${duration} · ${price}`;

    const paylink = button.dataset.paylink;
    if (!ALLOWED_PAYMENT_LINKS.has(paylink)) {
      bookingPayButton.removeAttribute("href");
      bookingPayButton.textContent = "Payment link unavailable";
      bookingPayButton.setAttribute("aria-disabled","true");
    } else {
      bookingPayButton.href = paylink;
      bookingPayButton.removeAttribute("aria-disabled");
    }
    if (ALLOWED_PAYMENT_LINKS.has(paylink)) bookingPayButton.textContent = "Proceed to Payment";
    bookingPayButton.setAttribute("target", "_blank");
    bookingPayButton.setAttribute("rel", "noopener noreferrer");

    bookingPayButton.onclick = null;

    bookingModal.classList.add("open");
    bookingModal.setAttribute("aria-hidden", "false");
  });
});

document.querySelectorAll("[data-close-booking], .booking-backdrop").forEach(el => {
  el.addEventListener("click", () => {
    bookingModal.classList.remove("open");
    bookingModal.setAttribute("aria-hidden", "true");
  });
});


/* OFFORKA OS production guards */
(() => {
  document.documentElement.classList.add("offorka-v6");

  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;

    document.querySelector("#drawer")?.classList.remove("open");
    document.querySelector("#drawer")?.setAttribute("aria-hidden", "true");

    document.querySelector("#aiModal")?.classList.remove("open");
    document.querySelector("#aiModal")?.setAttribute("aria-hidden", "true");

    document.querySelector("#bookingModal")?.classList.remove("open");
    document.querySelector("#bookingModal")?.setAttribute("aria-hidden", "true");
  });

  document.addEventListener("click", e => {
    const link = e.target.closest("a[href*='PASTE_']");
    if (!link) return;

    e.preventDefault();
    alert("This link needs to be updated before going live.");
  });

  document.addEventListener("pointerdown", e => {
    const target = e.target.closest("a, button");
    if (!target) return;

    target.classList.add("is-tapping");
  }, { passive: true });

  document.addEventListener("pointerup", () => {
    document.querySelectorAll(".is-tapping").forEach(el => {
      el.classList.remove("is-tapping");
    });
  }, { passive: true });
})();

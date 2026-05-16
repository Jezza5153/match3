const root = document.documentElement;
const header = document.querySelector("[data-header]");
const hero = document.querySelector("[data-hero]");
const chartSection = document.querySelector("[data-chart-section]");
const revealItems = document.querySelectorAll(".reveal");
const cartDrawer = document.querySelector("[data-cart-drawer]");
const cartToggle = document.querySelector("[data-cart-toggle]");
const cartClose = document.querySelector("[data-cart-close]");
const cartCount = document.querySelector("[data-cart-count]");
const cartItems = document.querySelector("[data-cart-items]");
const cartTotal = document.querySelector("[data-cart-total]");
const toast = document.querySelector("[data-toast]");
const reserveForm = document.querySelector("[data-reserve-form]");
const formNote = document.querySelector("[data-form-note]");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const cart = [];
let toastTimer = 0;
let ticking = false;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

function updateScrollEffects() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const scrollPercent = maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0;
  root.style.setProperty("--scroll-width", `${scrollPercent}%`);

  header.classList.toggle("is-scrolled", window.scrollY > 24);

  if (!reducedMotion && hero) {
    const heroProgress = clamp(window.scrollY / Math.max(hero.offsetHeight, 1), 0, 1);
    root.style.setProperty("--hero-y", `${heroProgress * -34}px`);
    root.style.setProperty("--hero-scale", `${1.02 + heroProgress * 0.055}`);
    root.style.setProperty("--leaf-drift", `${heroProgress * 70}px`);
  }

  if (chartSection) {
    const rect = chartSection.getBoundingClientRect();
    const raw = (window.innerHeight - rect.top) / (window.innerHeight + rect.height * 0.42);
    const chartProgress = reducedMotion ? 1 : clamp(raw, 0, 1);
    root.style.setProperty("--chart-progress", chartProgress.toFixed(3));
  }

  ticking = false;
}

function requestScrollUpdate() {
  if (!ticking) {
    window.requestAnimationFrame(updateScrollEffects);
    ticking = true;
  }
}

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.18, rootMargin: "0px 0px -8% 0px" },
);

revealItems.forEach((item) => revealObserver.observe(item));

function revealVisibleItems() {
  revealItems.forEach((item) => {
    if (item.classList.contains("is-visible")) return;
    const rect = item.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
      item.classList.add("is-visible");
      revealObserver.unobserve(item);
    }
  });
}

function alignHashTarget() {
  if (!window.location.hash) return;
  const target = document.querySelector(window.location.hash);
  if (!target) return;
  target.scrollIntoView({ block: "start" });
  window.requestAnimationFrame(() => {
    updateScrollEffects();
    revealVisibleItems();
  });
}

function showToast(message) {
  if (!toast) return;
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2200);
}

function formatPrice(value) {
  return `$${value}`;
}

function renderCart() {
  if (!cartItems || !cartCount || !cartTotal) return;

  cartCount.textContent = `${cart.length}`;

  if (cart.length === 0) {
    cartItems.innerHTML = "<p>Your ritual starts with a tin.</p>";
    cartTotal.textContent = "$0";
    return;
  }

  const grouped = cart.reduce((items, product) => {
    const existing = items.find((item) => item.name === product.name);
    if (existing) {
      existing.quantity += 1;
      return items;
    }
    items.push({ ...product, quantity: 1 });
    return items;
  }, []);

  cartItems.innerHTML = grouped
    .map(
      (item) => `
        <div class="cart-item">
          <div>
            <strong>${item.name}</strong>
            <span>${item.quantity} x ${formatPrice(item.price)}</span>
          </div>
          <strong>${formatPrice(item.quantity * item.price)}</strong>
        </div>
      `,
    )
    .join("");

  const total = cart.reduce((sum, item) => sum + item.price, 0);
  cartTotal.textContent = formatPrice(total);
}

function openCart() {
  if (!cartDrawer) return;
  cartDrawer.classList.add("is-open");
  cartDrawer.setAttribute("aria-hidden", "false");
  document.body.classList.add("cart-open");
}

function closeCart() {
  if (!cartDrawer) return;
  cartDrawer.classList.remove("is-open");
  cartDrawer.setAttribute("aria-hidden", "true");
  document.body.classList.remove("cart-open");
}

document.querySelectorAll("[data-add-cart]").forEach((button) => {
  button.addEventListener("click", () => {
    const name = button.dataset.product || "Matcha";
    const price = Number(button.dataset.price || 0);
    cart.push({ name, price });
    renderCart();
    showToast(`${name} added to cart`);
    openCart();
  });
});

cartToggle?.addEventListener("click", openCart);
cartClose?.addEventListener("click", closeCart);

cartDrawer?.addEventListener("click", (event) => {
  if (event.target === cartDrawer) closeCart();
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeCart();
});

reserveForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(reserveForm);
  const email = String(data.get("email") || "").trim();
  if (!email) return;
  formNote.textContent = "You are on the first harvest list.";
  reserveForm.reset();
  showToast("Waitlist spot reserved");
});

window.addEventListener("scroll", requestScrollUpdate, { passive: true });
window.addEventListener("resize", requestScrollUpdate);
window.addEventListener("hashchange", () => {
  window.requestAnimationFrame(() => {
    updateScrollEffects();
    revealVisibleItems();
  });
});
window.addEventListener("load", () => window.setTimeout(alignHashTarget, 160));
updateScrollEffects();
revealVisibleItems();
window.setTimeout(revealVisibleItems, 120);
renderCart();

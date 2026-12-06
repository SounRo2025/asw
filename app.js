(function () {
  const cartKey = "novaStoreCart";
  const favoritesKey = "novaStoreFavorites";

  let cart = read(cartKey, []);
  let favorites = read(favoritesKey, []);

  function read(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return Array.isArray(value) ? value : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function save() {
    localStorage.setItem(cartKey, JSON.stringify(cart));
    localStorage.setItem(favoritesKey, JSON.stringify(favorites));
  }

  function cartCount() {
    return cart.reduce(function (total, item) { return total + item.quantity; }, 0);
  }

  function cartTotal() {
    return cart.reduce(function (total, item) { return total + item.price * item.quantity; }, 0);
  }

  function updateCartLabels() {
    const count = cartCount();
    document.querySelectorAll("[data-cart-count], #cartCount").forEach(function (element) {
      element.textContent = count;
    });
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[character];
    });
  }

  function renderDrawer() {
    const drawer = document.getElementById("cartDrawer");
    if (!drawer) return;

    const items = cart.map(function (item) {
      return `
        <article class="cart-item">
          <img src="${escapeHtml(item.image)}" alt="">
          <div>
            <strong>${escapeHtml(item.name)}</strong>
            <span>$${item.price.toFixed(2)}</span>
            <div class="cart-quantity">
              <button type="button" data-cart-decrease="${item.id}" aria-label="Decrease ${escapeHtml(item.name)} quantity">−</button>
              <span>${item.quantity}</span>
              <button type="button" data-cart-increase="${item.id}" aria-label="Increase ${escapeHtml(item.name)} quantity">+</button>
            </div>
          </div>
          <button class="cart-remove" type="button" data-cart-remove="${item.id}" aria-label="Remove ${escapeHtml(item.name)}">×</button>
        </article>`;
    }).join("");

    drawer.querySelector(".cart-items").innerHTML = items || '<p class="cart-empty">Your bag is empty.</p>';
    drawer.querySelector("[data-cart-total]").textContent = "$" + cartTotal().toFixed(2);
  }

  function openCart() {
    renderDrawer();
    document.body.classList.add("cart-open");
    const drawer = document.getElementById("cartDrawer");
    if (drawer) drawer.setAttribute("aria-hidden", "false");
  }

  function closeCart() {
    document.body.classList.remove("cart-open");
    const drawer = document.getElementById("cartDrawer");
    if (drawer) drawer.setAttribute("aria-hidden", "true");
  }

  function createDrawer() {
    if (document.getElementById("cartDrawer")) return;
    const markup = document.createElement("div");
    markup.innerHTML = `
      <div class="cart-overlay" data-cart-close></div>
      <aside class="cart-drawer" id="cartDrawer" aria-label="Shopping bag" aria-hidden="true">
        <div class="cart-drawer-header">
          <h2>Your bag</h2>
          <button type="button" data-cart-close aria-label="Close shopping bag">×</button>
        </div>
        <div class="cart-items"></div>
        <div class="cart-summary">
          <div><span>Subtotal</span><strong data-cart-total>$0.00</strong></div>
          <button type="button" class="checkout-button" data-checkout>Secure checkout</button>
        </div>
      </aside>`;
    document.body.appendChild(markup);

    markup.querySelectorAll("[data-cart-close]").forEach(function (button) {
      button.addEventListener("click", closeCart);
    });

    markup.querySelector("[data-checkout]").addEventListener("click", function () {
      if (!cart.length) {
        showToast("Your bag is empty.");
        return;
      }
      window.location.href = "checkout.html";
    });

    markup.querySelector(".cart-items").addEventListener("click", function (event) {
      const increase = event.target.closest("[data-cart-increase]");
      const decrease = event.target.closest("[data-cart-decrease]");
      const remove = event.target.closest("[data-cart-remove]");
      if (increase) changeQuantity(Number(increase.dataset.cartIncrease), 1);
      if (decrease) changeQuantity(Number(decrease.dataset.cartDecrease), -1);
      if (remove) removeItem(Number(remove.dataset.cartRemove));
    });
  }

  function changeQuantity(id, difference) {
    const item = cart.find(function (entry) { return entry.id === id; });
    if (!item) return;
    item.quantity += difference;
    if (item.quantity <= 0) cart = cart.filter(function (entry) { return entry.id !== id; });
    save();
    updateCartLabels();
    renderDrawer();
  }

  function removeItem(id) {
    cart = cart.filter(function (item) { return item.id !== id; });
    save();
    updateCartLabels();
    renderDrawer();
  }

  function showToast(message) {
    let toast = document.getElementById("novaToast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "novaToast";
      toast.className = "nova-toast";
      toast.setAttribute("role", "status");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(function () { toast.classList.remove("show"); }, 2200);
  }

  window.novaStore = {
    getCartCount: cartCount,
    getFavorites: function () { return favorites.slice(); },
    clearCart: function () {
      cart = [];
      save();
      updateCartLabels();
      renderDrawer();
    },
    addToCart: function (product) {
      const existing = cart.find(function (item) { return item.id === product.id; });
      if (existing) existing.quantity += 1;
      else cart.push({ id: product.id, name: product.name, price: product.price, image: product.image, quantity: 1 });
      save();
      updateCartLabels();
      renderDrawer();
      showToast(product.name + " added to your bag");
    },
    toggleFavorite: function (id) {
      const index = favorites.indexOf(id);
      if (index >= 0) favorites.splice(index, 1);
      else favorites.push(id);
      save();
      return index < 0;
    },
    isFavorite: function (id) {
      return favorites.indexOf(id) >= 0;
    },
    openCart: openCart
  };

  document.addEventListener("DOMContentLoaded", function () {
    createDrawer();
    updateCartLabels();
    const session = localStorage.getItem("novaStoreSession");
    if (session) {
      document.querySelectorAll('a[href="login_page_nevath.html"]').forEach(function (link) {
        link.textContent = "My account";
        link.setAttribute("href", "account.html");
      });
    }
    const topbar = document.querySelector(".topbar");
    const nav = document.querySelector(".topbar .nav");
    if (topbar && nav && !document.querySelector(".nav-toggle")) {
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "nav-toggle";
      toggle.setAttribute("aria-label", "Open navigation");
      toggle.setAttribute("aria-expanded", "false");
      toggle.textContent = "☰";
      topbar.insertBefore(toggle, topbar.querySelector(".cart-btn"));
      toggle.addEventListener("click", function () {
        const open = topbar.classList.toggle("nav-open");
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
        toggle.textContent = open ? "×" : "☰";
      });
      nav.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () {
          topbar.classList.remove("nav-open");
          toggle.setAttribute("aria-expanded", "false");
          toggle.textContent = "☰";
        });
      });
    }
    document.querySelectorAll(".cart-btn").forEach(function (button) {
      button.addEventListener("click", function (event) {
        event.preventDefault();
        openCart();
      });
    });
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeCart();
  });
})();

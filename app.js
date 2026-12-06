(function () {
  const storageKey = "novaStoreCartCount";
  let count = Number(localStorage.getItem(storageKey) || 0);

  function updateCart() {
    document.querySelectorAll("[data-cart-count]").forEach(function (element) {
      element.textContent = count;
    });
  }

  window.novaStore = {
    getCartCount: function () { return count; },
    addToCart: function () {
      count += 1;
      localStorage.setItem(storageKey, String(count));
      updateCart();
    }
  };

  updateCart();
})();

const Store = {
  get(key, def = null) {
    try { const v = localStorage.getItem("stylefit_" + key); return v ? JSON.parse(v) : def; }
    catch { return def; }
  },
  set(key, value) { localStorage.setItem("stylefit_" + key, JSON.stringify(value)); },

  // ===== ТОВАРЫ =====
  getProducts() {
    let products = this.get("products", null);
    if (!products) {
      products = JSON.parse(JSON.stringify(INITIAL_PRODUCTS));
      this.set("products", products);
    }
    return products;
  },
  saveProducts(products) { this.set("products", products); },
  getProductById(id) {
    return this.getProducts().find(p => p.id === id);
  },
  addProduct(product) {
    const products = this.getProducts();
    const maxId = products.reduce((m, p) => Math.max(m, p.id), 0);
    product.id = maxId + 1;
    if (!product.sizes || product.sizes.length === 0) product.sizes = ["One Size"];
    if (!product.sizeChart) {
      product.sizeChart = { "One Size": { chest:[0,999], waist:[0,999], hips:[0,999], height:[0,999] } };
    }
    products.push(product);
    this.saveProducts(products);
    return product;
  },
  updateProduct(product) {
    const products = this.getProducts();
    const idx = products.findIndex(p => p.id === product.id);
    if (idx >= 0) {
      products[idx] = product;
      this.saveProducts(products);
    }
  },
  deleteProduct(id) {
    const products = this.getProducts().filter(p => p.id !== id);
    this.saveProducts(products);
  },
  resetProducts() {
    this.set("products", JSON.parse(JSON.stringify(INITIAL_PRODUCTS)));
  },

  // ===== КОРЗИНА =====
  getCart() { return this.get("cart", []); },
  saveCart(cart) { this.set("cart", cart); updateCartBadge(); },
  addToCart(productId, size, qty = 1) {
    const cart = this.getCart();
    const product = this.getProductById(productId);
    if (!product) return false;
    const existing = cart.find(i => i.productId === productId && i.size === size);
    if (existing) existing.qty += qty;
    else cart.push({ productId, size, qty, name: product.name, price: product.price, image: product.image });
    this.saveCart(cart);
    return true;
  },
  removeFromCart(productId, size) {
    this.saveCart(this.getCart().filter(i => !(i.productId === productId && i.size === size)));
  },
  updateQty(productId, size, qty) {
    const cart = this.getCart();
    const item = cart.find(i => i.productId === productId && i.size === size);
    if (item) { item.qty = Math.max(1, qty); this.saveCart(cart); }
  },
  clearCart() { this.set("cart", []); updateCartBadge(); },
  cartTotal() { return this.getCart().reduce((s, i) => s + i.price * i.qty, 0); },
  cartCount() { return this.getCart().reduce((s, i) => s + i.qty, 0); },

  // ===== ИЗБРАННОЕ =====
  getFavorites() {
    return this.get("favorites", []);
  },
  saveFavorites(list) {
    this.set("favorites", list);
    updateFavBadge();
  },
  isFavorite(productId) {
    return this.getFavorites().includes(productId);
  },
  toggleFavorite(productId) {
    const favs = this.getFavorites();
    const idx = favs.indexOf(productId);
    if (idx >= 0) {
      favs.splice(idx, 1);
    } else {
      favs.push(productId);
    }
    this.saveFavorites(favs);
    return this.isFavorite(productId);
  },
  removeFavorite(productId) {
    const favs = this.getFavorites().filter(id => id !== productId);
    this.saveFavorites(favs);
  },
  favoritesCount() {
    return this.getFavorites().length;
  },

  // ===== ПОЛЬЗОВАТЕЛЬ =====
  getUser() { return this.get("user", null); },
  setUser(u) { this.set("user", u); updateUserUI(); },
  logout() { localStorage.removeItem("stylefit_user"); updateUserUI(); },
  isLoggedIn() { return this.getUser() !== null; },
  isAdmin() { const u = this.getUser(); return u && u.role === "ADMIN"; },

  register(email, password, name, phone) {
    const users = this.get("users", []);
    if (users.find(u => u.email === email)) return { error: "Email уже занят" };
    const user = { id: Date.now(), email, password, name, phone, role: "USER",
      height: null, chest: null, waist: null, hips: null };
    users.push(user);
    this.set("users", users);
    this.setUser(user);
    return { user };
  },
  login(email, password) {
    if (email === ADMIN_CREDENTIALS.email && password === ADMIN_CREDENTIALS.password) {
      const admin = { id: 0, email, name: ADMIN_CREDENTIALS.name, role: "ADMIN" };
      this.setUser(admin);
      return admin;
    }
    const users = this.get("users", []);
    const u = users.find(u => u.email === email && u.password === password);
    if (!u) return null;
    this.setUser(u);
    return u;
  },
  updateUser(patch) {
    const user = this.getUser();
    if (!user) return;
    Object.assign(user, patch);
    if (user.role !== "ADMIN") {
      const users = this.get("users", []);
      const idx = users.findIndex(u => u.id === user.id);
      if (idx >= 0) users[idx] = user;
      this.set("users", users);
    }
    this.setUser(user);
  },

  // ===== ЗАКАЗЫ =====
  getOrders() { return this.get("orders", []); },
  saveOrder(order) {
    const orders = this.getOrders();
    orders.unshift(order);
    this.set("orders", orders);
  },
  applyPromo(code, total) {
    const promos = { "SALE10": 0.10, "STYLE20": 0.20, "WELCOME": 0.05 };
    const d = promos[code.toUpperCase()];
    if (!d) return { error: "Промокод не найден" };
    return { discount: d, newTotal: total * (1 - d) };
  }
};

function updateCartBadge() {
  const badge = document.getElementById("cartBadge");
  if (badge) {
    const c = Store.cartCount();
    badge.textContent = c > 0 ? c : "";
    badge.style.display = c > 0 ? "inline-block" : "none";
  }
}

function updateFavBadge() {
  const badge = document.getElementById("favBadge");
  if (badge) {
    const c = Store.favoritesCount();
    badge.textContent = c > 0 ? c : "";
    badge.style.display = c > 0 ? "inline-flex" : "none";
  }
}

function updateUserUI() {
  const label = document.getElementById("userLabel");
  const loginBtn = document.getElementById("loginBtn");
  const logoutBtn = document.getElementById("logoutBtn");
  const adminLink = document.getElementById("adminLink");
  if (!label) return;
  const u = Store.getUser();
  if (u) {
    label.textContent = u.name || u.email;
    if (loginBtn) loginBtn.style.display = "none";
    if (logoutBtn) logoutBtn.style.display = "inline-flex";
    if (adminLink) adminLink.style.display = u.role === "ADMIN" ? "inline-flex" : "none";
  } else {
    label.textContent = "Гость";
    if (loginBtn) loginBtn.style.display = "inline-flex";
    if (logoutBtn) logoutBtn.style.display = "none";
    if (adminLink) adminLink.style.display = "none";
  }
  updateCartBadge();
  updateFavBadge();
}

function logout() { Store.logout(); location.href = "index.html"; }
function formatPrice(n) { return n.toLocaleString("ru-RU") + " ₽"; }
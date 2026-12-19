function $(sel) { return document.querySelector(sel); }
function getQuery(name) { return new URLSearchParams(location.search).get(name); }

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function isValidEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email); }
function isValidPhone(phone) {
  const digits = phone.replace(/[^\d]/g, "");
  return digits.length >= 10 && digits.length <= 15;
}
function isValidName(name) {
  return /^[А-Яа-яЁёA-Za-z][А-Яа-яЁёA-Za-z\s\-]{1,49}$/.test(name);
}

function generateTrackNumber() {
  const digits = Math.floor(1000000000 + Math.random() * 9000000000);
  return "SF" + digits + "RU";
}

// ===== УНИВЕРСАЛЬНАЯ ЗАГРУЗКА ФОТО =====
const SUPPORTED_EXT = ["jpg", "jpeg", "png", "webp", "gif", "bmp", "svg", "avif"];

function buildCandidates(basePath) {
  if (!basePath) return [];
  if (/^https?:\/\//i.test(basePath)) return [basePath];
  const candidates = [];
  const dotIdx = basePath.lastIndexOf(".");
  const slashIdx = basePath.lastIndexOf("/");
  if (dotIdx > slashIdx) {
    const nameNoExt = basePath.substring(0, dotIdx);
    const currentExt = basePath.substring(dotIdx + 1).toLowerCase();
    candidates.push(basePath);
    for (const ext of SUPPORTED_EXT) {
      if (ext !== currentExt) candidates.push(nameNoExt + "." + ext);
    }
  } else {
    for (const ext of SUPPORTED_EXT) candidates.push(basePath + "." + ext);
  }
  return candidates;
}

function productImages(p) {
  if (p.images && p.images.length) {
    const result = [];
    for (const img of p.images) result.push(...buildCandidates(img));
    if (result.length) return result;
  }
  if (p.image) return [p.image];
  return ["https://via.placeholder.com/600x800?text=No+Photo"];
}

function sameBase(a, b) {
  if (!a || !b) return false;
  const base = s => s.substring(0, s.lastIndexOf("."));
  return base(a) === base(b);
}

function tryNextImage(imgEl, productId) {
  const p = Store.getProductById(productId);
  if (!p) return;
  const candidates = productImages(p);
  const currentSrc = imgEl.getAttribute("src") || "";
  const currentIdx = candidates.indexOf(currentSrc);
  const nextIdx = currentIdx + 1;
  if (nextIdx < candidates.length && sameBase(currentSrc, candidates[nextIdx])) {
    imgEl.src = candidates[nextIdx];
  } else {
    imgEl.onerror = null;
    imgEl.src = "https://via.placeholder.com/400x500?text=No+Photo";
  }
}

// ===== HEADER =====
function renderHeader(active) {
  const authPages = ["login", "register", "admin-login"];
  if (authPages.includes(active)) return;

  const cartCount = Store.cartCount();
  const favCount = Store.favoritesCount();
  const user = Store.getUser();

  const catMenu = Object.entries(CATEGORIES).map(([cat]) => `
    <div class="cat-item" data-cat="${cat}"
         onmouseenter="showSubs('${cat}')"
         onclick="goCatalog('${cat}')">
      <span>${cat}</span>
    </div>
  `).join("");

  document.body.insertAdjacentHTML("afterbegin", `
    <header class="top-header">
      <div class="container">
        <a href="index.html" class="logo">StyleFit</a>
        <div class="catalog-wrapper">
          <button class="catalog-btn" id="catalogBtn" onclick="toggleCatalog(event)">
            ☰ ${t("catalog")}
          </button>
          <div class="catalog-menu" id="catalogMenu">
            <div class="cat-list" id="catList">${catMenu}</div>
            <div class="sub-list" id="subList">
              <div class="sub-header">Выберите категорию</div>
            </div>
          </div>
        </div>
        <div class="search-wrap">
          <input type="text" id="globalSearch" placeholder="${t('search')}"
                 onkeypress="if(event.key==='Enter'){location.href='index.html?q='+encodeURIComponent(this.value);}">
        </div>
        <a href="profile.html" class="icon-btn"
           style="display:${user && user.role === "ADMIN" ? "none" : "inline-flex"};">
          👤 <span id="userLabel">${user ? user.name : t("guest")}</span>
        </a>
        <a href="favorites.html" class="icon-btn"
           style="display:${user && user.role === "ADMIN" ? "none" : "inline-flex"};">
          ❤️ ${t("favorites")} <span id="favBadge" class="cart-badge fav-badge">${favCount > 0 ? favCount : ""}</span>
        </a>
        <a href="cart.html" class="icon-btn"
           style="display:${user && user.role === "ADMIN" ? "none" : "inline-flex"};">
          🛒 ${t("cart")} <span id="cartBadge" class="cart-badge">${cartCount > 0 ? cartCount : ""}</span>
        </a>
        <a href="admin.html" id="adminLink" class="icon-btn"
           style="display:${user && user.role === "ADMIN" ? "inline-flex" : "none"};">🛡️ ${t("admin")}</a>
        <a href="login.html" id="loginBtn" class="icon-btn"
           style="display:${user ? "none" : "inline-flex"};">${t("login")}</a>
        <a href="#" id="logoutBtn" class="icon-btn"
           style="display:${user ? "inline-flex" : "none"};"
           onclick="logout();return false;">${t("logout")}</a>
      </div>
    </header>
    <div class="catalog-overlay" id="catalogOverlay" onclick="closeCatalog()"></div>
  `);
}

function renderFooter(active) {
  const authPages = ["login", "register", "admin-login"];
  if (authPages.includes(active)) return;

  document.body.insertAdjacentHTML("beforeend", `
    <footer class="footer">
      <span>© 2026 StyleFit — Уральский колледж бизнеса</span>
      <span>г. Екатеринбург</span>
      <span>support@stylefit.ru</span>
    </footer>
  `);
}

// ===== МЕГАМЕНЮ =====
function toggleCatalog(event) {
  if (event) event.stopPropagation();
  const menu = document.getElementById("catalogMenu");
  const btn = document.getElementById("catalogBtn");
  const overlay = document.getElementById("catalogOverlay");
  if (!menu) return;
  if (menu.classList.contains("open")) {
    closeCatalog();
  } else {
    menu.classList.add("open");
    if (btn) btn.classList.add("active");
    if (overlay) overlay.classList.add("open");
    const firstCat = Object.keys(CATEGORIES)[0];
    document.querySelectorAll(".cat-item").forEach(i => i.classList.remove("active"));
    const firstItem = document.querySelector(`.cat-item[data-cat="${firstCat}"]`);
    if (firstItem) firstItem.classList.add("active");
    showSubs(firstCat);
  }
}

function closeCatalog() {
  const menu = document.getElementById("catalogMenu");
  const btn = document.getElementById("catalogBtn");
  const overlay = document.getElementById("catalogOverlay");
  if (menu) menu.classList.remove("open");
  if (btn) btn.classList.remove("active");
  if (overlay) overlay.classList.remove("open");
}

function showSubs(category) {
  document.querySelectorAll(".cat-item").forEach(i => i.classList.remove("active"));
  const item = document.querySelector(`.cat-item[data-cat="${category}"]`);
  if (item) item.classList.add("active");
  const subList = document.getElementById("subList");
  if (!subList) return;
  const subs = CATEGORIES[category] || [];
  subList.innerHTML = `
    <div class="sub-header">${category}</div>
    <a class="sub-item all" href="index.html"
       onclick="event.preventDefault(); goCatalog('${category}');">
      Все товары категории →
    </a>
    ${subs.map(s => `
      <a class="sub-item" href="index.html"
         onclick="event.preventDefault(); goCatalog('${category}', '${s}');">
        ${s}
      </a>
    `).join("")}
  `;
}

function goCatalog(category, subcategory) {
  closeCatalog();
  let url = "index.html?cat=" + encodeURIComponent(category);
  if (subcategory) url += "&sub=" + encodeURIComponent(subcategory);
  location.href = url;
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeCatalog();
    closeSizeModal();
    closeProductModal();
    if (typeof closeImageFull === "function") closeImageFull();
    if (typeof cancelCardPayment === "function") cancelCardPayment();
    if (typeof cancelQrPayment === "function") cancelQrPayment();
  }
});

// ===== КАТАЛОГ =====
function renderCatalog() {
  const search = ($("#searchInput")?.value || "").toLowerCase().trim();
  const category = $("#categorySelect")?.value || "Все категории";
  const subcategory = $("#subcategorySelect")?.value || "Все подкатегории";
  const color = $("#colorSelect")?.value || "Все цвета";
  const priceFrom = parseFloat($("#priceFrom")?.value) || 0;
  const priceTo = parseFloat($("#priceTo")?.value) || Infinity;

  const allProducts = Store.getProducts();
  const filtered = allProducts.filter(p => {
    if (search && !p.name.toLowerCase().includes(search)) return false;
    if (category !== "Все категории" && p.category !== category) return false;
    if (subcategory !== "Все подкатегории" && p.subcategory !== subcategory) return false;
    if (color !== "Все цвета" && p.color !== color) return false;
    if (p.price < priceFrom || p.price > priceTo) return false;
    return true;
  });

  const title = $("#pageTitle");
  if (title) {
    let t2 = t("all_products");
    if (subcategory !== "Все подкатегории") t2 = subcategory;
    else if (category !== "Все категории") t2 = category;
    title.textContent = t2 + " · " + filtered.length;
  }

  const grid = $("#productsGrid");
  if (!grid) return;
  if (filtered.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">
      <div class="emoji">🔍</div><h3>Ничего не найдено</h3>
      <p>Попробуйте изменить фильтры</p></div>`;
    return;
  }

  grid.innerHTML = filtered.map((p, idx) => {
    const hasDiscount = idx % 3 === 0;
    const oldPrice = hasDiscount ? Math.round(p.price * 1.25) : null;
    const discount = hasDiscount ? Math.round((1 - p.price / oldPrice) * 100) : 0;
    const rating = (4 + (p.id % 10) / 10).toFixed(1);
    const img = productImages(p)[0];
    const isFav = Store.isFavorite(p.id);
    return `
      <div class="product-card" style="animation-delay:${idx * 0.04}s"
           onclick="location.href='product.html?id=${p.id}'">
        ${hasDiscount ? `<div class="badge">-${discount}%</div>` : ""}
        <div class="fav ${isFav ? 'active' : ''}"
             onclick="event.stopPropagation(); toggleFav(${p.id}, this);">
          ${isFav ? '❤️' : '🤍'}
        </div>
        <div class="photo">
          <img src="${img}" alt="${escapeHtml(p.name)}" loading="lazy"
               onerror="tryNextImage(this, ${p.id})">
        </div>
        <div class="info">
          <div class="price-row">
            <span class="price">${formatPrice(p.price)}</span>
            ${oldPrice ? `<span class="old-price">${formatPrice(oldPrice)}</span>` : ""}
          </div>
          <div class="name">${p.name}</div>
          <div class="brand">${p.brand}</div>
          <div class="rating">⭐ ${rating} · ${p.stock} шт.</div>
          <button class="btn-cart" onclick="event.stopPropagation(); quickAdd(${p.id});">${t("add_to_cart")}</button>
        </div>
      </div>
    `;
  }).join("");
}

function quickAdd(productId) {
  const p = Store.getProductById(productId);
  if (!p) return;
  Store.addToCart(p.id, p.sizes[0], 1);
  showToast(`«${p.name}» ${t("add_to_cart").toLowerCase()}`);
}

function onCategoryChange() {
  const cat = $("#categorySelect").value;
  const subSelect = $("#subcategorySelect");
  if (!subSelect) return;
  let subs = ["Все подкатегории"];
  if (cat !== "Все категории" && CATEGORIES[cat]) subs.push(...CATEGORIES[cat]);
  else for (const arr of Object.values(CATEGORIES)) subs.push(...arr);
  subSelect.innerHTML = subs.map(s => `<option>${s}</option>`).join("");
  renderCatalog();
}

// ===== КАРТОЧКА ТОВАРА =====
function renderProduct() {
  const id = parseInt(getQuery("id")) || 1;
  const p = Store.getProductById(id);
  if (!p) { $("#productContent").innerHTML = "<p>Товар не найден</p>"; return; }

  // Отслеживаем просмотр
  trackProductView(p.id);

  const oldPrice = Math.round(p.price * 1.25);
  const discount = Math.round((1 - p.price / oldPrice) * 100);
  const imgs = productImages(p);
  const isFav = Store.isFavorite(p.id);

  const uniqueImgs = [];
  const seen = new Set();
  for (const img of imgs) {
    const base = img.substring(0, img.lastIndexOf("."));
    if (!seen.has(base)) {
      seen.add(base);
      uniqueImgs.push(img);
    }
  }

  window._productSlides = imgs;
  window._productBaseImgs = uniqueImgs;
  window._productSlideIndex = 0;

  $("#productContent").innerHTML = `
    <div id="breadcrumbs" class="breadcrumbs"></div>
    <a href="index.html" class="btn-secondary" style="margin-bottom:16px;">← ${t("to_catalog")}</a>
    <div class="product-page">
      <div class="wb-gallery">
        <div class="wb-thumbs" id="wbThumbs">
          ${uniqueImgs.map((img, i) => `
            <div class="wb-thumb ${i === 0 ? "active" : ""}" onclick="wbSwitch(${i})">
              <img src="${img}" alt="Фото ${i+1}"
                   onerror="tryNextThumb(this, ${p.id}, ${i})">
            </div>
          `).join("")}
        </div>
        <div class="wb-main" onclick="openImageFull(window._productSlides[window._productSlideIndex])">
          <img id="wbMainImg" src="${uniqueImgs[0]}" alt="${escapeHtml(p.name)}"
               onerror="tryNextMain(this, ${p.id})">
        </div>
      </div>
      <div>
        <h1>${p.name}</h1>
        <div class="meta">${p.brand} · ${p.category} → ${p.subcategory} · ${t("article")} ${p.id}</div>
        <button class="btn-qr-product" onclick="showProductQr()">📱 ${t("show_qr")}</button>
        <div style="display:flex;align-items:baseline;gap:10px;margin:16px 0;flex-wrap:wrap;">
          <span class="price-big">${formatPrice(p.price)}</span>
          <span class="old-price-big">${formatPrice(oldPrice)}</span>
          <span class="discount-big">-${discount}%</span>
        </div>
        <h3 style="font-size:16px;font-weight:700;margin:16px 0 8px;">${t("description")}</h3>
        <p class="desc">${p.description}</p>
        <h3 style="font-size:16px;font-weight:700;margin:16px 0 8px;">${t("specs")}</h3>
        <div class="specs-table">
          <div class="specs-row">
            <div class="specs-label">${t("article")}</div>
            <div class="specs-value">${String(p.id).padStart(8, "0")} 
              <button class="specs-copy" onclick="copySpecs('${String(p.id).padStart(8, "0")}')" title="Скопировать">📋</button>
            </div>
          </div>
          <div class="specs-row">
            <div class="specs-label">${t("composition")}</div>
            <div class="specs-value">${p.material || "Не указан"}</div>
          </div>
          <div class="specs-row">
            <div class="specs-label">${t("season")}</div>
            <div class="specs-value">${p.season || "Круглогодичный"}</div>
          </div>
          <div class="specs-row">
            <div class="specs-label">${t("color")}</div>
            <div class="specs-value">${p.color || "—"}</div>
          </div>
          <div class="specs-row">
            <div class="specs-label">${t("brand")}</div>
            <div class="specs-value">${p.brand || "—"}</div>
          </div>
          <div class="specs-row">
            <div class="specs-label">${t("country")}</div>
            <div class="specs-value">${p.country || "Россия"}</div>
          </div>
          <div class="specs-row">
            <div class="specs-label">${t("in_stock")}</div>
            <div class="specs-value">${p.stock} шт.</div>
          </div>
        </div>

        <h3 style="font-size:16px;font-weight:700;margin:20px 0 8px;">Выберите размер</h3>
        <div class="size-selector" id="sizeSelector">
          ${p.sizes.map((s, i) =>
            `<button class="size-btn ${i === 0 ? "selected" : ""}"
                     onclick="selectSize(this, '${s}')">${s}</button>`).join("")}
        </div>

        <div style="display:flex;gap:12px;margin-top:16px;flex-wrap:wrap;">
          <button class="btn-size-picker" onclick="openSizeModal()">
            📏 ${t("size_picker")}
          </button>
        </div>

        <div style="display:flex;gap:12px;margin-top:12px;flex-wrap:wrap;">
          <button class="btn-main" onclick="addCurrentToCart()">${t("add_to_cart")}</button>
          <button class="btn-outline" onclick="addCurrentToCart(); location.href='cart.html';">${t("buy_1click")}</button>
          <button class="btn-outline fav-btn ${isFav ? 'active' : ''}"
                  onclick="toggleFavProduct(${p.id}, this)"
                  id="favBtnProduct">
            ${isFav ? '❤️ ' + t("in_favorites") : '🤍 ' + t("to_favorites")}
          </button>
        </div>
      </div>
    </div>

    <hr style="margin:30px 0;border:none;border-top:1px solid #f0f1f3;">
    <h3 class="page-title" style="font-size:20px;">${t("reviews")}</h3>
    <div id="reviewsList" style="margin:12px 0;"></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;">
      <select id="reviewRating" class="btn-secondary" style="width:130px;">
        <option value="5">★★★★★</option><option value="4">★★★★</option>
        <option value="3">★★★</option><option value="2">★★</option><option value="1">★</option>
      </select>
      <input type="text" id="reviewText" placeholder="${t("leave_review")}..."
             style="flex:1;min-width:200px;padding:11px 14px;border:1.5px solid #e5e6eb;border-radius:10px;">
      <button class="btn-primary" onclick="submitReview(${p.id})">Отправить</button>
    </div>

    <div id="similarProducts" style="display:none;margin-top:30px;"></div>
    <div id="recommendations" style="display:none;margin-top:30px;"></div>
    <div id="recentlyViewed" style="display:none;margin-top:30px;"></div>

    <div class="size-modal-overlay" id="sizeModalOverlay" onclick="closeSizeModal()"></div>
    <div class="size-modal" id="sizeModal">
      <button class="size-modal-close" onclick="closeSizeModal()">✕</button>
      <h2 class="size-modal-title">📏 ${t("size_picker")}</h2>
      <p class="size-modal-sub">Введите параметры фигуры — подберём размер автоматически</p>
      <div class="size-modal-row">
        <label>Рост, см</label>
        <input type="number" id="height" placeholder="170" min="130" max="220">
      </div>
      <div class="size-modal-row">
        <label>Обхват груди, см</label>
        <input type="number" id="chest" placeholder="88" min="60" max="160">
      </div>
      <div class="size-modal-row">
        <label>Обхват талии, см</label>
        <input type="number" id="waist" placeholder="70" min="45" max="150">
      </div>
      <div class="size-modal-row">
        <label>Обхват бёдер, см</label>
        <input type="number" id="hips" placeholder="96" min="60" max="170">
      </div>
      <div class="result-box" id="resultBox" style="display:none;">
        <div class="result-size" id="recSize"></div>
        <div class="result-prob" id="recProb"></div>
      </div>
      <div class="size-modal-actions">
        <button class="btn-main" onclick="runSizeRecommend()">Подобрать размер</button>
        <button class="btn-secondary" onclick="saveBodyToProfile()">Сохранить в профиль</button>
      </div>
    </div>

    <div class="image-full-overlay" id="imageFullOverlay" onclick="closeImageFull()"></div>
    <div class="image-full" id="imageFull">
      <button class="image-full-close" onclick="closeImageFull()">✕</button>
      <img id="imageFullImg" src="" alt="">
    </div>
  `;

  window.currentSize = p.sizes[0];
  const user = Store.getUser();
  if (user) {
    if (user.height) $("#height").value = user.height;
    if (user.chest)  $("#chest").value  = user.chest;
    if (user.waist)  $("#waist").value  = user.waist;
    if (user.hips)   $("#hips").value   = user.hips;
  }
  renderReviews(p.id);

  setTimeout(() => {
    renderBreadcrumbs(p);
    renderSimilarProducts(p);
    renderRecommendations();
    renderRecentlyViewed();
  }, 100);
}

function tryNextMain(imgEl, productId) {
  const p = Store.getProductById(productId);
  if (!p) return;
  const candidates = productImages(p);
  const current = imgEl.getAttribute("src") || "";
  const idx = candidates.indexOf(current);
  if (idx >= 0 && idx + 1 < candidates.length && sameBase(current, candidates[idx + 1])) {
    imgEl.src = candidates[idx + 1];
  } else {
    imgEl.onerror = null;
    imgEl.src = "https://via.placeholder.com/600x800?text=No+Photo";
  }
}

function tryNextThumb(imgEl, productId, baseIdx) {
  const p = Store.getProductById(productId);
  if (!p) return;
  const candidates = productImages(p);
  const current = imgEl.getAttribute("src") || "";
  const idx = candidates.indexOf(current);
  if (idx >= 0 && idx + 1 < candidates.length && sameBase(current, candidates[idx + 1])) {
    imgEl.src = candidates[idx + 1];
  } else {
    imgEl.onerror = null;
  }
}

function wbSwitch(index) {
  const bases = window._productBaseImgs || [];
  const all = window._productSlides || [];
  if (!bases.length) return;
  const base = bases[index];
  const startIdx = all.indexOf(base);
  window._productSlideIndex = startIdx >= 0 ? startIdx : 0;
  const main = document.getElementById("wbMainImg");
  if (main) {
    main.src = all[window._productSlideIndex];
    main.onerror = function() {
      const cur = window._productSlideIndex;
      if (cur + 1 < all.length && sameBase(all[cur], all[cur + 1])) {
        window._productSlideIndex = cur + 1;
        this.src = all[cur + 1];
      } else {
        this.onerror = null;
      }
    };
  }
  document.querySelectorAll(".wb-thumb").forEach((t, i) => {
    t.classList.toggle("active", i === index);
  });
}

function openImageFull(src) {
  const overlay = document.getElementById("imageFullOverlay");
  const modal = document.getElementById("imageFull");
  const img = document.getElementById("imageFullImg");
  if (!overlay || !modal || !img) return;
  img.src = src;
  overlay.classList.add("show");
  modal.classList.add("show");
}
function closeImageFull() {
  const overlay = document.getElementById("imageFullOverlay");
  const modal = document.getElementById("imageFull");
  if (overlay) overlay.classList.remove("show");
  if (modal) modal.classList.remove("show");
}

function copySpecs(text) {
  navigator.clipboard.writeText(text).then(() => {
    showToast("Артикул скопирован 📋");
  }).catch(() => {
    showToast("Не удалось скопировать");
  });
}

function selectSize(el, size) {
  document.querySelectorAll(".size-btn").forEach(b => b.classList.remove("selected"));
  el.classList.add("selected");
  window.currentSize = size;
}

function openSizeModal() {
  document.getElementById("sizeModal").classList.add("show");
  document.getElementById("sizeModalOverlay").classList.add("show");
}

function closeSizeModal() {
  const m = document.getElementById("sizeModal");
  const o = document.getElementById("sizeModalOverlay");
  if (m) m.classList.remove("show");
  if (o) o.classList.remove("show");
}

function addCurrentToCart() {
  const p = Store.getProductById(parseInt(getQuery("id")) || 1);
  if (!p) return;
  const size = window.currentSize || p.sizes[0];
  Store.addToCart(p.id, size, 1);
  showToast(`«${p.name}» (${size}) ${t("add_to_cart").toLowerCase()}`);
}

function runSizeRecommend() {
  const p = Store.getProductById(parseInt(getQuery("id")) || 1);
  const params = {
    height: $("#height").value ? parseFloat($("#height").value) : null,
    chest:  $("#chest").value  ? parseFloat($("#chest").value)  : null,
    waist:  $("#waist").value  ? parseFloat($("#waist").value)  : null,
    hips:   $("#hips").value   ? parseFloat($("#hips").value)   : null
  };
  const r = analyzeSize(p, params);
  const box = $("#resultBox");
  box.style.display = "block";
  if (r.error) {
    box.style.background = "#fdecea";
    box.style.borderLeftColor = "#e74c3c";
    $("#recSize").textContent = "❌ " + r.error;
    $("#recSize").style.color = "#c0392b";
    $("#recProb").textContent = "";
    return;
  }
  box.style.background = r.exact ? "#e8f5e9" : "#fef5e7";
  box.style.borderLeftColor = r.exact ? "#27ae60" : "#f39c12";
  $("#recSize").style.color = r.exact ? "#1b5e20" : "#b9770e";
  $("#recSize").textContent = "✅ Рекомендуемый размер: " + r.size;
  $("#recProb").textContent = "Точность: " + r.accuracy + "%" +
    (r.exact ? " (точное попадание)" : " (ближайший по параметрам)");
  if (r.top && r.top.length > 1) {
    $("#recProb").textContent += " · Альтернативы: " + r.top.slice(1).map(t => t.size).join(", ");
  }
  if (p.sizes.includes(r.size)) {
    window.currentSize = r.size;
    document.querySelectorAll(".size-btn").forEach(b => {
      b.classList.toggle("selected", b.textContent === r.size);
    });
  }
}

function saveBodyToProfile() {
  if (!Store.isLoggedIn()) { alert("Войдите в аккаунт"); return; }
  const h = parseFloat($("#height").value);
  const c = parseFloat($("#chest").value);
  const w = parseFloat($("#waist").value);
  const hp = parseFloat($("#hips").value);
  if (isNaN(h) || isNaN(c) || isNaN(w) || isNaN(hp)) { alert("Заполните все 4 параметра"); return; }
  Store.updateUser({ height: h, chest: c, waist: w, hips: hp });
  showToast("Параметры сохранены в профиль");
}

function submitReview(productId) {
  const text = $("#reviewText").value.trim();
  if (!text) { alert("Введите текст отзыва"); return; }
  const user = Store.getUser();
  const reviews = Store.get("reviews", []);
  reviews.unshift({ productId, author: user ? user.name : "Гость",
    rating: parseInt($("#reviewRating").value), text, date: new Date().toLocaleDateString("ru-RU") });
  Store.set("reviews", reviews);
  $("#reviewText").value = "";
  renderReviews(productId);
  showToast("Спасибо за отзыв!");
}

function renderReviews(productId) {
  const list = Store.get("reviews", []).filter(r => r.productId === productId);
  const box = $("#reviewsList");
  if (!box) return;
  if (list.length === 0) { box.innerHTML = `<p style="color:#8b8d94;font-size:14px;">Отзывов пока нет. Будьте первым!</p>`; return; }
  box.innerHTML = list.map(r => `
    <div style="border-bottom:1px solid #f0f1f3;padding:12px 0;">
      <b>${escapeHtml(r.author)}</b>
      <span style="color:#f39c12;">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</span>
      <span style="color:#8b8d94;font-size:12px;float:right;">${r.date}</span>
      <p style="font-size:14px;margin-top:4px;">${escapeHtml(r.text)}</p>
    </div>
  `).join("");
}

// ===== КОРЗИНА =====
function renderCart() {
  const cart = Store.getCart();
  const itemsBox = $("#cartItems");
  const summaryBox = $("#cartSummary");
  if (!itemsBox) return;

  if (cart.length === 0) {
    itemsBox.innerHTML = `<div class="empty-state">
      <div class="emoji">🛒</div><h3>${t("empty_cart")}</h3>
      <p>Добавьте товары из каталога</p>
      <a href="index.html" class="btn-primary" style="margin-top:14px;">${t("to_catalog")}</a>
    </div>`;
    if (summaryBox) summaryBox.style.display = "none";
    return;
  }
  if (summaryBox) summaryBox.style.display = "block";

  itemsBox.innerHTML = cart.map((item, idx) => `
    <div class="cart-item" style="animation-delay:${idx * 0.05}s">
      <div>
        <div class="title">${item.name}</div>
        <div class="size-label">${t("size")}: ${item.size}</div>
      </div>
      <div class="price-each">${formatPrice(item.price)}</div>
      <input class="qty-input" type="number" min="1" value="${item.qty}"
             onchange="changeQty(${item.productId},'${item.size}',this.value)">
      <div class="price-total">${formatPrice(item.price * item.qty)}</div>
      <button class="remove" onclick="removeFromCart(${item.productId},'${item.size}')">✕</button>
    </div>
  `).join("");

  const total = Store.cartTotal();
  summaryBox.innerHTML = `
    <h3>Ваш заказ</h3>
    <div class="row"><span>Товаров:</span><span>${Store.cartCount()} шт.</span></div>
    <div class="row"><span>Доставка:</span><span>Бесплатно</span></div>
    <div class="promo-row">
      <input type="text" id="promoInput" placeholder="${t('promo')}">
      <button onclick="applyPromoCode()">${t("apply")}</button>
    </div>
    <div class="row total"><span>${t("total")}:</span><span id="cartTotal">${formatPrice(total)}</span></div>
    <button class="btn-checkout" onclick="location.href='checkout.html'">${t("checkout")}</button>
  `;
}

function changeQty(p, s, q) { Store.updateQty(p, s, parseInt(q)); renderCart(); }
function removeFromCart(p, s) { Store.removeFromCart(p, s); renderCart(); }

function applyPromoCode() {
  const code = $("#promoInput").value.trim();
  if (!code) return;
  const r = Store.applyPromo(code, Store.cartTotal());
  if (r.error) { alert(r.error); return; }
  $("#cartTotal").textContent = formatPrice(r.newTotal);
  showToast(`Промокод применён: −${Math.round(r.discount * 100)}%`);
}

// ===== ИЗБРАННОЕ =====
function toggleFav(productId, el) {
  const isFav = Store.toggleFavorite(productId);
  el.classList.toggle("active", isFav);
  el.textContent = isFav ? "❤️" : "🤍";
  showToast(isFav ? "❤️" : "🤍");
}

function toggleFavProduct(productId, btn) {
  const isFav = Store.toggleFavorite(productId);
  btn.classList.toggle("active", isFav);
  btn.innerHTML = isFav ? "❤️ " + t("in_favorites") : "🤍 " + t("to_favorites");
  showToast(isFav ? "❤️" : "🤍");
}

function renderFavorites() {
  const container = document.getElementById("favoritesGrid");
  if (!container) return;

  const favIds = Store.getFavorites();
  const allProducts = Store.getProducts();
  const products = favIds.map(id => allProducts.find(p => p.id === id)).filter(Boolean);

  if (products.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <div class="emoji">💔</div>
        <h3>В избранном пока пусто</h3>
        <p>Нажмите ❤️ на карточке товара, чтобы добавить его сюда</p>
        <a href="index.html" class="btn-primary" style="margin-top:14px;">${t("to_catalog")}</a>
      </div>
    `;
    return;
  }

  container.innerHTML = products.map((p, idx) => {
    const img = productImages(p)[0];
    return `
      <div class="product-card" style="animation-delay:${idx * 0.05}s">
        <div class="fav active" onclick="removeFromFav(${p.id}, this)">❤️</div>
        <div class="photo" onclick="location.href='product.html?id=${p.id}'" style="cursor:pointer;">
          <img src="${img}" alt="${escapeHtml(p.name)}" loading="lazy"
               onerror="tryNextImage(this, ${p.id})">
        </div>
        <div class="info">
          <div class="price-row"><span class="price">${formatPrice(p.price)}</span></div>
          <div class="name" onclick="location.href='product.html?id=${p.id}'" style="cursor:pointer;">
            ${p.name}
          </div>
          <div class="brand">${p.brand}</div>
          <div class="rating">⭐ ${(4 + (p.id % 10) / 10).toFixed(1)} · ${p.stock} шт.</div>
          <button class="btn-cart" onclick="quickAdd(${p.id});">${t("add_to_cart")}</button>
        </div>
      </div>
    `;
  }).join("");
}

function removeFromFav(productId, el) {
  Store.removeFavorite(productId);
  const card = el.closest(".product-card");
  if (card) {
    card.style.transition = "all 0.3s";
    card.style.opacity = "0";
    card.style.transform = "scale(0.9)";
    setTimeout(() => renderFavorites(), 300);
  }
  showToast("🤍");
}
// ===== CHECKOUT =====
function renderCheckout() {
  const cart = Store.getCart();
  if (cart.length === 0) {
    $("#checkoutContent").innerHTML = `<div class="empty-state">
      <div class="emoji">🛒</div><h3>${t("empty_cart")}</h3>
      <a href="index.html" class="btn-primary">${t("to_catalog")}</a></div>`;
    return;
  }
  $("#checkoutTotal").textContent = formatPrice(Store.cartTotal());
  const user = Store.getUser();
  if (user) {
    if (user.name)  $("#nameField").value  = user.name;
    if (user.email) $("#emailField").value = user.email;
    if (user.phone) $("#phoneField").value = user.phone;
  }
}

let pendingOrder = null;

function confirmOrder() {
  if (!Store.isLoggedIn()) { alert("Войдите в аккаунт"); location.href = "login.html"; return; }
  const cart = Store.getCart();
  if (cart.length === 0) { alert("Корзина пуста"); return; }

  const delivery = document.querySelector('input[name="delivery"]:checked').value;
  const payment  = document.querySelector('input[name="payment"]:checked').value;
  const address  = $("#addressField").value.trim();
  const name     = $("#nameField").value.trim();
  const phone    = $("#phoneField").value.trim();
  const email    = $("#emailField").value.trim();

  if (!name || !phone || !email) { alert("Заполните контактные данные"); return; }
  if (delivery !== "Самовывоз" && !address) { alert("Введите адрес"); return; }

  const order = {
    id: Date.now(), date: new Date().toLocaleString("ru-RU"),
    items: cart, total: Store.cartTotal(),
    delivery, payment, address, name, phone, email,
    status: "НОВЫЙ", track: generateTrackNumber()
  };

  if (payment === "QR") { pendingOrder = order; showQrPayment(order); return; }
  if (payment === "Карта") { pendingOrder = order; showCardPayment(order); return; }

  Store.saveOrder(order);
  Store.clearCart();
  alert(`Заказ №${order.id.toString().slice(-6)} оформлен!\nСумма: ${formatPrice(order.total)}\nТрек-номер: ${order.track}`);
  sendNotification("✅ Заказ оформлен!", `№${order.id.toString().slice(-6)} — ${formatPrice(order.total)}`);
  location.href = "profile.html";
}

// ===== ОПЛАТА КАРТОЙ =====
function showCardPayment(order) {
  const modal = document.getElementById("cardModal");
  const overlay = document.getElementById("cardOverlay");
  const amount = document.getElementById("cardAmount");
  if (!modal || !overlay || !amount) { alert("Ошибка"); return; }
  amount.textContent = formatPrice(order.total);
  ["cardNumber","cardExpiry","cardCvv","cardHolder"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  const cardNumber = document.getElementById("cardNumber");
  if (cardNumber) {
    cardNumber.oninput = function() {
      let v = this.value.replace(/\D/g, "").substring(0, 16);
      v = v.replace(/(\d{4})(?=\d)/g, "$1 ");
      this.value = v;
    };
  }
  const cardExpiry = document.getElementById("cardExpiry");
  if (cardExpiry) {
    cardExpiry.oninput = function() {
      let v = this.value.replace(/\D/g, "").substring(0, 4);
      if (v.length >= 3) v = v.substring(0, 2) + "/" + v.substring(2);
      this.value = v;
    };
  }
  overlay.classList.add("show");
  modal.classList.add("show");
}

function confirmCardPaid() {
  const number = $("#cardNumber").value.replace(/\s/g, "");
  const expiry = $("#cardExpiry").value;
  const cvv = $("#cardCvv").value;
  const holder = $("#cardHolder").value.trim();

  if (number.length !== 16) { alert("Введите 16 цифр"); return; }
  if (expiry.length !== 5) { alert("Срок: ММ/ГГ"); return; }
  if (cvv.length !== 3) { alert("CVV: 3 цифры"); return; }
  if (!holder) { alert("Имя держателя"); return; }
  if (!pendingOrder) { alert("Нет активного заказа"); return; }

  pendingOrder.status = "ОПЛАЧЕН";
  pendingOrder.payment = "Карта онлайн";
  Store.saveOrder(pendingOrder);
  Store.clearCart();

  document.getElementById("cardModal").classList.remove("show");
  document.getElementById("cardOverlay").classList.remove("show");

  const orderNum = pendingOrder.id.toString().slice(-6);
  const orderTotal = pendingOrder.total;
  const orderTrack = pendingOrder.track;
  pendingOrder = null;

  alert(`✅ Заказ №${orderNum} оплачен картой!\nСумма: ${formatPrice(orderTotal)}\nТрек: ${orderTrack}`);
  sendNotification("✅ Заказ оплачен картой!", `№${orderNum} — ${formatPrice(orderTotal)}`);
  location.href = "profile.html";
}

function cancelCardPayment() {
  pendingOrder = null;
  const m = document.getElementById("cardModal");
  const o = document.getElementById("cardOverlay");
  if (m) m.classList.remove("show");
  if (o) o.classList.remove("show");
  showToast("Оплата отменена");
}

// ===== ОПЛАТА QR =====
function showQrPayment(order) {
  const modal = document.getElementById("qrModal");
  const overlay = document.getElementById("qrOverlay");
  const amount = document.getElementById("qrAmount");
  const img = document.getElementById("qrImage");
  if (!modal || !img) { alert("Ошибка QR"); return; }
  amount.textContent = formatPrice(order.total);
  const payload = "https://stylefit.ru/pay?order=" + order.id + "&sum=" + order.total + "&ts=" + Date.now();
  img.src = "https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=0&data=" + encodeURIComponent(payload);
  overlay.classList.add("show");
  modal.classList.add("show");
}

function confirmQrPaid() {
  if (!pendingOrder) { alert("Нет активного заказа"); return; }
  pendingOrder.status = "ОПЛАЧЕН";
  pendingOrder.payment = "СБП QR";
  pendingOrder.track = generateTrackNumber();
  Store.saveOrder(pendingOrder);
  Store.clearCart();

  document.getElementById("qrModal").classList.remove("show");
  document.getElementById("qrOverlay").classList.remove("show");

  const orderNum = pendingOrder.id.toString().slice(-6);
  const orderTotal = pendingOrder.total;
  const orderTrack = pendingOrder.track;
  pendingOrder = null;

  alert(`✅ Заказ №${orderNum} оплачен!\nСумма: ${formatPrice(orderTotal)}\nТрек: ${orderTrack}`);
  sendNotification("✅ Заказ оплачен по QR!", `№${orderNum} — ${formatPrice(orderTotal)}`);
  location.href = "profile.html";
}

function cancelQrPayment() {
  pendingOrder = null;
  const m = document.getElementById("qrModal");
  const o = document.getElementById("qrOverlay");
  if (m) m.classList.remove("show");
  if (o) o.classList.remove("show");
  showToast("Оплата отменена");
}

// ===== ПРОФИЛЬ =====
function renderProfile() {
  const user = Store.getUser();
  if (!user) { location.href = "login.html"; return; }
  if ($("#profileName"))   $("#profileName").value   = user.name || "";
  if ($("#profileEmail"))  $("#profileEmail").value  = user.email || "";
  if ($("#profilePhone"))  $("#profilePhone").value  = user.phone || "";
  if ($("#profileHeight")) $("#profileHeight").value = user.height || "";
  if ($("#profileChest"))  $("#profileChest").value  = user.chest || "";
  if ($("#profileWaist"))  $("#profileWaist").value  = user.waist || "";
  if ($("#profileHips"))   $("#profileHips").value   = user.hips || "";

  const orders = Store.getOrders().filter(o => o.email === user.email);
  const tbody = $("#ordersBody");
  if (tbody) {
    if (orders.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:#8b8d94;padding:20px;">Заказов пока нет</td></tr>`;
    } else {
      tbody.innerHTML = orders.map(o => `
        <tr><td>${o.id.toString().slice(-6)}</td><td>${o.date}</td>
        <td>${o.status}</td><td>${formatPrice(o.total)}</td>
        <td><b>${o.track || "—"}</b></td></tr>`).join("");
    }
  }
}

function saveProfile() {
  const name = $("#profileName").value.trim();
  const phone = $("#profilePhone").value.trim();
  const h = parseFloat($("#profileHeight").value);
  const c = parseFloat($("#profileChest").value);
  const w = parseFloat($("#profileWaist").value);
  const hp = parseFloat($("#profileHips").value);

  if (name.length < 2) { alert("Имя: минимум 2 символа"); return; }
  if (phone && !isValidPhone(phone)) { alert("Некорректный телефон"); return; }
  if (!isNaN(h) && (h < 130 || h > 220)) { alert("Рост 130–220"); return; }
  if (!isNaN(c) && (c < 60  || c > 160)) { alert("Грудь 60–160"); return; }
  if (!isNaN(w) && (w < 45  || w > 150)) { alert("Талия 45–150"); return; }
  if (!isNaN(hp) && (hp < 60 || hp > 170)) { alert("Бёдра 60–170"); return; }

  Store.updateUser({ name, phone,
    height: isNaN(h) ? null : h, chest: isNaN(c) ? null : c,
    waist: isNaN(w) ? null : w, hips: isNaN(hp) ? null : hp });
  showToast("Профиль сохранён");
}

// ===== АВТОРИЗАЦИЯ =====
function doLogin() {
  const email = $("#loginEmail").value.trim();
  const pass  = $("#loginPass").value;
  if (!email || !pass) { alert("Заполните поля"); return; }
  if (!isValidEmail(email)) { alert("Некорректный email"); return; }
  const u = Store.login(email, pass);
  if (!u) { alert("Неверный email или пароль"); return; }
  location.href = "index.html";
}

function doRegister() {
  const name  = $("#regName").value.trim();
  const email = $("#regEmail").value.trim();
  const phone = $("#regPhone").value.trim();
  const pass  = $("#regPass").value;
  const pass2 = $("#regPass2").value;
  const errors = [];

  if (!name) errors.push("Введите имя");
  else if (!isValidName(name)) errors.push("Имя: только буквы, минимум 2");
  if (!email) errors.push("Введите email");
  else if (!isValidEmail(email)) errors.push("Некорректный email");
  if (!phone) errors.push("Введите телефон");
  else if (!isValidPhone(phone)) errors.push("Телефон: 10–15 цифр");
  if (!pass) errors.push("Введите пароль");
  else if (pass.length < 6) errors.push("Пароль: минимум 6 символов");
  else if (!/[A-Za-zА-Яа-я]/.test(pass)) errors.push("Пароль должен содержать букву");
  else if (!/\d/.test(pass)) errors.push("Пароль должен содержать цифру");
  if (pass !== pass2) errors.push("Пароли не совпадают");
  if (!$("#regAgree").checked) errors.push("Согласитесь с обработкой данных");

  if (errors.length) { alert("Исправьте:\n\n• " + errors.join("\n• ")); return; }
  const r = Store.register(email, pass, name, phone);
  if (r.error) { alert(r.error); return; }
  location.href = "index.html";
}

// ===== АДМИН =====
function renderAdmin() {
  const u = Store.getUser();
  if (!u || u.role !== "ADMIN") { location.href = "admin-login.html"; return; }

  const products = Store.getProducts();
  const tbody = $("#adminProductsBody");
  if (tbody) {
    tbody.innerHTML = products.map(p => {
      const img = productImages(p)[0];
      return `
        <tr>
          <td>${p.id}</td>
          <td><img src="${img}" style="width:40px;height:40px;object-fit:cover;border-radius:6px;vertical-align:middle;margin-right:8px;"
                   onerror="tryNextImage(this, ${p.id})"> ${p.name}</td>
          <td>${p.category}</td>
          <td>${p.subcategory}</td>
          <td>${formatPrice(p.price)}</td>
          <td>${p.stock}</td>
          <td>
            <button class="btn-secondary" style="padding:4px 10px;font-size:12px;"
                    onclick="editProduct(${p.id})">✎</button>
            <button class="btn-secondary" style="padding:4px 10px;font-size:12px;color:#e74c3c;border-color:#e74c3c;"
                    onclick="deleteProduct(${p.id})">🗑</button>
          </td>
        </tr>
      `;
    }).join("");
  }

  const ordersBody = $("#adminOrdersBody");
  if (ordersBody) {
    const orders = Store.getOrders();
    if (orders.length === 0) {
      ordersBody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:#8b8d94;padding:20px;">Заказов пока нет</td></tr>`;
    } else {
      ordersBody.innerHTML = orders.map(o => `
        <tr><td>${o.id.toString().slice(-6)}</td><td>${escapeHtml(o.name)}</td>
        <td>${o.date}</td><td>${formatPrice(o.total)}</td>
        <td>${o.status}</td><td>${o.delivery}</td>
        <td><b>${o.track || "—"}</b></td></tr>`).join("");
    }
    const total = orders.reduce((s,o) => s + o.total, 0);
    const count = orders.length;
    if ($("#statTotal")) $("#statTotal").textContent = formatPrice(total);
    if ($("#statCount")) $("#statCount").textContent = count;
    if ($("#statAvg"))   $("#statAvg").textContent   = formatPrice(count ? total/count : 0);
  }

  if (typeof renderAdminCharts === "function") {
    setTimeout(() => renderAdminCharts(), 300);
  }
}

// ===== МОДАЛКА ТОВАРА =====
function openProductModal(productId) {
  const modal = document.getElementById("productModal");
  const overlay = document.getElementById("productModalOverlay");
  const title = document.getElementById("productModalTitle");
  if (!modal) return;

  const categories = Object.keys(CATEGORIES);
  const subSelect = document.getElementById("pm_subcategory");
  const catSelect = document.getElementById("pm_category");
  catSelect.innerHTML = categories.map(c => `<option>${c}</option>`).join("");

  function refreshSubs() {
    const cat = catSelect.value;
    const subs = CATEGORIES[cat] || [];
    subSelect.innerHTML = subs.map(s => `<option>${s}</option>`).join("");
  }
  catSelect.onchange = refreshSubs;

  if (productId) {
    const p = Store.getProductById(productId);
    if (!p) return;
    title.textContent = "Редактировать товар";
    document.getElementById("pm_id").value = p.id;
    document.getElementById("pm_name").value = p.name;
    document.getElementById("pm_price").value = p.price;
    document.getElementById("pm_stock").value = p.stock;
    document.getElementById("pm_brand").value = p.brand || "";
    document.getElementById("pm_color").value = p.color || "";
    document.getElementById("pm_material").value = p.material || "";
    document.getElementById("pm_description").value = p.description || "";
    document.getElementById("pm_sizes").value = (p.sizes || []).join(", ");
    const imgs = p.images || [];
    document.getElementById("pm_image1").value = imgs[0] || "";
    document.getElementById("pm_image2").value = imgs[1] || "";
    catSelect.value = p.category;
    refreshSubs();
    subSelect.value = p.subcategory;
  } else {
    title.textContent = "Добавить товар";
    document.getElementById("pm_id").value = "";
    document.getElementById("pm_name").value = "";
    document.getElementById("pm_price").value = "";
    document.getElementById("pm_stock").value = "";
    document.getElementById("pm_brand").value = "";
    document.getElementById("pm_color").value = "";
    document.getElementById("pm_material").value = "";
    document.getElementById("pm_description").value = "";
    document.getElementById("pm_sizes").value = "S, M, L, XL";
    document.getElementById("pm_image1").value = "";
    document.getElementById("pm_image2").value = "";
    refreshSubs();
  }
  modal.classList.add("show");
  overlay.classList.add("show");
}

function closeProductModal() {
  const m = document.getElementById("productModal");
  const o = document.getElementById("productModalOverlay");
  if (m) m.classList.remove("show");
  if (o) o.classList.remove("show");
}

function editProduct(id) { openProductModal(id); }

function deleteProduct(id) {
  const p = Store.getProductById(id);
  if (!p) return;
  if (!confirm(`Удалить товар «${p.name}»?`)) return;
  Store.deleteProduct(id);
  renderAdmin();
  showToast("Товар удалён");
}

function saveProductFromModal() {
  const id = document.getElementById("pm_id").value;
  const name = document.getElementById("pm_name").value.trim();
  const price = parseFloat(document.getElementById("pm_price").value);
  const stock = parseInt(document.getElementById("pm_stock").value);
  const brand = document.getElementById("pm_brand").value.trim();
  const color = document.getElementById("pm_color").value.trim();
  const material = document.getElementById("pm_material").value.trim();
  const description = document.getElementById("pm_description").value.trim();
  const category = document.getElementById("pm_category").value;
  const subcategory = document.getElementById("pm_subcategory").value;
  const sizesRaw = document.getElementById("pm_sizes").value.trim();
  const img1 = document.getElementById("pm_image1").value.trim();
  const img2 = document.getElementById("pm_image2").value.trim();

  if (!name) { alert("Введите название"); return; }
  if (isNaN(price) || price <= 0) { alert("Некорректная цена"); return; }
  if (isNaN(stock) || stock < 0) { alert("Некорректный остаток"); return; }
  if (!img1) { alert("Укажите первое фото"); return; }

  const sizes = sizesRaw.split(",").map(s => s.trim()).filter(Boolean);
  if (sizes.length === 0) { alert("Укажите размеры"); return; }

  const template = (category === "Мужчинам") ? SIZE_CHART_MEN :
                   (category === "Женщинам") ? SIZE_CHART_WOMEN : null;
  const sizeChart = {};
  for (const s of sizes) {
    sizeChart[s] = template && template[s] ? template[s]
      : { chest:[0,999], waist:[0,999], hips:[0,999], height:[0,999] };
  }
  const images = img2 ? [img1, img2] : [img1];

  const product = {
    id: id ? parseInt(id) : null,
    name, price, stock, brand, color, material, images,
    description, category, subcategory, sizes, sizeChart
  };

  if (id) { Store.updateProduct(product); showToast("Товар обновлён"); }
  else    { Store.addProduct(product);    showToast("Товар добавлен"); }

  closeProductModal();
  renderAdmin();
}

function showTab(name, el) {
  document.querySelectorAll(".tabs a").forEach(a => a.classList.remove("active"));
  el.classList.add("active");
  ["personal","orders","productsTab","ordersTab"].forEach(id => {
    const e = document.getElementById(id); if (e) e.style.display = "none";
  });
  const t2 = document.getElementById(name); if (t2) t2.style.display = "block";
}

function showToast(msg) {
  let t2 = document.getElementById("toast");
  if (!t2) {
    t2 = document.createElement("div");
    t2.id = "toast";
    t2.className = "toast";
    document.body.appendChild(t2);
  }
  t2.textContent = msg;
  t2.classList.add("show");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t2.classList.remove("show"), 2500);
}

// ===== ИНИЦИАЛИЗАЦИЯ =====
document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;
  renderHeader(page);
  renderFooter(page);

  if (typeof renderChatWidget === "function") renderChatWidget();
  if (typeof renderLangSwitcher === "function") renderLangSwitcher();
  if (typeof renderBackToTop === "function") renderBackToTop();
  if (typeof requestNotificationPermission === "function") requestNotificationPermission();

  if ($("#categorySelect")) $("#categorySelect").innerHTML = CATEGORY_LIST.map(c => `<option>${c}</option>`).join("");
  if ($("#colorSelect")) $("#colorSelect").innerHTML = COLOR_LIST.map(c => `<option>${c}</option>`).join("");

  const q = getQuery("q");
  const cat = getQuery("cat");
  const sub = getQuery("sub");

  if (q && $("#searchInput")) $("#searchInput").value = q;

  if (cat && $("#categorySelect")) {
    $("#categorySelect").value = cat;
    onCategoryChange();
    if (sub && $("#subcategorySelect")) $("#subcategorySelect").value = sub;
  } else if ($("#subcategorySelect")) {
    $("#subcategorySelect").innerHTML = SUBCATEGORY_LIST.map(s => `<option>${s}</option>`).join("");
  }

  switch (page) {
    case "catalog":   renderCatalog();   break;
    case "product":   renderProduct();   break;
    case "cart":      renderCart();      break;
    case "checkout":  renderCheckout();  break;
    case "profile":   renderProfile();   break;
    case "admin":     renderAdmin();     break;
    case "favorites": renderFavorites(); break;
  }
});
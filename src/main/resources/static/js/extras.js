// ============================================================
//  ДОПОЛНИТЕЛЬНЫЕ ФУНКЦИИ
//  2. Недавно просмотренные
//  4. Похожие товары
//  5. Хлебные крошки
//  7. Кнопка "Наверх"
//  20. Push-уведомления
//  22. QR-код на товар
//  23. Рекомендации "Вам может понравиться"
// ============================================================

// ===== 2. НЕДАВНО ПРОСМОТРЕННЫЕ =====
function trackProductView(productId) {
  let viewed = JSON.parse(localStorage.getItem("stylefit_viewed") || "[]");
  viewed = viewed.filter(id => id !== productId);
  viewed.unshift(productId);
  viewed = viewed.slice(0, 10);
  localStorage.setItem("stylefit_viewed", JSON.stringify(viewed));
}

function renderRecentlyViewed() {
  const box = document.getElementById("recentlyViewed");
  if (!box) return;

  const viewed = JSON.parse(localStorage.getItem("stylefit_viewed") || "[]");
  const allProducts = Store.getProducts();

  // Убираем текущий товар из списка (если он первый)
  const currentId = parseInt(getQuery("id")) || 0;
  const ids = viewed.filter(id => id !== currentId).slice(0, 4);

  if (ids.length === 0) { box.style.display = "none"; return; }

  const products = ids.map(id => allProducts.find(p => p.id === id)).filter(Boolean);
  if (products.length === 0) { box.style.display = "none"; return; }

  box.style.display = "block";
  box.innerHTML = `
    <h3 class="extras-title">🕓 ${t("recently_viewed")}</h3>
    <div class="extras-grid">
      ${products.map(p => renderMiniCard(p)).join("")}
    </div>
  `;
}

// ===== 4. ПОХОЖИЕ ТОВАРЫ =====
function renderSimilarProducts(product) {
  const box = document.getElementById("similarProducts");
  if (!box || !product) return;

  const allProducts = Store.getProducts();
  const similar = allProducts
    .filter(p => p.id !== product.id && p.category === product.category)
    .slice(0, 4);

  if (similar.length === 0) { box.style.display = "none"; return; }

  box.style.display = "block";
  box.innerHTML = `
    <h3 class="extras-title">🎯 ${t("similar")}</h3>
    <div class="extras-grid">
      ${similar.map(p => renderMiniCard(p)).join("")}
    </div>
  `;
}

// ===== 23. РЕКОМЕНДАЦИИ "ВАМ МОЖЕТ ПОНРАВИТЬСЯ" =====
function renderRecommendations() {
  const box = document.getElementById("recommendations");
  if (!box) return;

  const allProducts = Store.getProducts();
  const viewed = JSON.parse(localStorage.getItem("stylefit_viewed") || "[]");

  let recommended = [];

  if (viewed.length > 0) {
    // Берём категорию самого последнего просмотренного товара
    const lastViewed = allProducts.find(p => p.id === viewed[0]);
    if (lastViewed) {
      recommended = allProducts
        .filter(p => p.id !== lastViewed.id
                  && p.category === lastViewed.category
                  && !viewed.includes(p.id))
        .slice(0, 4);
    }
  }

  // Если не хватает — добавляем популярные
  if (recommended.length < 4) {
    const popular = allProducts.filter(p => p.stock > 10 && !recommended.includes(p))
                               .slice(0, 4 - recommended.length);
    recommended.push(...popular);
  }

  if (recommended.length === 0) { box.style.display = "none"; return; }

  box.style.display = "block";
  box.innerHTML = `
    <h3 class="extras-title">✨ ${t("may_like")}</h3>
    <div class="extras-grid">
      ${recommended.map(p => renderMiniCard(p)).join("")}
    </div>
  `;
}

// ===== 5. ХЛЕБНЫЕ КРОШКИ =====
function renderBreadcrumbs(product) {
  const box = document.getElementById("breadcrumbs");
  if (!box) return;

  const cat = product.category;
  const sub = product.subcategory;

  box.innerHTML = `
    <a href="index.html" class="bc-link">🏠 ${t("home")}</a>
    <span class="bc-sep">/</span>
    <a href="index.html?cat=${encodeURIComponent(cat)}" class="bc-link">${cat}</a>
    <span class="bc-sep">/</span>
    <a href="index.html?cat=${encodeURIComponent(cat)}&sub=${encodeURIComponent(sub)}" class="bc-link">${sub}</a>
    <span class="bc-sep">/</span>
    <span class="bc-current">${product.name}</span>
  `;
}

// ===== 7. КНОПКА "НАВЕРХ" =====
function renderBackToTop() {
  if (document.getElementById("backToTop")) return;

  document.body.insertAdjacentHTML("beforeend", `
    <button class="back-to-top" id="backToTop" onclick="scrollToTop()" title="${t('back_to_top')}">
      ⬆
    </button>
  `);

  const btn = document.getElementById("backToTop");
  window.addEventListener("scroll", () => {
    if (window.scrollY > 300) {
      btn.classList.add("visible");
    } else {
      btn.classList.remove("visible");
    }
  });
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ===== 20. PUSH-УВЕДОМЛЕНИЯ =====
function requestNotificationPermission() {
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission();
  }
}

function sendNotification(title, body) {
  if (!("Notification" in window)) return;
  if (Notification.permission === "granted") {
    new Notification(title, {
      body: body,
      icon: "data:image/svg+xml;utf8," + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64">' +
        '<rect width="64" height="64" rx="12" fill="#6366f1"/>' +
        '<text x="32" y="42" text-anchor="middle" font-size="32" fill="white" font-family="Arial" font-weight="bold">S</text>' +
        '</svg>'
      )
    });
  }
}

// ===== 22. QR-КОД НА ТОВАР =====
function showProductQr() {
  const id = parseInt(getQuery("id")) || 1;
  const p = Store.getProductById(id);
  if (!p) return;

  const url = location.origin + location.pathname + "?id=" + id;
  const qrUrl = "https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=0&data=" + encodeURIComponent(url);

  const modal = document.getElementById("qrProductModal");
  if (!modal) {
    document.body.insertAdjacentHTML("beforeend", `
      <div class="qr-product-overlay" id="qrProductOverlay" onclick="closeProductQr()"></div>
      <div class="qr-product-modal" id="qrProductModal">
        <button class="qr-product-close" onclick="closeProductQr()">✕</button>
        <h3>📱 ${t("show_qr")}</h3>
        <p class="qr-product-name">${p.name}</p>
        <img src="${qrUrl}" alt="QR" class="qr-product-img">
        <p class="qr-product-hint">Наведите камеру телефона, чтобы открыть карточку товара</p>
      </div>
    `);
  } else {
    const img = modal.querySelector(".qr-product-img");
    if (img) img.src = qrUrl;
    const nameEl = modal.querySelector(".qr-product-name");
    if (nameEl) nameEl.textContent = p.name;
  }

  setTimeout(() => {
    document.getElementById("qrProductOverlay").classList.add("show");
    document.getElementById("qrProductModal").classList.add("show");
  }, 10);
}

function closeProductQr() {
  const o = document.getElementById("qrProductOverlay");
  const m = document.getElementById("qrProductModal");
  if (o) o.classList.remove("show");
  if (m) m.classList.remove("show");
}

// ===== ВСПОМОГАТЕЛЬНАЯ ФУНКЦИЯ — МИНИ-КАРТОЧКА =====
function renderMiniCard(p) {
  const img = productImages(p)[0];
  return `
    <div class="mini-card" onclick="location.href='product.html?id=${p.id}'">
      <div class="mini-photo">
        <img src="${img}" alt="${escapeHtml(p.name)}" loading="lazy"
             onerror="tryNextImage(this, ${p.id})">
      </div>
      <div class="mini-info">
        <div class="mini-name">${p.name}</div>
        <div class="mini-price">${formatPrice(p.price)}</div>
      </div>
    </div>
  `;
}
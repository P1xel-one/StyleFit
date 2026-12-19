// ===== ПЕРЕВОДЫ RU / EN =====
const TRANSLATIONS = {
  ru: {
    catalog: "Каталог",
    cart: "Корзина",
    profile: "Профиль",
    favorites: "Избранное",
    admin: "Админ",
    login: "Войти",
    logout: "Выйти",
    guest: "Гость",
    search: "Искать товары...",
    all_products: "Все товары",
    in_stock: "В наличии",
    add_to_cart: "В корзину",
    buy_1click: "Купить в 1 клик",
    to_favorites: "В избранное",
    in_favorites: "В избранном",
    description: "Описание",
    specs: "Характеристики",
    article: "Артикул",
    composition: "Состав",
    season: "Сезон",
    color: "Цвет",
    brand: "Бренд",
    country: "Страна производства",
    similar: "Похожие товары",
    recently_viewed: "Недавно просмотренные",
    may_like: "Вам может понравиться",
    home: "Главная",
    size_picker: "Подобрать размер",
    checkout: "Оформить заказ",
    total: "Итого",
    promo: "Промокод",
    apply: "Применить",
    qty: "Кол-во",
    size: "Размер",
    price: "Цена",
    sum: "Сумма",
    remove: "Удалить",
    clear_cart: "Очистить корзину",
    empty_cart: "Корзина пуста",
    to_catalog: "В каталог",
    sort: "Сортировка",
    filters: "Фильтры",
    reset: "Сбросить",
    apply_filters: "Применить",
    reviews: "Отзывы",
    leave_review: "Оставить отзыв",
    show_qr: "QR-код товара",
    back_to_top: "Наверх"
  },
  en: {
    catalog: "Catalog",
    cart: "Cart",
    profile: "Profile",
    favorites: "Favorites",
    admin: "Admin",
    login: "Login",
    logout: "Logout",
    guest: "Guest",
    search: "Search products...",
    all_products: "All products",
    in_stock: "In stock",
    add_to_cart: "Add to cart",
    buy_1click: "Buy in 1 click",
    to_favorites: "Add to favorites",
    in_favorites: "In favorites",
    description: "Description",
    specs: "Specifications",
    article: "SKU",
    composition: "Composition",
    season: "Season",
    color: "Color",
    brand: "Brand",
    country: "Country",
    similar: "Similar products",
    recently_viewed: "Recently viewed",
    may_like: "You may like",
    home: "Home",
    size_picker: "Pick a size",
    checkout: "Checkout",
    total: "Total",
    promo: "Promo code",
    apply: "Apply",
    qty: "Qty",
    size: "Size",
    price: "Price",
    sum: "Sum",
    remove: "Remove",
    clear_cart: "Clear cart",
    empty_cart: "Cart is empty",
    to_catalog: "To catalog",
    sort: "Sort",
    filters: "Filters",
    reset: "Reset",
    apply_filters: "Apply",
    reviews: "Reviews",
    leave_review: "Leave a review",
    show_qr: "Product QR",
    back_to_top: "Back to top"
  }
};

function getLang() {
  return localStorage.getItem("stylefit_lang") || "ru";
}

function setLang(lang) {
  localStorage.setItem("stylefit_lang", lang);
  location.reload();
}

function t(key) {
  const lang = getLang();
  return (TRANSLATIONS[lang] && TRANSLATIONS[lang][key]) || key;
}

function renderLangSwitcher() {
  // Не показываем на страницах админки и логина
  const page = document.body.dataset.page;
  if (page === "admin" || page === "admin-login") return;

  const lang = getLang();
  document.body.insertAdjacentHTML("beforeend", `
    <div class="lang-switcher" title="Язык / Language">
      <button class="lang-btn ${lang === 'ru' ? 'active' : ''}" onclick="setLang('ru')">RU</button>
      <button class="lang-btn ${lang === 'en' ? 'active' : ''}" onclick="setLang('en')">EN</button>
    </div>
  `);
}
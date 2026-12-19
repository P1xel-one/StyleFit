// ===== ЧАТ ПОДДЕРЖКИ С АВТООТВЕТАМИ =====

const CHAT_FAQ = [
  {
    keywords: ["доставка", "доставить", "привез", "курьер", "почта", "сдэк", "boxberry", "самовывоз", "когда придет"],
    answer: "🚚 Доставка по городу — курьером (300 ₽, 1-2 дня). По России — Почта/СДЭК (400-600 ₽, 3-7 дней). Самовывоз из магазина — бесплатно. Трек-номер приходит после оформления."
  },
  {
    keywords: ["оплат", "оплатить", "карт", "сбп", "qr", "наличн", "как заплатить"],
    answer: "💳 Оплата: картой онлайн, СБП по QR-коду или при получении (наличными/картой курьеру). Для карты: введите 16 цифр, срок и CVV. Для СБП: отсканируйте QR в приложении банка."
  },
  {
    keywords: ["размер", "подобрать", "как выбрать", "размерная", "села", "велика", "мала"],
    answer: "📏 Нажмите «Подобрать размер» на странице товара. Введите рост, обхват груди, талии и бёдер — система подберёт размер с точностью до 95%. Сохраните параметры в профиль, чтобы не вводить каждый раз."
  },
  {
    keywords: ["возврат", "вернуть", "обмен", "не подошл", "брак"],
    answer: "↩️ Возврат в течение 14 дней, если товар не ношен и сохранены бирки. Оформите заявку в личном кабинете → «Заявки на возврат». Деньги вернутся на карту за 3-5 дней."
  },
  {
    keywords: ["заказ", "заказать", "оформ", "как купить", "где заказ"],
    answer: "🛍️ Как заказать: 1) Добавьте товар в корзину, 2) Перейдите в корзину, 3) Нажмите «Оформить заказ», 4) Заполните адрес и оплату, 5) Нажмите «Подтвердить». Статус заказа — в личном кабинете → «История заказов»."
  },
  {
    keywords: ["скидк", "промокод", "акци", "распродаж", "дешевл"],
    answer: "🎁 Промокоды: SALE10 (10%), STYLE20 (20%), WELCOME (5%). Введите в корзине в поле «Промокод» → «Применить». Скидки также отображаются на карточках товара бейджем «-20%»."
  },
  {
    keywords: ["регистрац", "зарегистр", "аккаунт", "войти", "пароль", "забыл"],
    answer: "👤 Регистрация: email + пароль (минимум 6 символов, буква и цифра). Забыли пароль? Напишите на support@stylefit.ru. Вход по email или через соцсети (VK, Google)."
  },
  {
    keywords: ["связ", "телефон", "email", "адрес", "контакт", "поддержк", "оператор"],
    answer: "📞 Связаться с нами: support@stylefit.ru, +7 (800) 000-00-00 (пн-пт 9:00-18:00). Адрес магазина: г. Екатеринбург, ул. Ленина, 1."
  },
  {
    keywords: ["наличи", "склад", "есть", "остал", "когда будет"],
    answer: "📦 Наличие указано на карточке товара. Если стоит «В наличии: 0 шт.» — товар распродан. Оставьте заявку на email — сообщим, когда придёт."
  },
  {
    keywords: ["гарант", "качеств", "подлинн", "оригинал"],
    answer: "✅ Все товары оригинальные, с гарантией от производителя. Если обнаружен брак — заменим или вернём деньги в течение 14 дней."
  },
  {
    keywords: ["привет", "здравств", "добрый", "хай", "hello", "hi"],
    answer: "👋 Здравствуйте! Я бот-помощник StyleFit. Спросите про доставку, оплату, размер, возврат, заказ, скидки или регистрацию."
  },
  {
    keywords: ["спасиб", "благодар", "thanks", "ок", "понял"],
    answer: "🙏 Рад был помочь! Если есть другие вопросы — пишите."
  }
];

const CHAT_QUICK_BUTTONS = [
  { label: "🚚 Доставка",      text: "Как работает доставка?" },
  { label: "💳 Оплата",         text: "Какие способы оплаты?" },
  { label: "📏 Размер",         text: "Как подобрать размер?" },
  { label: "↩️ Возврат",        text: "Как вернуть товар?" },
  { label: "🎁 Промокоды",      text: "Есть ли скидки?" },
  { label: "📞 Связаться",      text: "Как связаться с поддержкой?" }
];

function findAnswer(message) {
  const lower = message.toLowerCase();
  let bestMatch = null;
  let bestScore = 0;

  for (const faq of CHAT_FAQ) {
    let score = 0;
    for (const kw of faq.keywords) {
      if (lower.includes(kw)) score += kw.length;
    }
    if (score > bestScore) {
      bestScore = score;
      bestMatch = faq;
    }
  }

  if (bestMatch) return bestMatch.answer;

  return "🤔 Не совсем понял вопрос. Уточните — я знаю про:\n\n" +
         "• 🚚 Доставку\n• 💳 Оплату\n• 📏 Подбор размера\n" +
         "• ↩️ Возврат\n• 🛍️ Оформление заказа\n• 🎁 Промокоды\n" +
         "• 👤 Регистрацию\n• 📞 Контакты\n\n" +
         "Или напишите на support@stylefit.ru — ответим в течение часа.";
}

// ===== ИСТОРИЯ =====
function getChatHistory() {
  try {
    const v = localStorage.getItem("stylefit_chat_history");
    return v ? JSON.parse(v) : [];
  } catch { return []; }
}

function saveChatHistory(list) {
  localStorage.setItem("stylefit_chat_history", JSON.stringify(list.slice(-50)));
}

function addChatMessage(text, sender) {
  const history = getChatHistory();
  history.push({ text, sender, time: Date.now() });
  saveChatHistory(history);
  renderChatMessages();
}

// ===== UI =====
function renderChatWidget() {
  // Не показываем на страницах админки и логина
  const page = document.body.dataset.page;
  if (page === "admin" || page === "admin-login") return;

  // Кнопка чата
  document.body.insertAdjacentHTML("beforeend", `
    <button class="chat-toggle-btn" id="chatToggleBtn" onclick="toggleChat()" title="Чат поддержки">
      💬
      <span class="chat-toggle-badge" id="chatBadge" style="display:none;">1</span>
    </button>
  `);

  // Окно чата
  document.body.insertAdjacentHTML("beforeend", `
    <div class="chat-window" id="chatWindow">
      <div class="chat-header">
        <div class="chat-header-info">
          <div class="chat-avatar">🎧</div>
          <div>
            <div class="chat-title">Поддержка StyleFit</div>
            <div class="chat-status">● Онлайн — отвечаем мгновенно</div>
          </div>
        </div>
        <button class="chat-close" onclick="toggleChat()">✕</button>
      </div>

      <div class="chat-messages" id="chatMessages"></div>

      <div class="chat-quick-buttons" id="chatQuickButtons"></div>

      <div class="chat-input-row">
        <input type="text" id="chatInput" placeholder="Напишите сообщение..." 
               onkeypress="if(event.key==='Enter') sendChatMessage()">
        <button class="chat-send-btn" onclick="sendChatMessage()">➤</button>
      </div>
    </div>
  `);

  renderChatMessages();
  renderQuickButtons();

  // Проверим — есть ли уже сообщения, если нет — приветствие
  const history = getChatHistory();
  if (history.length === 0) {
    setTimeout(() => {
      addChatMessage("👋 Здравствуйте! Я бот-помощник StyleFit. Чем могу помочь? Выберите вопрос ниже или напишите свой.", "bot");
    }, 600);
  }
}

function renderQuickButtons() {
  const box = document.getElementById("chatQuickButtons");
  if (!box) return;
  box.innerHTML = CHAT_QUICK_BUTTONS.map(b => 
    `<button class="chat-quick-btn" onclick="sendQuickMessage('${b.text}')">${b.label}</button>`
  ).join("");
}

function sendQuickMessage(text) {
  const input = document.getElementById("chatInput");
  if (input) input.value = text;
  sendChatMessage();
}

function renderChatMessages() {
  const box = document.getElementById("chatMessages");
  if (!box) return;
  const history = getChatHistory();

  if (history.length === 0) {
    box.innerHTML = `<div class="chat-empty">Напишите сообщение, чтобы начать</div>`;
    return;
  }

  box.innerHTML = history.map(m => {
    const time = new Date(m.time).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
    return `
      <div class="chat-msg chat-msg-${m.sender}">
        <div class="chat-bubble">${escapeHtml(m.text).replace(/\n/g, "<br>")}</div>
        <div class="chat-time">${time}</div>
      </div>
    `;
  }).join("");

  box.scrollTop = box.scrollHeight;
}

function sendChatMessage() {
  const input = document.getElementById("chatInput");
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;

  addChatMessage(text, "user");
  input.value = "";

  // Имитируем «печатает...»
  setTimeout(() => {
    const answer = findAnswer(text);
    addChatMessage(answer, "bot");
  }, 400 + Math.random() * 400);
}

function toggleChat() {
  const win = document.getElementById("chatWindow");
  const badge = document.getElementById("chatBadge");
  if (!win) return;
  win.classList.toggle("open");
  if (badge) badge.style.display = "none";
  
  // Фокус на поле ввода при открытии
  if (win.classList.contains("open")) {
    setTimeout(() => {
      const input = document.getElementById("chatInput");
      if (input) input.focus();
    }, 200);
  }
}
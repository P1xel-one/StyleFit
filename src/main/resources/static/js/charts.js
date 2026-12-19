// ============================================================
//  ГРАФИКИ ПРОДАЖ В АДМИНКЕ (Chart.js)
// ============================================================

function renderAdminCharts() {
  const salesBox = document.getElementById("salesChart");
  const catBox = document.getElementById("categoryChart");
  if (!salesBox && !catBox) return;

  // Загружаем Chart.js с CDN, если ещё не загружен
  if (typeof Chart === "undefined") {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js";
    script.onload = () => drawCharts(salesBox, catBox);
    document.head.appendChild(script);
  } else {
    drawCharts(salesBox, catBox);
  }
}

function drawCharts(salesBox, catBox) {
  const orders = Store.getOrders();

  // === 1. Продажи по дням (последние 7 дней) ===
  if (salesBox) {
    const days = [];
    const totals = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" });
      days.push(key);

      const dayTotal = orders
        .filter(o => {
          try {
            const od = new Date(o.id); // id = timestamp
            return od.toDateString() === d.toDateString();
          } catch { return false; }
        })
        .reduce((s, o) => s + (o.total || 0), 0);

      totals.push(dayTotal);
    }

    const existing = Chart.getChart(salesBox);
    if (existing) existing.destroy();

    new Chart(salesBox, {
      type: "line",
      data: {
        labels: days,
        datasets: [{
          label: "Продажи, ₽",
          data: totals,
          borderColor: "#6366f1",
          backgroundColor: "rgba(99, 102, 241, 0.15)",
          fill: true,
          tension: 0.4,
          borderWidth: 3,
          pointBackgroundColor: "#8b5cf6",
          pointRadius: 5,
          pointHoverRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          title: {
            display: true,
            text: "📈 Продажи за последние 7 дней",
            font: { size: 14, weight: "bold" },
            color: "#1a1d2c"
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { callback: v => v.toLocaleString("ru-RU") + " ₽" },
            grid: { color: "#edeff5" }
          },
          x: { grid: { display: false } }
        }
      }
    });
  }

  // === 2. Продажи по категориям (круговая) ===
  if (catBox) {
    const allProducts = Store.getProducts();
    const catTotals = {};

    orders.forEach(o => {
      if (!o.items) return;
      o.items.forEach(it => {
        const prod = allProducts.find(p => p.id === it.productId);
        if (prod) {
          const cat = prod.category || "Другое";
          catTotals[cat] = (catTotals[cat] || 0) + (it.price * it.qty);
        }
      });
    });

    const labels = Object.keys(catTotals);
    const data = Object.values(catTotals);

    if (labels.length === 0) {
      catBox.parentElement.innerHTML = `<p style="text-align:center; color:#8b90a6; padding:40px;">Нет данных — оформите заказ, чтобы увидеть график</p>`;
      return;
    }

    const existing2 = Chart.getChart(catBox);
    if (existing2) existing2.destroy();

    new Chart(catBox, {
      type: "doughnut",
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: ["#6366f1", "#ec4899", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6"],
          borderWidth: 3,
          borderColor: "#fff"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: "bottom" },
          title: {
            display: true,
            text: "🥧 Продажи по категориям",
            font: { size: 14, weight: "bold" },
            color: "#1a1d2c"
          }
        }
      }
    });
  }
}

// ============================================================
//  ЭКСПОРТ ЗАКАЗОВ В CSV
// ============================================================
function exportOrdersToCsv() {
  const orders = Store.getOrders();
  if (orders.length === 0) {
    alert("Нет заказов для экспорта");
    return;
  }

  const headers = ["№ заказа", "Дата", "Клиент", "Телефон", "Email", "Сумма", "Статус", "Трек-номер", "Доставка", "Адрес"];
  const rows = orders.map(o => [
    o.id.toString().slice(-6),
    o.date || "",
    o.name || "",
    o.phone || "",
    o.email || "",
    (o.total || 0).toFixed(2),
    o.status || "",
    o.track || "",
    o.delivery || "",
    (o.address || "").replace(/[\n\r;]/g, " ")
  ]);

  // BOM для корректной кодировки кириллицы в Excel
  const csv = "\uFEFF" + [headers, ...rows]
    .map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(";"))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "stylefit_orders_" + new Date().toISOString().slice(0, 10) + ".csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast("📥 Файл скачан: stylefit_orders.csv");
}
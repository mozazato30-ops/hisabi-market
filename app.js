/* حسابي ماركت — متتبع مبيعات السوبر ماركت اليومية */
(() => {
  'use strict';

  const STORAGE_KEY = 'hisabi_supermarket_pos_v1';
  const LOW_STOCK_THRESHOLD = 5;
  const CURRENCY = 'ج.م';

  const DEFAULT_CATEGORIES = ['ألبان', 'بقالة', 'مشروبات', 'سناكس', 'مخبوزات', 'منظفات'];

  // Subtle category accent map for clean visual scanning
  const CATEGORY_STYLES = {
    'ألبان': { badge: 'bg-sky-50 text-sky-800 border-sky-200', dot: 'bg-sky-500' },
    'بقالة': { badge: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500' },
    'مشروبات': { badge: 'bg-teal-50 text-teal-800 border-teal-200', dot: 'bg-teal-500' },
    'سناكس': { badge: 'bg-orange-50 text-orange-800 border-orange-200', dot: 'bg-orange-500' },
    'مخبوزات': { badge: 'bg-yellow-50 text-yellow-800 border-yellow-200', dot: 'bg-yellow-600' },
    'منظفات': { badge: 'bg-indigo-50 text-indigo-800 border-indigo-200', dot: 'bg-indigo-500' },
  };

  function getCategoryStyle(category) {
    return (
      CATEGORY_STYLES[category] || {
        badge: 'bg-slate-100 text-slate-700 border-slate-200',
        dot: 'bg-slate-500',
      }
    );
  }

  // Realistic default Egyptian supermarket inventory
  function createSeedProducts() {
    return [
      // ألبان
      { id: 'p_milk_1', name: 'لبن جهينة كامل الدسم 1 لتر', price: 48, category: 'ألبان', stock: 18 },
      { id: 'p_milk_2', name: 'جبنة عبور لاند فيتا 500 جم', price: 44, category: 'ألبان', stock: 12 },
      { id: 'p_milk_3', name: 'زبادي دانون طبيعي', price: 11, category: 'ألبان', stock: 24 },
      { id: 'p_milk_4', name: 'جبنة كيري 8 قطع', price: 65, category: 'ألبان', stock: 4 },
      // بقالة
      { id: 'p_groc_1', name: 'سكر أبيض 1 كجم', price: 36, category: 'بقالة', stock: 20 },
      { id: 'p_groc_2', name: 'أرز مصري الضحى 1 كجم', price: 42, category: 'بقالة', stock: 15 },
      { id: 'p_groc_3', name: 'زيت عباد شمس 800 مل', price: 68, category: 'بقالة', stock: 3 },
      { id: 'p_groc_4', name: 'مكرونة حواء أقلام 400 جم', price: 16, category: 'بقالة', stock: 30 },
      { id: 'p_groc_5', name: 'شاي ليبتون ناعم 250 جم', price: 62, category: 'بقالة', stock: 10 },
      { id: 'p_groc_6', name: 'تونة سان شاين قطع', price: 58, category: 'بقالة', stock: 8 },
      // مشروبات
      { id: 'p_bev_1', name: 'مياه معدنية 1.5 لتر', price: 12, category: 'مشروبات', stock: 36 },
      { id: 'p_bev_2', name: 'بيبسي كانز 330 مل', price: 18, category: 'مشروبات', stock: 28 },
      { id: 'p_bev_3', name: 'عصير جهينة مانجو 1 لتر', price: 35, category: 'مشروبات', stock: 11 },
      { id: 'p_bev_4', name: 'نسكافيه 3 في 1 كيس', price: 9, category: 'مشروبات', stock: 40 },
      // سناكس
      { id: 'p_snk_1', name: 'شيبسي عائلي بالجبنة', price: 20, category: 'سناكس', stock: 16 },
      { id: 'p_snk_2', name: 'مولتو شوكولاتة', price: 15, category: 'سناكس', stock: 4 },
      { id: 'p_snk_3', name: 'بسكويت أولكر شوكولاتة', price: 14, category: 'سناكس', stock: 22 },
      { id: 'p_snk_4', name: 'سوداني محمص مملح', price: 25, category: 'سناكس', stock: 9 },
      // مخبوزات
      { id: 'p_bak_1', name: 'عيش فينو (كيس 5 أرغفة)', price: 15, category: 'مخبوزات', stock: 14 },
      { id: 'p_bak_2', name: 'توست أبيض طازج', price: 32, category: 'مخبوزات', stock: 2 },
      // منظفات
      { id: 'p_cln_1', name: 'صابون سائل بريل 1 لتر', price: 46, category: 'منظفات', stock: 10 },
      { id: 'p_cln_2', name: 'مناديل فاين 550 منديل', price: 38, category: 'منظفات', stock: 13 },
    ];
  }

  function getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function createInitialState() {
    return {
      products: createSeedProducts(),
      sales: [], // Today's confirmed orders
      history: [], // Archived days
      currentDayDate: getTodayKey(),
      nextOrderNumber: 1,
    };
  }

  // Runtime UI state (ephemeral)
  const ui = {
    activeTab: 'sale',
    saleSearch: '',
    saleCategory: 'all',
    invSearch: '',
    invCategory: 'all',
    invStockFilter: 'all',
    cart: [], // [{ productId, qty }]
    cashPaid: '',
    showChangeCalc: false,
    mobileCartOpen: false,
    expandedInvoiceId: null,
    expandedHistoryId: null,
  };

  let state = loadState();
  let confirmCallback = null;

  // ---------- Persistence ----------
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createInitialState();
        persistState(seed);
        return seed;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.products)) {
        return createInitialState();
      }
      return {
        products: parsed.products,
        sales: Array.isArray(parsed.sales) ? parsed.sales : [],
        history: Array.isArray(parsed.history) ? parsed.history : [],
        currentDayDate: parsed.currentDayDate || getTodayKey(),
        nextOrderNumber: Number.isFinite(parsed.nextOrderNumber) ? parsed.nextOrderNumber : 1,
      };
    } catch {
      return createInitialState();
    }
  }

  function persistState(targetState = state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(targetState));
    } catch {
      showToast('تعذر الحفظ في ذاكرة المتصفح — قد تكون المساحة ممتلئة', 'error');
    }
  }

  function saveState() {
    persistState(state);
  }

  // ---------- Helpers ----------
  function generateId(prefix = 'id') {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatMoney(amount) {
    const num = Number(amount) || 0;
    const rounded = Math.round(num * 100) / 100;
    const formatted = Number.isInteger(rounded)
      ? rounded.toLocaleString('en-US')
      : rounded.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return `${formatted} ${CURRENCY}`;
  }

  function formatPlainNumber(amount) {
    const num = Number(amount) || 0;
    const rounded = Math.round(num * 100) / 100;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
  }

  // Normalize Arabic characters for forgiving fast search
  function normalizeArabic(text) {
    return String(text ?? '')
      .toLowerCase()
      .trim()
      .replace(/[\u064B-\u065F\u0670]/g, '') // diacritics
      .replace(/[أإآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي');
  }

  function formatArabicDate(isoDate) {
    try {
      const [y, m, d] = (isoDate || getTodayKey()).split('-').map(Number);
      const date = new Date(y, m - 1, d);
      return date.toLocaleDateString('ar-EG', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return isoDate || getTodayKey();
    }
  }

  function formatTime(isoTimestamp) {
    try {
      return new Date(isoTimestamp).toLocaleTimeString('ar-EG', {
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  }

  function getAllCategories() {
    const found = new Set();
    for (const p of state.products) {
      if (p.category && p.category.trim()) found.add(p.category.trim());
    }
    const ordered = [];
    for (const def of DEFAULT_CATEGORIES) {
      if (found.has(def)) {
        ordered.push(def);
        found.delete(def);
      }
    }
    for (const rest of found) ordered.push(rest);
    return ordered;
  }

  function getProductById(id) {
    return state.products.find((p) => p.id === id) || null;
  }

  function getCartQty(productId) {
    const line = ui.cart.find((c) => c.productId === productId);
    return line ? line.qty : 0;
  }

  function getLowStockProducts() {
    return state.products
      .filter((p) => p.stock < LOW_STOCK_THRESHOLD)
      .sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name, 'ar'));
  }

  function getCartSummary() {
    let totalItems = 0;
    let totalAmount = 0;
    const items = [];

    for (const line of ui.cart) {
      const product = getProductById(line.productId);
      if (!product) continue;
      const subtotal = Math.round(product.price * line.qty * 100) / 100;
      totalItems += line.qty;
      totalAmount += subtotal;
      items.push({
        productId: product.id,
        name: product.name,
        category: product.category,
        price: product.price,
        stock: product.stock,
        qty: line.qty,
        subtotal,
      });
    }

    return {
      items,
      totalItems,
      totalAmount: Math.round(totalAmount * 100) / 100,
    };
  }

  function computeDayStats(salesList) {
    let totalRevenue = 0;
    let totalPieces = 0;
    const itemMap = new Map();

    for (const order of salesList) {
      totalRevenue += Number(order.total) || 0;
      for (const item of order.items || []) {
        const qty = Number(item.qty) || 0;
        const lineTotal = Number(item.subtotal) || qty * (Number(item.price) || 0);
        totalPieces += qty;

        const key = item.productId || item.name;
        const prev = itemMap.get(key);
        if (prev) {
          prev.qty += qty;
          prev.total += lineTotal;
        } else {
          itemMap.set(key, {
            name: item.name,
            category: item.category || '',
            qty,
            total: lineTotal,
          });
        }
      }
    }

    const itemsSummary = Array.from(itemMap.values()).sort(
      (a, b) => b.total - a.total || b.qty - a.qty
    );

    return {
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      ordersCount: salesList.length,
      totalPieces,
      itemsSummary,
    };
  }

  // ---------- Toast ----------
  function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const palette =
      type === 'error'
        ? 'bg-rose-700 text-white border-rose-800'
        : type === 'warning'
          ? 'bg-amber-600 text-white border-amber-700'
          : 'bg-slate-900 text-white border-slate-950';

    const icon =
      type === 'error'
        ? `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>`
        : type === 'warning'
          ? `<svg class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`
          : `<svg class="w-5 h-5 shrink-0 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`;

    const el = document.createElement('div');
    el.className = `pointer-events-auto animate-toast-in w-full px-4 py-3 rounded-2xl border shadow-float text-sm font-bold flex items-center gap-2.5 ${palette}`;
    el.innerHTML = `${icon}<span class="leading-snug">${escapeHtml(message)}</span>`;

    container.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity 180ms ease, transform 180ms ease';
      el.style.opacity = '0';
      el.style.transform = 'translateY(-6px)';
      setTimeout(() => el.remove(), 200);
    }, 2600);
  }

  // ---------- Confirmation Modal ----------
  function openConfirm({ title, messageHtml, confirmText = 'تأكيد', tone = 'danger', onConfirm }) {
    const modal = document.getElementById('confirmModal');
    const titleEl = document.getElementById('confirmTitle');
    const msgEl = document.getElementById('confirmMessage');
    const okBtn = document.getElementById('confirmOkBtn');
    const iconWrap = document.getElementById('confirmIconWrap');

    titleEl.textContent = title;
    msgEl.innerHTML = messageHtml;
    okBtn.textContent = confirmText;

    if (tone === 'brand') {
      okBtn.className = 'flex-1 h-11 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-extrabold text-sm transition cursor-pointer';
      iconWrap.className = 'w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center shrink-0';
    } else {
      okBtn.className = 'flex-1 h-11 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-sm transition cursor-pointer';
      iconWrap.className = 'w-11 h-11 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0';
    }

    confirmCallback = onConfirm;
    modal.classList.remove('hidden');
  }

  function closeConfirm() {
    document.getElementById('confirmModal').classList.add('hidden');
    confirmCallback = null;
  }

  // ---------- Tab Navigation ----------
  function setActiveTab(tab) {
    ui.activeTab = tab;

    document.querySelectorAll('.tab-view').forEach((sec) => {
      sec.classList.toggle('hidden', sec.id !== `view-${tab}`);
    });

    // Desktop nav styling
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      const isActive = btn.dataset.tab === tab;
      btn.classList.toggle('bg-white', isActive);
      btn.classList.toggle('text-brand-800', isActive);
      btn.classList.toggle('shadow-sm', isActive);
      btn.classList.toggle('text-slate-600', !isActive);
      btn.classList.toggle('hover:text-slate-900', !isActive);
    });

    // Mobile bottom nav styling
    document.querySelectorAll('.mobile-nav-tab').forEach((btn) => {
      const isActive = btn.dataset.tab === tab;
      btn.classList.toggle('text-brand-700', isActive);
      btn.classList.toggle('text-slate-400', !isActive);
    });

    updateMobileCartBar();

    if (tab === 'sale') {
      renderSaleView();
    } else if (tab === 'inventory') {
      renderInventoryView();
    } else if (tab === 'report') {
      renderReportView();
    }

    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // ---------- Header & Global Badges ----------
  function renderHeaderAndBadges() {
    const headerDate = document.getElementById('headerDate');
    const reportDayLabel = document.getElementById('reportDayLabel');
    const printReportDate = document.getElementById('printReportDate');
    const formattedDate = formatArabicDate(state.currentDayDate);

    if (headerDate) headerDate.textContent = formattedDate;
    if (reportDayLabel) reportDayLabel.textContent = `اليوم المحاسبي: ${formattedDate}`;
    if (printReportDate) printReportDate.textContent = formattedDate;

    const stats = computeDayStats(state.sales);
    const revEl = document.getElementById('headerRevenueValue');
    if (revEl) revEl.textContent = formatMoney(stats.totalRevenue);

    const lowCount = getLowStockProducts().length;
    const deskBadge = document.getElementById('navLowStockBadgeInv');
    const mobBadge = document.getElementById('mobileLowStockBadge');

    if (deskBadge) {
      deskBadge.textContent = String(lowCount);
      deskBadge.classList.toggle('hidden', lowCount === 0);
    }
    if (mobBadge) {
      mobBadge.textContent = String(lowCount);
      mobBadge.classList.toggle('hidden', lowCount === 0);
    }
  }

  // ---------- Cart Actions ----------
  function addToCart(productId) {
    const product = getProductById(productId);
    if (!product) return;

    if (product.stock <= 0) {
      showToast(`الصنف "${product.name}" نفد من المخزن`, 'error');
      return;
    }

    const existing = ui.cart.find((c) => c.productId === productId);
    if (existing) {
      if (existing.qty >= product.stock) {
        showToast(`الكمية المتاحة بالمخزن هي ${product.stock} فقط`, 'warning');
        return;
      }
      existing.qty += 1;
    } else {
      ui.cart.push({ productId, qty: 1 });
    }

    renderSaleProducts();
    renderCart();
  }

  function changeCartQty(productId, delta) {
    const product = getProductById(productId);
    const idx = ui.cart.findIndex((c) => c.productId === productId);
    if (idx === -1) return;

    const nextQty = ui.cart[idx].qty + delta;
    if (nextQty <= 0) {
      ui.cart.splice(idx, 1);
    } else if (product && nextQty > product.stock) {
      showToast(`الكمية المتاحة بالمخزن هي ${product.stock} فقط`, 'warning');
      return;
    } else {
      ui.cart[idx].qty = nextQty;
    }

    renderSaleProducts();
    renderCart();
  }

  function removeFromCart(productId) {
    ui.cart = ui.cart.filter((c) => c.productId !== productId);
    renderSaleProducts();
    renderCart();
  }

  function clearCart() {
    ui.cart = [];
    ui.cashPaid = '';
    ui.showChangeCalc = false;
    closeMobileCartDrawer();
    renderSaleProducts();
    renderCart();
  }

  function completeSale() {
    const summary = getCartSummary();
    if (summary.items.length === 0) {
      showToast('السلة فارغة — اختر أصنافاً أولاً', 'warning');
      return;
    }

    // Re-validate stock before committing
    for (const item of summary.items) {
      const product = getProductById(item.productId);
      if (!product || product.stock < item.qty) {
        showToast(`المخزون غير كافٍ للصنف "${item.name}"`, 'error');
        return;
      }
    }

    // Deduct stock automatically
    for (const item of summary.items) {
      const product = getProductById(item.productId);
      if (product) {
        product.stock = Math.max(0, product.stock - item.qty);
      }
    }

    const orderNumber = state.nextOrderNumber;
    const order = {
      id: generateId('ord'),
      orderNumber,
      timestamp: new Date().toISOString(),
      items: summary.items.map((it) => ({
        productId: it.productId,
        name: it.name,
        category: it.category,
        price: it.price,
        qty: it.qty,
        subtotal: it.subtotal,
      })),
      total: summary.totalAmount,
    };

    state.sales.unshift(order);
    state.nextOrderNumber += 1;
    saveState();

    // Reset cart
    ui.cart = [];
    ui.cashPaid = '';
    ui.showChangeCalc = false;
    closeMobileCartDrawer();

    renderHeaderAndBadges();
    renderSaleProducts();
    renderCart();

    showToast(`تم تأكيد فاتورة #${orderNumber} بقيمة ${formatMoney(order.total)}`, 'success');
  }

  // ---------- Sale View Rendering ----------
  function renderSaleView() {
    renderSaleCategoryChips();
    renderSaleProducts();
    renderCart();
  }

  function renderSaleCategoryChips() {
    const container = document.getElementById('saleCategoryChips');
    if (!container) return;

    const categories = getAllCategories();
    if (ui.saleCategory !== 'all' && !categories.includes(ui.saleCategory)) {
      ui.saleCategory = 'all';
    }

    const allChips = [
      { key: 'all', label: 'الكل', count: state.products.length },
      ...categories.map((cat) => ({
        key: cat,
        label: cat,
        count: state.products.filter((p) => p.category === cat).length,
      })),
    ];

    container.innerHTML = allChips
      .map((chip) => {
        const active = ui.saleCategory === chip.key;
        return `
          <button
            type="button"
            data-sale-cat="${escapeHtml(chip.key)}"
            class="shrink-0 h-10 px-4 rounded-xl text-sm font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
              active
                ? 'bg-brand-700 text-white border-brand-700 shadow-sm'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
            }"
          >
            <span>${escapeHtml(chip.label)}</span>
            <span class="text-xs px-1.5 py-0.5 rounded-md tabular-nums ${
              active ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-600'
            }">${chip.count}</span>
          </button>
        `;
      })
      .join('');
  }

  function renderSaleProducts() {
    const container = document.getElementById('saleProductsContainer');
    if (!container) return;

    const q = normalizeArabic(ui.saleSearch);
    const filtered = state.products.filter((p) => {
      if (ui.saleCategory !== 'all' && p.category !== ui.saleCategory) return false;
      if (!q) return true;
      return normalizeArabic(p.name).includes(q) || normalizeArabic(p.category).includes(q);
    });

    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="bg-white rounded-2xl border border-slate-200/90 p-10 text-center">
          <div class="w-14 h-14 mx-auto rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
            <svg class="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
            </svg>
          </div>
          <p class="text-base font-extrabold text-slate-800">لا توجد أصناف مطابقة</p>
          <p class="text-sm text-slate-500 mt-1">جرّب البحث بكلمة أخرى أو أضف صنفاً جديداً من تبويب الأصناف والمخزون.</p>
          ${
            ui.saleSearch || ui.saleCategory !== 'all'
              ? `<button type="button" id="btnResetSaleFilters" class="mt-4 h-10 px-4 rounded-xl bg-brand-700 text-white text-sm font-bold cursor-pointer">عرض كل الأصناف</button>`
              : `<button type="button" id="btnGoAddProduct" class="mt-4 h-10 px-4 rounded-xl bg-brand-700 text-white text-sm font-bold cursor-pointer">إضافة صنف جديد</button>`
          }
        </div>
      `;
      return;
    }

    // Group products by category
    const groups = new Map();
    const order = getAllCategories();
    for (const cat of order) groups.set(cat, []);
    for (const p of filtered) {
      const cat = p.category || 'أخرى';
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat).push(p);
    }

    const sectionsHtml = [];
    for (const [catName, items] of groups.entries()) {
      if (items.length === 0) continue;
      const catStyle = getCategoryStyle(catName);

      const cardsHtml = items
        .map((p) => {
          const inCartQty = getCartQty(p.id);
          const isOut = p.stock <= 0;
          const isLow = !isOut && p.stock < LOW_STOCK_THRESHOLD;

          const stockLabel = isOut
            ? 'نفدت'
            : isLow
              ? `باقي ${p.stock}`
              : `المتاح: ${p.stock}`;

          const stockClass = isOut
            ? 'bg-rose-100 text-rose-800 border-rose-200'
            : isLow
              ? 'bg-amber-100 text-amber-900 border-amber-200'
              : 'bg-slate-100 text-slate-600 border-slate-200/80';

          return `
            <button
              type="button"
              data-add-product="${escapeHtml(p.id)}"
              ${isOut ? 'disabled' : ''}
              class="product-card relative text-start flex flex-col justify-between min-h-[126px] sm:min-h-[132px] p-3.5 rounded-2xl border transition-all select-none ${
                isOut
                  ? 'bg-slate-100/70 border-slate-200 opacity-65 cursor-not-allowed'
                  : inCartQty > 0
                    ? 'bg-brand-50/70 border-brand-600 ring-2 ring-brand-500/25 shadow-sm active:scale-[0.98] cursor-pointer'
                    : 'bg-white border-slate-200/90 hover:border-brand-400 hover:shadow-card active:scale-[0.98] cursor-pointer'
              }"
            >
              ${
                inCartQty > 0
                  ? `<span class="absolute -top-2 -start-2 min-w-7 h-7 px-1.5 rounded-full bg-brand-700 text-white text-xs font-extrabold flex items-center justify-center shadow-sm tabular-nums">${inCartQty}</span>`
                  : ''
              }

              <div>
                <p class="text-[14px] sm:text-[15px] font-bold text-slate-900 leading-snug line-clamp-2">${escapeHtml(p.name)}</p>
              </div>

              <div class="mt-3 pt-2.5 border-t border-slate-100 flex items-end justify-between gap-2">
                <span class="text-base sm:text-lg font-extrabold text-brand-800 tabular-nums leading-none">${formatMoney(p.price)}</span>
                <span class="text-[11px] font-bold px-2 py-0.5 rounded-lg border shrink-0 tabular-nums ${stockClass}">${stockLabel}</span>
              </div>
            </button>
          `;
        })
        .join('');

      sectionsHtml.push(`
        <section class="space-y-2.5">
          <div class="flex items-center gap-2 px-1">
            <span class="w-2.5 h-2.5 rounded-full ${catStyle.dot}"></span>
            <h3 class="text-sm sm:text-base font-extrabold text-slate-800">${escapeHtml(catName)}</h3>
            <span class="text-xs font-bold text-slate-400 tabular-nums">(${items.length})</span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-3 gap-2.5 sm:gap-3">
            ${cardsHtml}
          </div>
        </section>
      `);
    }

    container.innerHTML = sectionsHtml.join('');
  }

  function buildCartInnerHtml(isMobileDrawer = false) {
    const summary = getCartSummary();
    const cashVal = parseFloat(ui.cashPaid);
    const hasValidCash = Number.isFinite(cashVal) && cashVal >= 0 && ui.cashPaid !== '';
    const changeAmount = hasValidCash ? Math.round((cashVal - summary.totalAmount) * 100) / 100 : null;

    const headerHtml = `
      <div class="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
        <div class="flex items-center gap-2">
          <h3 class="text-base sm:text-lg font-extrabold text-slate-900">الفاتورة الحالية</h3>
          <span class="px-2 py-0.5 rounded-full text-xs font-extrabold tabular-nums ${
            summary.totalItems > 0 ? 'bg-brand-100 text-brand-800' : 'bg-slate-100 text-slate-500'
          }">${summary.totalItems} قطعة</span>
        </div>
        <div class="flex items-center gap-1">
          ${
            summary.items.length > 0
              ? `<button type="button" data-cart-clear class="px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 transition cursor-pointer">إفراغ</button>`
              : ''
          }
          ${
            isMobileDrawer
              ? `<button type="button" data-close-mobile-cart class="w-9 h-9 rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer" aria-label="إغلاق الفاتورة">
                  <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                </button>`
              : ''
          }
        </div>
      </div>
    `;

    const bodyHtml =
      summary.items.length === 0
        ? `
          <div class="flex-1 flex flex-col items-center justify-center text-center px-6 py-12">
            <div class="w-16 h-16 rounded-2xl bg-slate-100 text-slate-300 flex items-center justify-center mb-3">
              <svg class="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/>
                <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>
              </svg>
            </div>
            <p class="text-sm font-extrabold text-slate-700">السلة فارغة حالياً</p>
            <p class="text-xs text-slate-400 font-medium mt-1">اضغط على أي صنف لإضافته مباشرة إلى الفاتورة</p>
          </div>
        `
        : `
          <div class="flex-1 overflow-y-auto cart-scroll divide-y divide-slate-100 px-3 py-1">
            ${summary.items
              .map(
                (item) => `
                  <div class="py-3 flex flex-col gap-2">
                    <div class="flex items-start justify-between gap-2">
                      <div class="min-w-0">
                        <p class="text-sm font-bold text-slate-900 leading-snug">${escapeHtml(item.name)}</p>
                        <p class="text-xs text-slate-500 font-semibold tabular-nums mt-0.5">${formatMoney(item.price)} للقطعة</p>
                      </div>
                      <button
                        type="button"
                        data-cart-remove="${escapeHtml(item.productId)}"
                        class="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center shrink-0 transition cursor-pointer"
                        aria-label="حذف من الفاتورة"
                      >
                        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                          <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                        </svg>
                      </button>
                    </div>

                    <div class="flex items-center justify-between gap-2">
                      <div class="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                        <button
                          type="button"
                          data-cart-inc="${escapeHtml(item.productId)}"
                          class="w-9 h-9 rounded-lg bg-white hover:bg-brand-50 text-brand-800 border border-slate-200 font-extrabold text-lg flex items-center justify-center active:scale-95 transition cursor-pointer"
                          aria-label="زيادة الكمية"
                        >+</button>
                        <span class="min-w-8 text-center text-sm font-extrabold text-slate-900 tabular-nums">${item.qty}</span>
                        <button
                          type="button"
                          data-cart-dec="${escapeHtml(item.productId)}"
                          class="w-9 h-9 rounded-lg bg-white hover:bg-rose-50 text-slate-700 border border-slate-200 font-extrabold text-lg flex items-center justify-center active:scale-95 transition cursor-pointer"
                          aria-label="تقليل الكمية"
                        >−</button>
                      </div>
                      <span class="text-sm sm:text-base font-extrabold text-slate-900 tabular-nums">${formatMoney(item.subtotal)}</span>
                    </div>
                  </div>
                `
              )
              .join('')}
          </div>
        `;

    const footerHtml = `
      <div class="p-4 border-t border-slate-200 bg-slate-50/80 space-y-3 shrink-0">
        ${
          summary.items.length > 0
            ? `
              <button
                type="button"
                data-toggle-change
                class="w-full text-start text-xs font-bold text-slate-600 hover:text-brand-800 flex items-center justify-between cursor-pointer"
              >
                <span>حساب الباقي (الفكة)</span>
                <span>${ui.showChangeCalc ? 'إخفاء ▲' : 'إظهار ▼'}</span>
              </button>
              ${
                ui.showChangeCalc
                  ? `
                    <div class="bg-white rounded-xl border border-slate-200 p-2.5 flex items-center gap-2">
                      <input
                        type="number"
                        inputmode="decimal"
                        step="1"
                        min="0"
                        data-cash-input
                        value="${escapeHtml(ui.cashPaid)}"
                        placeholder="المدفوع ج.م"
                        class="w-28 h-9 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-sm font-bold tabular-nums focus:outline-none focus:border-brand-600"
                      />
                      <div class="flex-1 text-end text-xs font-bold">
                        ${
                          changeAmount === null
                            ? `<span class="text-slate-400">أدخل المبلغ المدفوع</span>`
                            : changeAmount < 0
                              ? `<span class="text-rose-600 tabular-nums">ناقص ${formatMoney(Math.abs(changeAmount))}</span>`
                              : `<span class="text-emerald-700 text-sm tabular-nums">الباقي: ${formatMoney(changeAmount)}</span>`
                        }
                      </div>
                    </div>
                  `
                  : ''
              }
            `
            : ''
        }

        <div class="flex items-center justify-between">
          <span class="text-sm sm:text-base font-bold text-slate-700">الإجمالي</span>
          <span class="text-2xl font-extrabold text-slate-900 tabular-nums">${formatMoney(summary.totalAmount)}</span>
        </div>

        <button
          type="button"
          data-complete-sale
          ${summary.items.length === 0 ? 'disabled' : ''}
          class="w-full h-14 rounded-2xl text-base sm:text-lg font-extrabold flex items-center justify-center gap-2 transition shadow-sm ${
            summary.items.length === 0
              ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
              : 'bg-brand-700 hover:bg-brand-800 active:scale-[0.99] text-white cursor-pointer'
          }"
        >
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 6 9 17l-5-5"/>
          </svg>
          <span>تأكيد البيع</span>
        </button>
      </div>
    `;

    return headerHtml + bodyHtml + footerHtml;
  }

  function renderCart() {
    const desk = document.getElementById('desktopCartHost');
    const mob = document.getElementById('mobileCartHost');

    if (desk) desk.innerHTML = buildCartInnerHtml(false);
    if (mob) mob.innerHTML = buildCartInnerHtml(true);

    updateMobileCartBar();
  }

  function updateMobileCartBar() {
    const bar = document.getElementById('mobileCartBar');
    if (!bar) return;

    const summary = getCartSummary();
    const shouldShow = ui.activeTab === 'sale' && summary.totalItems > 0 && !ui.mobileCartOpen;

    document.getElementById('mobileCartCount').textContent = String(summary.totalItems);
    document.getElementById('mobileCartTotal').textContent = formatMoney(summary.totalAmount);

    bar.classList.toggle('opacity-0', !shouldShow);
    bar.classList.toggle('translate-y-4', !shouldShow);
    bar.classList.toggle('pointer-events-none', !shouldShow);
  }

  function openMobileCartDrawer() {
    ui.mobileCartOpen = true;
    document.getElementById('mobileCartDrawer').classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
    updateMobileCartBar();
  }

  function closeMobileCartDrawer() {
    ui.mobileCartOpen = false;
    document.getElementById('mobileCartDrawer').classList.add('hidden');
    document.body.classList.remove('overflow-hidden');
    updateMobileCartBar();
  }

  // ---------- Inventory View Rendering ----------
  function renderInventoryView() {
    const totalCount = state.products.length;
    const lowCount = state.products.filter((p) => p.stock > 0 && p.stock < LOW_STOCK_THRESHOLD).length;
    const outCount = state.products.filter((p) => p.stock <= 0).length;

    document.getElementById('invTotalCount').textContent = String(totalCount);
    document.getElementById('invLowCount').textContent = String(lowCount);
    document.getElementById('invOutCount').textContent = String(outCount);

    // Sync category select options
    const catSelect = document.getElementById('invCategoryFilter');
    const categories = getAllCategories();
    if (ui.invCategory !== 'all' && !categories.includes(ui.invCategory)) {
      ui.invCategory = 'all';
    }
    catSelect.innerHTML =
      `<option value="all">كل الأقسام</option>` +
      categories
        .map(
          (cat) =>
            `<option value="${escapeHtml(cat)}" ${ui.invCategory === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`
        )
        .join('');

    document.getElementById('invStockFilter').value = ui.invStockFilter;

    // Filter products
    const q = normalizeArabic(ui.invSearch);
    const filtered = state.products.filter((p) => {
      if (ui.invCategory !== 'all' && p.category !== ui.invCategory) return false;
      if (ui.invStockFilter === 'low' && p.stock >= LOW_STOCK_THRESHOLD) return false;
      if (ui.invStockFilter === 'out' && p.stock > 0) return false;
      if (ui.invStockFilter === 'ok' && p.stock < LOW_STOCK_THRESHOLD) return false;
      if (!q) return true;
      return normalizeArabic(p.name).includes(q) || normalizeArabic(p.category).includes(q);
    });

    const container = document.getElementById('inventoryContainer');
    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="bg-white rounded-2xl border border-slate-200/90 p-10 text-center">
          <p class="text-base font-extrabold text-slate-800">لا توجد أصناف مطابقة للفلتر</p>
          <p class="text-sm text-slate-500 mt-1">يمكنك إضافة صنف جديد أو تغيير خيارات البحث.</p>
        </div>
      `;
      return;
    }

    const sorted = [...filtered].sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name, 'ar'));

    // Desktop table
    const tableRows = sorted
      .map((p) => {
        const catStyle = getCategoryStyle(p.category);
        const isOut = p.stock <= 0;
        const isLow = !isOut && p.stock < LOW_STOCK_THRESHOLD;
        const stockBadge = isOut
          ? 'bg-rose-100 text-rose-800 border-rose-200'
          : isLow
            ? 'bg-amber-100 text-amber-900 border-amber-200'
            : 'bg-emerald-50 text-emerald-800 border-emerald-200';

        return `
          <tr class="hover:bg-slate-50/80 transition-colors">
            <td class="px-4 py-3.5 font-bold text-slate-900">${escapeHtml(p.name)}</td>
            <td class="px-4 py-3.5">
              <span class="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold border ${catStyle.badge}">${escapeHtml(p.category)}</span>
            </td>
            <td class="px-4 py-3.5 font-extrabold text-brand-800 tabular-nums">${formatMoney(p.price)}</td>
            <td class="px-4 py-3.5">
              <div class="inline-flex items-center gap-1.5">
                <button type="button" data-stock-inc="${escapeHtml(p.id)}" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-brand-100 hover:text-brand-800 font-extrabold text-base flex items-center justify-center cursor-pointer" title="إضافة قطعة">+</button>
                <span class="min-w-14 text-center px-2 py-1 rounded-lg text-sm font-extrabold border tabular-nums ${stockBadge}">${p.stock}</span>
                <button type="button" data-stock-dec="${escapeHtml(p.id)}" ${p.stock <= 0 ? 'disabled' : ''} class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-rose-100 hover:text-rose-700 disabled:opacity-40 font-extrabold text-base flex items-center justify-center cursor-pointer" title="خصم قطعة">−</button>
              </div>
            </td>
            <td class="px-4 py-3.5">
              <div class="flex items-center justify-end gap-1.5">
                <button type="button" data-edit-product="${escapeHtml(p.id)}" class="h-9 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1 cursor-pointer">تعديل</button>
                <button type="button" data-delete-product="${escapeHtml(p.id)}" class="h-9 px-3 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1 cursor-pointer">حذف</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    // Mobile cards
    const mobileCards = sorted
      .map((p) => {
        const catStyle = getCategoryStyle(p.category);
        const isOut = p.stock <= 0;
        const isLow = !isOut && p.stock < LOW_STOCK_THRESHOLD;
        const stockBadge = isOut
          ? 'bg-rose-100 text-rose-800 border-rose-200'
          : isLow
            ? 'bg-amber-100 text-amber-900 border-amber-200'
            : 'bg-emerald-50 text-emerald-800 border-emerald-200';

        return `
          <div class="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-card space-y-3">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="text-[15px] font-bold text-slate-900 leading-snug">${escapeHtml(p.name)}</p>
                <div class="flex items-center gap-2 mt-1.5">
                  <span class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold border ${catStyle.badge}">${escapeHtml(p.category)}</span>
                  <span class="text-sm font-extrabold text-brand-800 tabular-nums">${formatMoney(p.price)}</span>
                </div>
              </div>
              <span class="px-2.5 py-1 rounded-lg text-xs font-extrabold border shrink-0 tabular-nums ${stockBadge}">
                ${isOut ? 'نفدت (0)' : `${p.stock} قطعة`}
              </span>
            </div>

            <div class="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
              <div class="flex items-center gap-1.5">
                <button type="button" data-stock-inc="${escapeHtml(p.id)}" class="w-10 h-10 rounded-xl bg-slate-100 active:bg-brand-100 text-brand-800 font-extrabold text-lg flex items-center justify-center cursor-pointer">+</button>
                <button type="button" data-stock-dec="${escapeHtml(p.id)}" ${p.stock <= 0 ? 'disabled' : ''} class="w-10 h-10 rounded-xl bg-slate-100 active:bg-rose-100 text-slate-700 disabled:opacity-40 font-extrabold text-lg flex items-center justify-center cursor-pointer">−</button>
              </div>
              <div class="flex items-center gap-2">
                <button type="button" data-edit-product="${escapeHtml(p.id)}" class="h-10 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold cursor-pointer">تعديل</button>
                <button type="button" data-delete-product="${escapeHtml(p.id)}" class="h-10 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-extrabold cursor-pointer">حذف</button>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="hidden md:block bg-white rounded-2xl border border-slate-200/90 shadow-card overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-sm text-start">
            <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs font-extrabold">
              <tr>
                <th class="px-4 py-3 text-start">اسم الصنف</th>
                <th class="px-4 py-3 text-start">القسم</th>
                <th class="px-4 py-3 text-start">السعر</th>
                <th class="px-4 py-3 text-start">الكمية بالمخزن</th>
                <th class="px-4 py-3 text-end">إجراءات</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">${tableRows}</tbody>
          </table>
        </div>
      </div>

      <div class="md:hidden space-y-2.5">${mobileCards}</div>
    `;
  }

  function adjustStockInline(productId, delta) {
    const product = getProductById(productId);
    if (!product) return;
    const next = Math.max(0, product.stock + delta);
    if (next === product.stock) return;
    product.stock = next;

    // Keep cart qty within new stock
    const cartLine = ui.cart.find((c) => c.productId === productId);
    if (cartLine) {
      if (product.stock === 0) {
        ui.cart = ui.cart.filter((c) => c.productId !== productId);
      } else if (cartLine.qty > product.stock) {
        cartLine.qty = product.stock;
      }
    }

    saveState();
    renderHeaderAndBadges();
    renderInventoryView();
    renderCart();
  }

  // ---------- Product Modal ----------
  function openProductModal(productId = null) {
    const modal = document.getElementById('productModal');
    const title = document.getElementById('productModalTitle');
    const errorEl = document.getElementById('productFormError');
    errorEl.classList.add('hidden');
    errorEl.textContent = '';

    const existing = productId ? getProductById(productId) : null;
    title.textContent = existing ? 'تعديل بيانات الصنف' : 'إضافة صنف جديد';
    document.getElementById('prodId').value = existing ? existing.id : '';
    document.getElementById('prodName').value = existing ? existing.name : '';
    document.getElementById('prodPrice').value = existing ? existing.price : '';
    document.getElementById('prodStock').value = existing ? existing.stock : '';
    document.getElementById('prodCategory').value = existing ? existing.category : '';

    // Quick category pills inside modal
    const pillsWrap = document.getElementById('modalCategoryPills');
    const suggestions = Array.from(new Set([...DEFAULT_CATEGORIES, ...getAllCategories()]));
    pillsWrap.innerHTML = suggestions
      .map(
        (cat) =>
          `<button type="button" data-pick-category="${escapeHtml(cat)}" class="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 hover:bg-brand-100 hover:text-brand-800 text-slate-700 transition cursor-pointer">${escapeHtml(cat)}</button>`
      )
      .join('');

    modal.classList.remove('hidden');
    setTimeout(() => document.getElementById('prodName').focus(), 80);
  }

  function closeProductModal() {
    document.getElementById('productModal').classList.add('hidden');
  }

  function handleProductFormSubmit(e) {
    e.preventDefault();
    const errorEl = document.getElementById('productFormError');
    const id = document.getElementById('prodId').value.trim();
    const name = document.getElementById('prodName').value.trim();
    const price = Number(document.getElementById('prodPrice').value);
    const stock = Math.floor(Number(document.getElementById('prodStock').value));
    const category = document.getElementById('prodCategory').value.trim();

    if (!name || !category) {
      errorEl.textContent = 'يرجى إدخال اسم الصنف والقسم.';
      errorEl.classList.remove('hidden');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      errorEl.textContent = 'يرجى إدخال سعر صحيح أكبر من صفر.';
      errorEl.classList.remove('hidden');
      return;
    }
    if (!Number.isFinite(stock) || stock < 0) {
      errorEl.textContent = 'يرجى إدخال كمية مخزون صحيحة (0 أو أكثر).';
      errorEl.classList.remove('hidden');
      return;
    }

    if (id) {
      const target = getProductById(id);
      if (target) {
        target.name = name;
        target.price = Math.round(price * 100) / 100;
        target.stock = stock;
        target.category = category;

        const cartLine = ui.cart.find((c) => c.productId === id);
        if (cartLine && cartLine.qty > stock) {
          if (stock === 0) ui.cart = ui.cart.filter((c) => c.productId !== id);
          else cartLine.qty = stock;
        }
        showToast('تم تحديث بيانات الصنف بنجاح', 'success');
      }
    } else {
      state.products.unshift({
        id: generateId('p'),
        name,
        price: Math.round(price * 100) / 100,
        stock,
        category,
      });
      showToast(`تمت إضافة "${name}" إلى الأصناف`, 'success');
    }

    saveState();
    closeProductModal();
    renderHeaderAndBadges();
    renderInventoryView();
    renderSaleCategoryChips();
    renderSaleProducts();
    renderCart();
    if (ui.activeTab === 'report') {
      renderReportView();
    }
  }

  function promptDeleteProduct(productId) {
    const product = getProductById(productId);
    if (!product) return;

    openConfirm({
      title: 'حذف الصنف',
      messageHtml: `هل أنت متأكد من حذف الصنف <strong class="text-slate-900">${escapeHtml(product.name)}</strong> من القائمة والمخزون؟`,
      confirmText: 'حذف نهائياً',
      tone: 'danger',
      onConfirm: () => {
        state.products = state.products.filter((p) => p.id !== productId);
        ui.cart = ui.cart.filter((c) => c.productId !== productId);
        saveState();
        renderHeaderAndBadges();
        renderInventoryView();
        renderSaleCategoryChips();
        renderSaleProducts();
        renderCart();
        showToast(`تم حذف "${product.name}"`, 'success');
      },
    });
  }

  // ---------- End-of-Day Report View ----------
  function renderReportView() {
    const stats = computeDayStats(state.sales);
    const lowStock = getLowStockProducts();

    document.getElementById('reportTotalRevenue').textContent = formatMoney(stats.totalRevenue);
    document.getElementById('reportOrdersCount').textContent = String(stats.ordersCount);
    document.getElementById('reportItemsSoldCount').textContent = String(stats.totalPieces);
    document.getElementById('reportLowStockCount').textContent = String(lowStock.length);

    const avgEl = document.getElementById('reportAvgOrder');
    avgEl.textContent =
      stats.ordersCount > 0
        ? `متوسط الفاتورة: ${formatMoney(stats.totalRevenue / stats.ordersCount)}`
        : '';

    // Low stock alerts
    const lowSection = document.getElementById('reportLowStockSection');
    const lowList = document.getElementById('reportLowStockList');
    if (lowStock.length === 0) {
      lowSection.className = 'bg-emerald-50/70 rounded-2xl border border-emerald-200 p-4 sm:p-5';
      lowList.innerHTML = `<p class="text-sm font-bold text-emerald-800">ممتاز! جميع الأصناف متوفرة بكمية 5 قطع فأكثر.</p>`;
    } else {
      lowSection.className = 'bg-amber-50/80 rounded-2xl border border-amber-200 p-4 sm:p-5';
      lowList.innerHTML = `
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          ${lowStock
            .map((p) => {
              const isOut = p.stock <= 0;
              return `
                <div class="bg-white rounded-xl border ${isOut ? 'border-rose-300' : 'border-amber-200'} px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <p class="text-sm font-bold text-slate-900 truncate">${escapeHtml(p.name)}</p>
                    <p class="text-xs font-semibold ${isOut ? 'text-rose-700' : 'text-amber-800'} tabular-nums">
                      ${isOut ? 'نفدت الكمية (0)' : `متبقي ${p.stock} ${p.stock === 1 ? 'قطعة' : 'قطع'}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-edit-product="${escapeHtml(p.id)}"
                    class="no-print shrink-0 h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-brand-100 hover:text-brand-800 text-xs font-bold cursor-pointer"
                  >تزويد</button>
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    }

    // Items sold summary table
    const tableWrap = document.getElementById('reportSoldTableContainer');
    if (stats.itemsSummary.length === 0) {
      tableWrap.innerHTML = `
        <div class="p-10 text-center">
          <p class="text-base font-extrabold text-slate-700">لا توجد مبيعات مسجلة اليوم حتى الآن</p>
          <p class="text-sm text-slate-500 mt-1">ابدأ من شاشة "تسجيل البيع" لتظهر الأصناف المباعة هنا تلقائياً.</p>
        </div>
      `;
    } else {
      tableWrap.innerHTML = `
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs font-extrabold">
              <tr>
                <th class="px-4 py-3 text-start">اسم الصنف</th>
                <th class="px-4 py-3 text-center">الكمية المباعة</th>
                <th class="px-4 py-3 text-end">الإجمالي</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${stats.itemsSummary
                .map(
                  (row) => `
                    <tr>
                      <td class="px-4 py-3 font-bold text-slate-900">${escapeHtml(row.name)}</td>
                      <td class="px-4 py-3 text-center font-extrabold text-slate-700 tabular-nums">${row.qty}</td>
                      <td class="px-4 py-3 text-end font-extrabold text-brand-800 tabular-nums">${formatMoney(row.total)}</td>
                    </tr>
                  `
                )
                .join('')}
            </tbody>
            <tfoot class="bg-slate-50 border-t-2 border-slate-200 font-extrabold text-slate-900">
              <tr>
                <td class="px-4 py-3">الإجمالي الكلي</td>
                <td class="px-4 py-3 text-center tabular-nums">${stats.totalPieces}</td>
                <td class="px-4 py-3 text-end text-brand-800 tabular-nums">${formatMoney(stats.totalRevenue)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      `;
    }

    // Invoices list
    document.getElementById('reportInvoicesBadge').textContent = `${stats.ordersCount} فاتورة`;
    const invList = document.getElementById('reportInvoicesList');
    if (state.sales.length === 0) {
      invList.innerHTML = `<div class="p-6 text-center text-sm font-semibold text-slate-400">لا توجد فواتير مسجلة اليوم.</div>`;
    } else {
      invList.innerHTML = `
        <div class="divide-y divide-slate-100">
          ${state.sales
            .map((order) => {
              const expanded = ui.expandedInvoiceId === order.id;
              const pieces = (order.items || []).reduce((sum, it) => sum + (it.qty || 0), 0);
              return `
                <div class="px-4 sm:px-5 py-3">
                  <div class="flex items-center justify-between gap-3">
                    <button type="button" data-toggle-invoice="${escapeHtml(order.id)}" class="flex-1 text-start flex items-center justify-between gap-3 cursor-pointer">
                      <div class="flex items-center gap-3 min-w-0">
                        <span class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-extrabold tabular-nums shrink-0">#${order.orderNumber}</span>
                        <div class="min-w-0">
                          <p class="text-sm font-bold text-slate-900 tabular-nums">${formatTime(order.timestamp)} — ${pieces} قطعة</p>
                          <p class="text-xs text-slate-500 truncate">${escapeHtml((order.items || []).map((i) => `${i.name} (${i.qty})`).join('، '))}</p>
                        </div>
                      </div>
                      <span class="text-sm sm:text-base font-extrabold text-brand-800 tabular-nums shrink-0">${formatMoney(order.total)}</span>
                    </button>
                    <button
                      type="button"
                      data-void-invoice="${escapeHtml(order.id)}"
                      class="no-print h-8 px-2.5 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 shrink-0 cursor-pointer"
                      title="إلغاء الفاتورة وإرجاع المخزون"
                    >إلغاء</button>
                  </div>

                  ${
                    expanded
                      ? `
                        <div class="mt-3 bg-slate-50 rounded-xl border border-slate-200/80 p-3 space-y-1.5 text-xs">
                          ${(order.items || [])
                            .map(
                              (it) => `
                                <div class="flex items-center justify-between gap-2 font-semibold text-slate-700">
                                  <span>${escapeHtml(it.name)} × ${it.qty}</span>
                                  <span class="tabular-nums font-bold text-slate-900">${formatMoney(it.subtotal)}</span>
                                </div>
                              `
                            )
                            .join('')}
                        </div>
                      `
                      : ''
                  }
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    }

    // Archived days history
    const historySec = document.getElementById('reportHistorySection');
    const historyList = document.getElementById('reportHistoryList');
    if (state.history.length === 0) {
      historySec.classList.add('hidden');
    } else {
      historySec.classList.remove('hidden');
      document.getElementById('reportHistoryBadge').textContent = `${state.history.length} يوم`;
      historyList.innerHTML = `
        <div class="divide-y divide-slate-100">
          ${state.history
            .map((entry) => {
              const expanded = ui.expandedHistoryId === entry.id;
              return `
                <div class="px-4 sm:px-5 py-3.5">
                  <div class="flex items-center justify-between gap-2">
                    <button type="button" data-toggle-history="${escapeHtml(entry.id)}" class="flex-1 text-start flex items-center justify-between gap-3 cursor-pointer">
                      <div>
                        <p class="text-sm font-extrabold text-slate-900">${escapeHtml(formatArabicDate(entry.date))}</p>
                        <p class="text-xs font-semibold text-slate-500 tabular-nums">${entry.ordersCount} فاتورة • ${entry.totalPieces} قطعة</p>
                      </div>
                      <span class="text-sm sm:text-base font-extrabold text-emerald-800 tabular-nums">${formatMoney(entry.totalRevenue)}</span>
                    </button>
                    <button
                      type="button"
                      data-export-history="${escapeHtml(entry.id)}"
                      class="h-8 px-3 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-700 text-xs font-bold shrink-0 cursor-pointer"
                    >CSV</button>
                  </div>
                  ${
                    expanded && Array.isArray(entry.itemsSummary)
                      ? `
                        <div class="mt-3 bg-slate-50 rounded-xl border border-slate-200/80 p-3 space-y-1.5 text-xs">
                          ${entry.itemsSummary
                            .map(
                              (row) => `
                                <div class="flex items-center justify-between gap-2 font-semibold text-slate-700">
                                  <span>${escapeHtml(row.name)} × ${row.qty}</span>
                                  <span class="tabular-nums font-bold text-slate-900">${formatMoney(row.total)}</span>
                                </div>
                              `
                            )
                            .join('')}
                        </div>
                      `
                      : ''
                  }
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    }
  }

  function promptVoidInvoice(orderId) {
    const order = state.sales.find((s) => s.id === orderId);
    if (!order) return;

    openConfirm({
      title: `إلغاء فاتورة #${order.orderNumber}`,
      messageHtml: `سيتم حذف الفاتورة بقيمة <strong class="text-slate-900">${formatMoney(order.total)}</strong> وإرجاع كميات أصنافها إلى المخزون تلقائياً.`,
      confirmText: 'إلغاء وإرجاع المخزون',
      tone: 'danger',
      onConfirm: () => {
        for (const item of order.items || []) {
          const prod = getProductById(item.productId);
          if (prod) prod.stock += item.qty;
        }
        state.sales = state.sales.filter((s) => s.id !== orderId);
        if (ui.expandedInvoiceId === orderId) ui.expandedInvoiceId = null;
        saveState();
        renderHeaderAndBadges();
        renderReportView();
        renderSaleProducts();
        showToast(`تم إلغاء فاتورة #${order.orderNumber} وإرجاع المخزون`, 'success');
      },
    });
  }

  // ---------- CSV / Excel Export (UTF-8 BOM for Arabic Excel support) ----------
  function csvCell(val) {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function downloadCsvFile(filename, rows) {
    const csvContent = '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportDayCsv(dateStr, stats, salesList = null) {
    const rows = [
      ['تقرير مبيعات السوبر ماركت اليومية'],
      ['التاريخ', dateStr],
      ['إجمالي المبيعات (ج.م)', formatPlainNumber(stats.totalRevenue)],
      ['عدد الفواتير', stats.ordersCount],
      ['إجمالي القطع المباعة', stats.totalPieces],
      [],
      ['اسم الصنف', 'الكمية المباعة', 'الإجمالي (ج.م)'],
    ];

    for (const row of stats.itemsSummary) {
      rows.push([row.name, row.qty, formatPlainNumber(row.total)]);
    }

    rows.push(['الإجمالي الكلي', stats.totalPieces, formatPlainNumber(stats.totalRevenue)]);

    if (salesList && salesList.length > 0) {
      rows.push([]);
      rows.push(['تفاصيل الفواتير']);
      rows.push(['رقم الفاتورة', 'الوقت', 'عدد القطع', 'الأصناف', 'الإجمالي (ج.م)']);
      for (const order of salesList) {
        const pieces = (order.items || []).reduce((s, it) => s + (it.qty || 0), 0);
        const desc = (order.items || []).map((i) => `${i.name} (${i.qty})`).join(' | ');
        rows.push([`#${order.orderNumber}`, formatTime(order.timestamp), pieces, desc, formatPlainNumber(order.total)]);
      }
    }

    downloadCsvFile(`sales-report-${dateStr}.csv`, rows);
    showToast('تم تحميل ملف التقرير (CSV / Excel)', 'success');
  }

  function handleExportTodayCsv() {
    const stats = computeDayStats(state.sales);
    exportDayCsv(state.currentDayDate, stats, state.sales);
  }

  function handleCloseDay() {
    const stats = computeDayStats(state.sales);

    if (stats.ordersCount === 0) {
      openConfirm({
        title: 'بدء يوم جديد',
        messageHtml: `لا توجد مبيعات مسجلة في اليوم الحالي. هل تريد تحديث تاريخ اليوم وبدء يوم جديد مع الاحتفاظ بجميع الأصناف والمخزون؟`,
        confirmText: 'بدء يوم جديد',
        tone: 'brand',
        onConfirm: () => {
          state.currentDayDate = getTodayKey();
          state.nextOrderNumber = 1;
          ui.cart = [];
          ui.cashPaid = '';
          saveState();
          renderHeaderAndBadges();
          renderReportView();
          renderCart();
          showToast('تم بدء يوم عمل جديد بنجاح', 'success');
        },
      });
      return;
    }

    openConfirm({
      title: 'تقفيل اليوم / بدء يوم جديد',
      messageHtml: `
        سيتم حفظ تقرير اليوم في الأرشيف وتصفير فواتير اليوم فقط (مع الاحتفاظ الكامل بالأصناف والمخزون الحالي):
        <div class="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-sm font-bold text-slate-800">
          <div class="flex justify-between"><span>إجمالي المبيعات:</span><span class="text-brand-800 tabular-nums">${formatMoney(stats.totalRevenue)}</span></div>
          <div class="flex justify-between"><span>عدد الفواتير:</span><span class="tabular-nums">${stats.ordersCount}</span></div>
          <div class="flex justify-between"><span>القطع المباعة:</span><span class="tabular-nums">${stats.totalPieces}</span></div>
        </div>
      `,
      confirmText: 'تقفيل اليوم الآن',
      tone: 'danger',
      onConfirm: () => {
        state.history.unshift({
          id: generateId('day'),
          date: state.currentDayDate,
          closedAt: new Date().toISOString(),
          totalRevenue: stats.totalRevenue,
          ordersCount: stats.ordersCount,
          totalPieces: stats.totalPieces,
          itemsSummary: stats.itemsSummary,
        });

        state.sales = [];
        state.nextOrderNumber = 1;
        state.currentDayDate = getTodayKey();
        ui.cart = [];
        ui.cashPaid = '';
        ui.expandedInvoiceId = null;

        saveState();
        renderHeaderAndBadges();
        renderReportView();
        renderSaleProducts();
        renderCart();
        showToast('تم تقفيل اليوم وحفظه في الأرشيف وبدء يوم جديد', 'success');
      },
    });
  }

  // ---------- Event Binding ----------
  function bindEvents() {
    // Tab switches
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
    });

    document.getElementById('headerRevenueBtn').addEventListener('click', () => setActiveTab('report'));

    // Sale search
    const saleSearch = document.getElementById('saleSearchInput');
    const saleClear = document.getElementById('saleSearchClear');
    saleSearch.addEventListener('input', (e) => {
      ui.saleSearch = e.target.value;
      saleClear.classList.toggle('hidden', !ui.saleSearch);
      renderSaleProducts();
    });
    saleClear.addEventListener('click', () => {
      ui.saleSearch = '';
      saleSearch.value = '';
      saleClear.classList.add('hidden');
      renderSaleProducts();
      saleSearch.focus();
    });

    // Inventory filters
    document.getElementById('invSearchInput').addEventListener('input', (e) => {
      ui.invSearch = e.target.value;
      renderInventoryView();
    });
    document.getElementById('invCategoryFilter').addEventListener('change', (e) => {
      ui.invCategory = e.target.value;
      renderInventoryView();
    });
    document.getElementById('invStockFilter').addEventListener('change', (e) => {
      ui.invStockFilter = e.target.value;
      renderInventoryView();
    });

    document.querySelectorAll('[data-inv-filter-shortcut]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.invFilterShortcut;
        ui.invStockFilter = ui.invStockFilter === mode ? 'all' : mode;
        renderInventoryView();
      });
    });

    // Add product
    document.getElementById('btnAddProduct').addEventListener('click', () => openProductModal(null));
    document.getElementById('productForm').addEventListener('submit', handleProductFormSubmit);

    // Report actions
    document.getElementById('btnExportCsv').addEventListener('click', handleExportTodayCsv);
    document.getElementById('btnPrintReport').addEventListener('click', () => window.print());
    document.getElementById('btnCloseDay').addEventListener('click', handleCloseDay);

    // Mobile cart drawer
    document.getElementById('btnOpenMobileCart').addEventListener('click', openMobileCartDrawer);
    document.getElementById('mobileCartBackdrop').addEventListener('click', closeMobileCartDrawer);

    // Confirm dialog buttons
    document.getElementById('confirmOkBtn').addEventListener('click', () => {
      const fn = confirmCallback;
      closeConfirm();
      if (typeof fn === 'function') fn();
    });
    document.getElementById('confirmCancelBtn').addEventListener('click', closeConfirm);
    document.getElementById('confirmBackdrop').addEventListener('click', closeConfirm);

    // Close modals with data-close-modal
    document.querySelectorAll('[data-close-modal]').forEach((el) => {
      el.addEventListener('click', () => {
        if (el.dataset.closeModal === 'productModal') closeProductModal();
      });
    });

    // Escape key closes open overlays
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeConfirm();
        closeProductModal();
        if (ui.mobileCartOpen) closeMobileCartDrawer();
      }
    });

    // Cash input inside cart (live change calc without re-rendering input focus)
    document.addEventListener('input', (e) => {
      const cashInput = e.target.closest('[data-cash-input]');
      if (!cashInput) return;
      ui.cashPaid = cashInput.value;

      const summary = getCartSummary();
      const val = parseFloat(ui.cashPaid);
      const resultBox = cashInput.parentElement.querySelector('div');
      if (!resultBox) return;

      if (ui.cashPaid === '' || !Number.isFinite(val) || val < 0) {
        resultBox.innerHTML = `<span class="text-slate-400">أدخل المبلغ المدفوع</span>`;
      } else {
        const diff = Math.round((val - summary.totalAmount) * 100) / 100;
        resultBox.innerHTML =
          diff < 0
            ? `<span class="text-rose-600 tabular-nums">ناقص ${formatMoney(Math.abs(diff))}</span>`
            : `<span class="text-emerald-700 text-sm tabular-nums">الباقي: ${formatMoney(diff)}</span>`;
      }
    });

    // Delegated clicks for dynamic elements
    document.addEventListener('click', (e) => {
      const catBtn = e.target.closest('[data-sale-cat]');
      if (catBtn) {
        ui.saleCategory = catBtn.dataset.saleCat;
        renderSaleCategoryChips();
        renderSaleProducts();
        return;
      }

      const addProdBtn = e.target.closest('[data-add-product]');
      if (addProdBtn && !addProdBtn.disabled) {
        addToCart(addProdBtn.dataset.addProduct);
        return;
      }

      if (e.target.closest('#btnResetSaleFilters')) {
        ui.saleSearch = '';
        ui.saleCategory = 'all';
        document.getElementById('saleSearchInput').value = '';
        document.getElementById('saleSearchClear').classList.add('hidden');
        renderSaleCategoryChips();
        renderSaleProducts();
        return;
      }

      if (e.target.closest('#btnGoAddProduct')) {
        setActiveTab('inventory');
        openProductModal(null);
        return;
      }

      const cartInc = e.target.closest('[data-cart-inc]');
      if (cartInc) {
        changeCartQty(cartInc.dataset.cartInc, 1);
        return;
      }

      const cartDec = e.target.closest('[data-cart-dec]');
      if (cartDec) {
        changeCartQty(cartDec.dataset.cartDec, -1);
        return;
      }

      const cartRem = e.target.closest('[data-cart-remove]');
      if (cartRem) {
        removeFromCart(cartRem.dataset.cartRemove);
        return;
      }

      if (e.target.closest('[data-cart-clear]')) {
        clearCart();
        return;
      }

      if (e.target.closest('[data-complete-sale]')) {
        completeSale();
        return;
      }

      if (e.target.closest('[data-toggle-change]')) {
        ui.showChangeCalc = !ui.showChangeCalc;
        renderCart();
        return;
      }

      if (e.target.closest('[data-close-mobile-cart]')) {
        closeMobileCartDrawer();
        return;
      }

      const stockInc = e.target.closest('[data-stock-inc]');
      if (stockInc) {
        adjustStockInline(stockInc.dataset.stockInc, 1);
        return;
      }

      const stockDec = e.target.closest('[data-stock-dec]');
      if (stockDec) {
        adjustStockInline(stockDec.dataset.stockDec, -1);
        return;
      }

      const editBtn = e.target.closest('[data-edit-product]');
      if (editBtn) {
        openProductModal(editBtn.dataset.editProduct);
        return;
      }

      const delBtn = e.target.closest('[data-delete-product]');
      if (delBtn) {
        promptDeleteProduct(delBtn.dataset.deleteProduct);
        return;
      }

      const pickCat = e.target.closest('[data-pick-category]');
      if (pickCat) {
        document.getElementById('prodCategory').value = pickCat.dataset.pickCategory;
        return;
      }

      const toggleInv = e.target.closest('[data-toggle-invoice]');
      if (toggleInv) {
        const id = toggleInv.dataset.toggleInvoice;
        ui.expandedInvoiceId = ui.expandedInvoiceId === id ? null : id;
        renderReportView();
        return;
      }

      const voidInv = e.target.closest('[data-void-invoice]');
      if (voidInv) {
        promptVoidInvoice(voidInv.dataset.voidInvoice);
        return;
      }

      const toggleHist = e.target.closest('[data-toggle-history]');
      if (toggleHist) {
        const id = toggleHist.dataset.toggleHistory;
        ui.expandedHistoryId = ui.expandedHistoryId === id ? null : id;
        renderReportView();
        return;
      }

      const exportHist = e.target.closest('[data-export-history]');
      if (exportHist) {
        const entry = state.history.find((h) => h.id === exportHist.dataset.exportHistory);
        if (entry) {
          exportDayCsv(entry.date, {
            totalRevenue: entry.totalRevenue,
            ordersCount: entry.ordersCount,
            totalPieces: entry.totalPieces,
            itemsSummary: entry.itemsSummary || [],
          });
        }
      }
    });
  }

  // ---------- Init ----------
  function init() {
    bindEvents();
    renderHeaderAndBadges();
    setActiveTab('sale');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

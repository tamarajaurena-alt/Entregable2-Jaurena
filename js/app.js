/*
  Entregable 2 (Coderhouse) - JS + DOM + Eventos + LocalStorage
  - Interacción completa desde HTML (sin consola)
  - Render dinámico de productos y carrito
  - Persistencia de productos agregados por el usuario + carrito en localStorage
*/

// ---- Helpers ----
const $ = (selector) => document.querySelector(selector);

const moneyARS = (value) => {
  // Formato simple ARS
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(value);
};

const uid = () => {
  return "u" + Math.random().toString(16).slice(2) + Date.now().toString(16);
};

// ---- LocalStorage keys ----
const LS_KEYS = {
  catalog: 'ent2_catalog',
  cart: 'ent2_cart',
  history: 'ent2_history'
};

// ---- State ----
let catalog = [];   // [{id,name,price,category}]
let cart = [];      // [{id,name,price,qty}]
let history = [];   // [string]

// ---- DOM refs ----
const productsGrid = $('#productsGrid');
const searchInput = $('#searchInput');
const sortSelect = $('#sortSelect');
const statusBox = $('#status');

const cartList = $('#cartList');
const cartEmpty = $('#cartEmpty');
const cartTotal = $('#cartTotal');
const cartCount = $('#cartCount');
const clearCartBtn = $('#clearCartBtn');
const checkoutBtn = $('#checkoutBtn');

const addProductForm = $('#addProductForm');
const nameInput = $('#nameInput');
const priceInput = $('#priceInput');
const categoryInput = $('#categoryInput');
const resetProductsBtn = $('#resetProductsBtn');

const historyList = $('#historyList');

// Modal
const modal = $('#modal');
const modalTitle = $('#modalTitle');
const modalBody = $('#modalBody');
const modalOkBtn = $('#modalOkBtn');
const modalCloseBtn = $('#modalCloseBtn');

function openModal(title, html) {
  modalTitle.textContent = title;
  modalBody.innerHTML = html;
  modal.setAttribute('aria-hidden', 'false');
}

function closeModal() {
  modal.setAttribute('aria-hidden', 'true');
}

// ---- Storage ----
function saveLS() {
  localStorage.setItem(LS_KEYS.catalog, JSON.stringify(catalog));
  localStorage.setItem(LS_KEYS.cart, JSON.stringify(cart));
  localStorage.setItem(LS_KEYS.history, JSON.stringify(history.slice(0, 12)));
}

function loadLS() {
  const catRaw = localStorage.getItem(LS_KEYS.catalog);
  const cartRaw = localStorage.getItem(LS_KEYS.cart);
  const histRaw = localStorage.getItem(LS_KEYS.history);

  if (catRaw) catalog = JSON.parse(catRaw);
  if (cartRaw) cart = JSON.parse(cartRaw);
  if (histRaw) history = JSON.parse(histRaw);
}

// ---- History (sin consola) ----
function pushHistory(message) {
  const time = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  history.unshift(`${time} — ${message}`);
  history = history.slice(0, 12);
  saveLS();
  renderHistory();
}

function renderHistory() {
  historyList.innerHTML = '';
  if (history.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'Todavía no hay acciones.';
    historyList.appendChild(li);
    return;
  }

  history.forEach((item) => {
    const li = document.createElement('li');
    li.textContent = item;
    historyList.appendChild(li);
  });
}

// ---- Status ----
let statusTimer = null;
function showStatus(text) {
  statusBox.textContent = text;
  statusBox.style.display = 'block';
  if (statusTimer) clearTimeout(statusTimer);
  statusTimer = setTimeout(() => {
    statusBox.style.display = 'none';
  }, 2500);
}

// ---- Catalog / Products rendering ----
function getFilteredSortedCatalog() {
  const q = searchInput.value.trim().toLowerCase();

  let list = catalog.filter((p) => {
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
  });

  const sort = sortSelect.value;
  if (sort === 'priceAsc') list.sort((a, b) => a.price - b.price);
  if (sort === 'priceDesc') list.sort((a, b) => b.price - a.price);
  if (sort === 'nameAsc') list.sort((a, b) => a.name.localeCompare(b.name, 'es'));

  return list;
}

function renderProducts() {
  const list = getFilteredSortedCatalog();
  productsGrid.innerHTML = '';

  if (list.length === 0) {
    const box = document.createElement('div');
    box.className = 'empty';
    box.innerHTML = '<p>No se encontraron productos con ese filtro.</p>';
    productsGrid.appendChild(box);
    return;
  }

  list.forEach((p) => {
    const card = document.createElement('article');
    card.className = 'product';

    const name = document.createElement('h3');
    name.className = 'product__name';
    name.textContent = p.name;

    const meta = document.createElement('div');
    meta.className = 'product__meta';

    const cat = document.createElement('span');
    cat.className = 'tag';
    cat.textContent = p.category;

    const idTag = document.createElement('span');
    idTag.className = 'tag';
    idTag.textContent = p.id;

    meta.appendChild(cat);
    meta.appendChild(idTag);

    const price = document.createElement('div');
    price.className = 'price';
    price.textContent = moneyARS(p.price);

    const btn = document.createElement('button');
    btn.className = 'btn';
    btn.type = 'button';
    btn.textContent = 'Agregar al carrito';
    btn.addEventListener('click', () => addToCart(p.id));

    card.appendChild(name);
    card.appendChild(meta);
    card.appendChild(price);
    card.appendChild(btn);

    productsGrid.appendChild(card);
  });
}

// ---- Cart ----
function addToCart(productId) {
  const product = catalog.find((p) => p.id === productId);
  if (!product) return;

  const found = cart.find((i) => i.id === productId);
  if (found) {
    found.qty += 1;
  } else {
    cart.push({ id: product.id, name: product.name, price: product.price, qty: 1 });
  }

  saveLS();
  renderCart();
  showStatus(`Se agregó “${product.name}” al carrito.`);
  pushHistory(`Agregó al carrito: ${product.name}`);
}

function changeQty(productId, delta) {
  const item = cart.find((i) => i.id === productId);
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter((i) => i.id !== productId);
    pushHistory(`Eliminó del carrito: ${item.name}`);
  } else {
    pushHistory(`Cambió cantidad: ${item.name} (x${item.qty})`);
  }

  saveLS();
  renderCart();
}

function removeItem(productId) {
  const item = cart.find((i) => i.id === productId);
  cart = cart.filter((i) => i.id !== productId);
  saveLS();
  renderCart();
  if (item) {
    showStatus(`Se quitó “${item.name}”.`);
    pushHistory(`Quitó del carrito: ${item.name}`);
  }
}

function calcTotal() {
  return cart.reduce((acc, i) => acc + i.price * i.qty, 0);
}

function renderCart() {
  cartList.innerHTML = '';

  const totalItems = cart.reduce((acc, i) => acc + i.qty, 0);
  cartCount.textContent = String(totalItems);

  if (cart.length === 0) {
    cartEmpty.style.display = 'block';
    cartList.style.display = 'none';
    cartTotal.textContent = moneyARS(0);
    return;
  }

  cartEmpty.style.display = 'none';
  cartList.style.display = 'flex';

  cart.forEach((item) => {
    const li = document.createElement('li');
    li.className = 'cart__item';

    const left = document.createElement('div');
    left.className = 'cart__left';

    const name = document.createElement('strong');
    name.textContent = item.name;

    const meta = document.createElement('div');
    meta.className = 'muted small';
    meta.textContent = `${item.id} • ${moneyARS(item.price)} c/u`;

    left.appendChild(name);
    left.appendChild(meta);

    const right = document.createElement('div');
    right.className = 'cart__right';

    const qty = document.createElement('div');
    qty.className = 'qty';

    const minus = document.createElement('button');
    minus.type = 'button';
    minus.textContent = '−';
    minus.addEventListener('click', () => changeQty(item.id, -1));

    const qtyText = document.createElement('span');
    qtyText.textContent = `x${item.qty}`;

    const plus = document.createElement('button');
    plus.type = 'button';
    plus.textContent = '+';
    plus.addEventListener('click', () => changeQty(item.id, +1));

    qty.appendChild(minus);
    qty.appendChild(qtyText);
    qty.appendChild(plus);

    const subtotal = document.createElement('div');
    subtotal.className = 'price';
    subtotal.textContent = moneyARS(item.price * item.qty);

    const remove = document.createElement('button');
    remove.className = 'btn btn--danger';
    remove.type = 'button';
    remove.textContent = 'Quitar';
    remove.addEventListener('click', () => removeItem(item.id));

    right.appendChild(qty);
    right.appendChild(subtotal);
    right.appendChild(remove);

    li.appendChild(left);
    li.appendChild(right);

    cartList.appendChild(li);
  });

  cartTotal.textContent = moneyARS(calcTotal());
}

function clearCart() {
  if (cart.length === 0) {
    showStatus('El carrito ya está vacío.');
    return;
  }
  cart = [];
  saveLS();
  renderCart();
  showStatus('Carrito vaciado.');
  pushHistory('Vació el carrito');
}

function checkout() {
  if (cart.length === 0) {
    openModal('Carrito vacío', '<p>Agregá al menos un producto para finalizar la compra.</p>');
    return;
  }

  const total = calcTotal();
  const items = cart.map((i) => `<li>${i.name} <span class="muted">(x${i.qty})</span></li>`).join('');

  openModal(
    'Compra finalizada (simulador)',
    `
      <p>¡Listo! Guardamos tu compra en el historial.</p>
      <p><strong>Total:</strong> ${moneyARS(total)}</p>
      <p><strong>Items:</strong></p>
      <ul>${items}</ul>
      <p class="muted small">Esta acción no procesa pagos reales.</p>
    `
  );

  pushHistory(`Finalizó compra: ${moneyARS(total)}`);
  cart = [];
  saveLS();
  renderCart();
}

// ---- Add product (usuario) ----
function addProductFromForm(e) {
  e.preventDefault();

  const name = nameInput.value.trim();
  const price = Number(priceInput.value);
  const category = categoryInput.value;

  if (name.length < 2 || !Number.isFinite(price) || price <= 0) {
    openModal('Datos inválidos', '<p>Revisá el nombre y el precio antes de guardar.</p>');
    return;
  }

  // Evitar duplicados por nombre (simple)
  const exists = catalog.some((p) => p.name.toLowerCase() === name.toLowerCase());
  if (exists) {
    openModal('Producto repetido', '<p>Ya existe un producto con ese nombre. Probá con otro.</p>');
    return;
  }

  const newProduct = { id: uid(), name, price, category };
  catalog.push(newProduct);

  saveLS();
  renderProducts();
  showStatus(`Producto guardado: “${name}”.`);
  pushHistory(`Agregó producto nuevo: ${name}`);

  addProductForm.reset();
  categoryInput.value = 'Indumentaria';
}

async function resetCatalogToInitial() {
  // Cargamos el JSON sugerido (carpeta json)
  try {
    const res = await fetch('json/products.json');
    if (!res.ok) throw new Error('No se pudo leer products.json');
    const data = await res.json();
    catalog = data;
    saveLS();
    renderProducts();
    showStatus('Catálogo restaurado al inicial.');
    pushHistory('Restauró el catálogo inicial');
  } catch (err) {
    openModal('Error', '<p>No se pudo restaurar el catálogo. Verificá que exista <code>json/products.json</code>.</p>');
  }
}

// ---- Init ----
async function init() {
  loadLS();

  // Si no hay catálogo aún, lo traemos del JSON local.
  if (!catalog || catalog.length === 0) {
    await resetCatalogToInitial();
  }

  renderProducts();
  renderCart();
  renderHistory();

  // Eventos
  searchInput.addEventListener('input', () => {
    renderProducts();
  });

  sortSelect.addEventListener('change', () => {
    renderProducts();
    pushHistory(`Cambió orden: ${sortSelect.options[sortSelect.selectedIndex].text}`);
  });

  addProductForm.addEventListener('submit', addProductFromForm);

  resetProductsBtn.addEventListener('click', () => {
    openModal(
      'Restaurar catálogo',
      '<p>Esto elimina los productos agregados por el usuario y vuelve al catálogo inicial.</p>'
    );

    // Confirmación simple con el mismo modal
    modalOkBtn.onclick = async () => {
      closeModal();
      // También vaciamos carrito para evitar IDs que ya no existan
      cart = [];
      history = [];
      localStorage.removeItem(LS_KEYS.catalog);
      localStorage.removeItem(LS_KEYS.cart);
      localStorage.removeItem(LS_KEYS.history);
      await resetCatalogToInitial();
      renderCart();
      renderHistory();
    };
  });

  clearCartBtn.addEventListener('click', clearCart);
  checkoutBtn.addEventListener('click', checkout);

  // Modal close
  modalCloseBtn.addEventListener('click', closeModal);
  modalOkBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    const el = e.target;
    if (el && el.dataset && el.dataset.close === 'true') closeModal();
  });

  pushHistory('App iniciada');
}

init();

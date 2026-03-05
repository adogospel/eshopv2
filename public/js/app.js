/* ===== CONFIG ===== */
const API = 'http://localhost:5000/api';
const SESSION_ID = (() => {
  let id = localStorage.getItem('session_id');
  if (!id) { id = 'sess_' + Math.random().toString(36).slice(2); localStorage.setItem('session_id', id); }
  return id;
})();
let currentUser = JSON.parse(localStorage.getItem('user') || 'null');
let cartData = [];
let allProducts = [];

/* ===== LOADER ===== */
window.addEventListener('load', () => {
  setTimeout(() => {
    document.getElementById('loader').classList.add('hidden');
    initReveal();
    animateStats();
  }, 1800);
});

/* ===== CURSOR ===== */
const cursor = document.getElementById('cursor');
const follower = document.getElementById('cursor-follower');
let mouseX = 0, mouseY = 0, followerX = 0, followerY = 0;
document.addEventListener('mousemove', e => { mouseX = e.clientX; mouseY = e.clientY; });
function animateCursor() {
  followerX += (mouseX - followerX) * 0.12;
  followerY += (mouseY - followerY) * 0.12;
  cursor.style.left = mouseX + 'px'; cursor.style.top = mouseY + 'px';
  follower.style.left = followerX + 'px'; follower.style.top = followerY + 'px';
  requestAnimationFrame(animateCursor);
}
animateCursor();
document.querySelectorAll('a, button, .product-card, .filter-btn').forEach(el => {
  el.addEventListener('mouseenter', () => { cursor.style.width = '16px'; cursor.style.height = '16px'; follower.style.width = '50px'; follower.style.height = '50px'; follower.style.borderColor = 'rgba(255,106,0,0.4)'; });
  el.addEventListener('mouseleave', () => { cursor.style.width = '10px'; cursor.style.height = '10px'; follower.style.width = '36px'; follower.style.height = '36px'; follower.style.borderColor = 'var(--orange)'; });
});

/* ===== TOAST ===== */
function showToast(msg, icon = 'bx-check-circle', type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<i class='bx ${icon}'></i><span>${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('out');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

/* ===== HEADER ===== */
const header = document.getElementById('header');
window.addEventListener('scroll', () => {
  header.classList.toggle('scrolled', window.scrollY > 60);
  // Active nav link
  document.querySelectorAll('section[id]').forEach(sec => {
    const top = sec.offsetTop - 100;
    if (window.scrollY >= top && window.scrollY < top + sec.offsetHeight) {
      document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
      const link = document.querySelector(`.nav-link[href="#${sec.id}"]`);
      if (link) link.classList.add('active');
    }
  });
});

/* ===== MOBILE MENU ===== */
const menuToggle = document.getElementById('menu-toggle');
const navbar = document.getElementById('navbar');
menuToggle.addEventListener('click', () => {
  navbar.classList.toggle('open');
  menuToggle.querySelector('i').className = navbar.classList.contains('open') ? 'bx bx-x' : 'bx bx-menu';
});
document.querySelectorAll('.nav-link').forEach(l => l.addEventListener('click', () => { navbar.classList.remove('open'); menuToggle.querySelector('i').className = 'bx bx-menu'; }));

/* ===== STATS COUNTER ===== */
function animateStats() {
  document.querySelectorAll('.stat-num').forEach(el => {
    const target = parseInt(el.getAttribute('data-target'));
    let current = 0;
    const step = target / 60;
    const timer = setInterval(() => {
      current = Math.min(current + step, target);
      el.textContent = Math.floor(current).toLocaleString();
      if (current >= target) clearInterval(timer);
    }, 24);
  });
}

/* ===== REVEAL SCROLL ===== */
function initReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((e, i) => { if (e.isIntersecting) { setTimeout(() => e.target.classList.add('visible'), i * 80); observer.unobserve(e.target); } });
  }, { threshold: 0.1 });
  document.querySelectorAll('.reveal, [data-reveal]').forEach(el => observer.observe(el));
}

/* ===== LOAD PRODUCTS ===== */
async function loadProducts() {
  try {
    const res = await fetch(`${API}/products`);
    allProducts = await res.json();
    renderProducts(allProducts.filter(p => p.category === 'shop'), 'products-grid');
    renderProducts(allProducts.filter(p => p.category === 'new'), 'new-grid');
  } catch (e) {
    // Fallback mock data
    const mock = [
      { id:1, name:'Air Max Pulse', price:129.99, image:'img/shop1.png', category:'shop', description:'Iconic comfort meets bold design.', badge:'NEW', stock:45 },
      { id:2, name:'React Infinity 2', price:119.99, image:'img/shop2.png', category:'shop', description:'Run further, feel better.', badge:'HOT', stock:32 },
      { id:3, name:'Pegasus Trail 4', price:109.99, image:'img/shop3.png', category:'shop', description:'Built for off-road explorers.', badge:null, stock:60 },
      { id:4, name:'ZoomX Vaporfly', price:249.99, image:'img/shop4.png', category:'shop', description:'Race-proven speed technology.', badge:'PRO', stock:18 },
      { id:5, name:'Free Run 5.0', price:89.99, image:'img/shop5.png', category:'shop', description:'Natural motion, everyday performance.', badge:null, stock:75 },
      { id:6, name:'Structure 25', price:99.99, image:'img/shop6.png', category:'shop', description:'Stable support for every stride.', badge:'SALE', stock:50 },
      { id:7, name:'Air Force 1 Low', price:110.00, image:'img/new1.png', category:'new', description:'The legendary street icon.', badge:'ICON', stock:90 },
      { id:8, name:'Heritage Backpack', price:75.00, image:'img/new2.png', category:'new', description:'Carry everything you need.', badge:'NEW', stock:40 },
      { id:9, name:'Classic Cap', price:35.00, image:'img/new3.png', category:'new', description:'Complete your look.', badge:null, stock:120 },
    ];
    allProducts = mock;
    renderProducts(mock.filter(p => p.category === 'shop'), 'products-grid');
    renderProducts(mock.filter(p => p.category === 'new'), 'new-grid');
  }
}

function renderProducts(products, containerId) {
  const grid = document.getElementById(containerId);
  if (!grid) return;
  grid.innerHTML = '';
  products.forEach((p, i) => {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.style.animationDelay = `${i * 80}ms`;
    card.innerHTML = `
      <div class="product-img-wrap">
        ${p.badge ? `<span class="product-badge">${p.badge}</span>` : ''}
        <img src="${p.image}" alt="${p.name}" loading="lazy">
        <div class="product-actions">
          <button class="product-action-btn" title="Quick view" data-id="${p.id}"><i class='bx bx-expand-alt'></i></button>
          <button class="product-action-btn" title="Wishlist"><i class='bx bx-heart'></i></button>
        </div>
      </div>
      <div class="product-info">
        <h3>${p.name}</h3>
        <p class="product-description">${p.description}</p>
        <div class="product-stock">
          <div class="stock-dot"></div>
          <span>${p.stock} in stock</span>
        </div>
        <div class="product-bottom">
          <span class="product-price">$${parseFloat(p.price).toFixed(2)}</span>
          <button class="btn-add-cart" data-id="${p.id}" data-name="${p.name}" data-price="${p.price}" data-image="${p.image}" title="Add to cart">
            <i class='bx bx-cart-alt'></i>
          </button>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });
  // Bind add to cart
  grid.querySelectorAll('.btn-add-cart').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const b = e.currentTarget;
      const id = parseInt(b.dataset.id);
      b.classList.add('adding');
      setTimeout(() => b.classList.remove('adding'), 400);
      await addToCart(id, b.dataset.name, parseFloat(b.dataset.price), b.dataset.image);
    });
  });
  // Re-init reveal for new cards
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.style.opacity = '1'; e.target.style.transform = 'none'; observer.unobserve(e.target); } });
  }, { threshold: 0.05 });
  grid.querySelectorAll('.product-card').forEach(c => observer.observe(c));
}

/* ===== FILTERS ===== */
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.dataset.filter;
    const filtered = filter === 'all' ? allProducts : allProducts.filter(p => p.category === filter);
    renderProducts(filtered.filter(p => p.category === 'shop' || filter !== 'new'), 'products-grid');
  });
});

/* ===== CART ===== */
async function addToCart(productId, name, price, image) {
  try {
    await fetch(`${API}/cart`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: SESSION_ID, product_id: productId, quantity: 1 })
    });
  } catch(e) { /* offline mode */ }
  // Local cart
  const existing = cartData.find(i => i.product_id === productId);
  if (existing) { existing.quantity += 1; }
  else { cartData.push({ id: Date.now(), product_id: productId, name, price, image, quantity: 1 }); }
  updateCartUI();
  showToast(`${name} added to cart!`, 'bx-cart-check');
}

async function loadCart() {
  try {
    const res = await fetch(`${API}/cart/${SESSION_ID}`);
    cartData = await res.json();
    updateCartUI();
  } catch(e) { updateCartUI(); }
}

function updateCartUI() {
  const totalQty = cartData.reduce((a, i) => a + i.quantity, 0);
  const totalPrice = cartData.reduce((a, i) => a + i.price * i.quantity, 0);
  const badge = document.getElementById('cart-badge');
  const count = document.getElementById('cart-count');
  badge.textContent = totalQty;
  count.textContent = totalQty;
  badge.style.display = totalQty > 0 ? 'flex' : 'none';
  document.getElementById('cart-total-price').textContent = `$${totalPrice.toFixed(2)}`;
  document.getElementById('cart-footer').style.display = cartData.length > 0 ? 'block' : 'none';
  
  const itemsEl = document.getElementById('cart-items');
  if (cartData.length === 0) {
    itemsEl.innerHTML = `<div class="cart-empty"><i class='bx bx-shopping-bag'></i><p>Your cart is empty</p></div>`;
    return;
  }
  itemsEl.innerHTML = cartData.map((item, i) => `
    <div class="cart-item" data-index="${i}">
      <div class="cart-item-img"><img src="${item.image}" alt="${item.name}"></div>
      <div class="cart-item-info">
        <h4>${item.name}</h4>
        <p>$${parseFloat(item.price).toFixed(2)}</p>
        <div class="cart-item-qty">
          <button class="qty-btn" data-action="minus" data-id="${item.product_id}"><i class='bx bx-minus'></i></button>
          <span class="qty-num">${item.quantity}</span>
          <button class="qty-btn" data-action="plus" data-id="${item.product_id}"><i class='bx bx-plus'></i></button>
        </div>
      </div>
      <button class="cart-item-remove" data-id="${item.product_id}" data-cart-id="${item.id}"><i class='bx bx-trash'></i></button>
    </div>
  `).join('');
  
  itemsEl.querySelectorAll('.qty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.dataset.id);
      const item = cartData.find(i => i.product_id === id);
      if (!item) return;
      if (btn.dataset.action === 'plus') item.quantity += 1;
      else if (item.quantity > 1) item.quantity -= 1;
      else { removeFromCart(id, item.id); return; }
      updateCartUI();
    });
  });
  itemsEl.querySelectorAll('.cart-item-remove').forEach(btn => {
    btn.addEventListener('click', () => removeFromCart(parseInt(btn.dataset.id), btn.dataset.cartId));
  });
}

async function removeFromCart(productId, cartId) {
  try {
    await fetch(`${API}/cart/${SESSION_ID}/${cartId}`, { method: 'DELETE' });
  } catch(e) {}
  cartData = cartData.filter(i => i.product_id !== productId);
  updateCartUI();
  showToast('Item removed', 'bx-trash', 'error');
}

/* ===== CART DRAWER TOGGLE ===== */
const cartDrawer = document.getElementById('cart-drawer');
const cartOverlay = document.getElementById('cart-overlay');
document.getElementById('btn-cart').addEventListener('click', () => { cartDrawer.classList.add('open'); cartOverlay.classList.add('visible'); });
document.getElementById('cart-close').addEventListener('click', closeCart);
cartOverlay.addEventListener('click', closeCart);
function closeCart() { cartDrawer.classList.remove('open'); cartOverlay.classList.remove('visible'); }

/* ===== AUTH ===== */
const authModal = document.getElementById('auth-modal');
document.getElementById('btn-user').addEventListener('click', () => {
  if (currentUser) { 
    localStorage.removeItem('user'); currentUser = null; 
    document.getElementById('user-label').textContent = 'Account';
    showToast('Logged out', 'bx-log-out');
  } else { authModal.classList.add('open'); }
});
document.getElementById('modal-close').addEventListener('click', () => authModal.classList.remove('open'));
authModal.addEventListener('click', e => { if (e.target === authModal) authModal.classList.remove('open'); });
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${tab}`).classList.add('active');
  });
});
document.getElementById('btn-login').addEventListener('click', async () => {
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  if (!email || !password) { showToast('Please fill all fields', 'bx-error-circle'); return; }
  try {
    const res = await fetch(`${API}/auth/login`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ email, password }) });
    const data = await res.json();
    if (data.success) {
      currentUser = data.user; localStorage.setItem('user', JSON.stringify(currentUser));
      document.getElementById('user-label').textContent = currentUser.name || 'Profile';
      authModal.classList.remove('open');
      showToast(`Welcome back, ${currentUser.name || 'friend'}!`, 'bx-user-check');
    } else { showToast(data.error || 'Login failed', 'bx-error-circle'); }
  } catch(e) { showToast('Server offline — demo mode', 'bx-wifi-off'); authModal.classList.remove('open'); }
});
document.getElementById('btn-register').addEventListener('click', async () => {
  const name = document.getElementById('reg-name').value;
  const email = document.getElementById('reg-email').value;
  const password = document.getElementById('reg-password').value;
  if (!name || !email || !password) { showToast('Please fill all fields', 'bx-error-circle'); return; }
  try {
    const res = await fetch(`${API}/auth/register`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name, email, password }) });
    const data = await res.json();
    if (data.success) { showToast('Account created! Please login.', 'bx-check-circle'); document.querySelector('[data-tab="login"]').click(); }
    else { showToast(data.error || 'Registration failed', 'bx-error-circle'); }
  } catch(e) { showToast('Server offline — demo mode', 'bx-wifi-off'); authModal.classList.remove('open'); }
});

/* ===== CHECKOUT ===== */
const checkoutModal = document.getElementById('checkout-modal');
document.getElementById('btn-checkout').addEventListener('click', () => {
  if (cartData.length === 0) { showToast('Your cart is empty', 'bx-error-circle'); return; }
  closeCart();
  // Fill summary
  const summary = document.getElementById('checkout-summary');
  const total = cartData.reduce((a, i) => a + i.price * i.quantity, 0);
  summary.innerHTML = cartData.map(i => `<div class="order-summary-item"><span>${i.name} x${i.quantity}</span><span>$${(i.price*i.quantity).toFixed(2)}</span></div>`).join('') +
    `<div class="order-summary-total"><span>Total</span><span>$${total.toFixed(2)}</span></div>`;
  document.getElementById('checkout-form-view').style.display = 'block';
  document.getElementById('checkout-success-view').style.display = 'none';
  checkoutModal.classList.add('open');
});
document.getElementById('checkout-close').addEventListener('click', () => checkoutModal.classList.remove('open'));
checkoutModal.addEventListener('click', e => { if (e.target === checkoutModal) checkoutModal.classList.remove('open'); });
document.getElementById('btn-place-order').addEventListener('click', async () => {
  const email = document.getElementById('checkout-email').value;
  const name = document.getElementById('checkout-name').value;
  const address = document.getElementById('checkout-address').value;
  if (!name || !email || !address) { showToast('Please fill all fields', 'bx-error-circle'); return; }
  try {
    const res = await fetch(`${API}/orders`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ session_id: SESSION_ID, email }) });
    const data = await res.json();
    if (data.success) {
      cartData = []; updateCartUI();
      document.getElementById('checkout-form-view').style.display = 'none';
      document.getElementById('checkout-success-view').style.display = 'block';
    }
  } catch(e) {
    cartData = []; updateCartUI();
    document.getElementById('checkout-form-view').style.display = 'none';
    document.getElementById('checkout-success-view').style.display = 'block';
  }
});
document.getElementById('btn-continue-shopping').addEventListener('click', () => { checkoutModal.classList.remove('open'); });

/* ===== NEWSLETTER ===== */
document.getElementById('newsletter-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('nl-email').value;
  try {
    const res = await fetch(`${API}/newsletter`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ email }) });
    const data = await res.json();
    showToast(data.success ? 'Subscribed! Welcome 🎉' : (data.error || 'Error'), data.success ? 'bx-check-circle' : 'bx-error-circle');
    if (data.success) document.getElementById('nl-email').value = '';
  } catch(e) { showToast('Subscribed! (demo mode) 🎉', 'bx-check-circle'); document.getElementById('nl-email').value = ''; }
});

/* ===== COPY PROMO CODE ===== */
document.getElementById('btn-copy-code').addEventListener('click', () => {
  navigator.clipboard.writeText('WELCOME20').then(() => showToast('Code copied to clipboard!', 'bx-copy'));
});

/* ===== USER STATE ===== */
if (currentUser) { document.getElementById('user-label').textContent = currentUser.name || 'Profile'; }

/* ===== INIT ===== */
loadProducts();
loadCart();

const API_URL = 'http://localhost:3000/api';
let currentUser = null;
let cart = [];
let currentReviewItemId = null;

// --- AUTH ---
function toggleAuthMode(mode) {
    document.getElementById('login-form').classList.toggle('hidden', mode === 'register');
    document.getElementById('register-form').classList.toggle('hidden', mode === 'login');
    document.getElementById('auth-title').innerText = mode === 'login' ? 'Welcome Back' : 'Create Account';
    document.getElementById('auth-error').innerText = '';
}

async function login() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    try {
        const res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if(res.ok) {
            currentUser = data;
            document.getElementById('auth-screen').classList.add('hidden');
            document.getElementById('main-app').classList.remove('hidden');
            
            document.getElementById('user-display').innerText = `👋 Hi, ${data.name.split(' ')[0]}`;
            
            if(data.role === 'admin') {
                document.getElementById('admin-link').classList.remove('hidden');
            }
            
            loadMenu();
        } else {
            document.getElementById('auth-error').innerText = data.message;
        }
    } catch(e) { alert('Server is offline. Run node server.js'); }
}

async function register() {
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    
    const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
    });
    if(res.ok) {
        showToast("Account created! Please login.");
        toggleAuthMode('login');
    } else {
        document.getElementById('auth-error').innerText = "Registration failed";
    }
}

function logout() {
    location.reload();
}

// --- MENU ---
function getFoodImage(name) {
    const n = name.toLowerCase();
    if(n.includes('burger')) return 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500';
    if(n.includes('pizza')) return 'https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=500';
    if(n.includes('shawarma')) return 'https://www.recipetineats.com/tachyon/2017/01/Chicken-Shawarma-Wrap_3.jpg?resize=900%2C1125&zoom=0.72';
    if(n.includes('fries')) return 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?w=500';
    if(n.includes('pepsi') || n.includes('drink')) return 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=500';
    return 'https://placehold.co/400x300?text=Yummy+Food';
}

async function loadMenu() {
    const res = await fetch(`${API_URL}/menu`);
    const items = await res.json();
    const grid = document.getElementById('food-grid');
    grid.innerHTML = '';

    items.forEach(item => {
        const img = getFoodImage(item.name);
        
        grid.innerHTML += `
            <div class="food-card fade-in">
                <img src="${img}" class="food-img">
                <div class="food-info">
                    <h3>${item.name}</h3>
                    <p>${item.description || 'Tasty and fresh prepared just for you.'}</p>
                    <div class="food-meta">
                        <span class="price">$${item.price}</span>
                        <div style="display:flex; gap:10px">
                            <button class="btn btn-sm btn-outline" onclick="openReviews(${item.item_id}, '${item.name}')"><i class="fas fa-star"></i></button>
                            <div class="add-btn" onclick="addToCart(${item.item_id}, '${item.name}', ${item.price}, '${img}')">
                                <i class="fas fa-plus"></i>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    });
}

function filterMenu(query) {
    const cards = document.querySelectorAll('.food-card');
    cards.forEach(card => {
        const name = card.querySelector('h3').innerText.toLowerCase();
        card.style.display = name.includes(query.toLowerCase()) ? 'flex' : 'none';
    });
}

// --- CART LOGIC ---
function toggleCart() {
    document.getElementById('cart-sidebar').classList.toggle('open');
}

function addToCart(id, name, price, img) {
    const existing = cart.find(i => i.item_id === id);
    if(existing) existing.quantity++;
    else cart.push({ item_id: id, name, price, quantity: 1, img });
    
    updateCartUI();
    showToast(`${name} added to cart`);
}

function removeFromCart(id) {
    cart = cart.filter(item => item.item_id !== id);
    updateCartUI();
}

function updateQuantity(id, change) {
    const item = cart.find(i => i.item_id === id);
    if(item) {
        item.quantity += change;
        if(item.quantity <= 0) removeFromCart(id); 
        else updateCartUI();
    }
}

function updateCartUI() {
    document.getElementById('cart-count').innerText = cart.reduce((sum, i) => sum + i.quantity, 0);
    const container = document.getElementById('cart-items');
    
    if(cart.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; margin-top:50px; color:var(--gray)">
                <i class="fas fa-shopping-basket" style="font-size:3em; margin-bottom:10px; opacity:0.5"></i>
                <p>Your cart is empty.</p>
            </div>`;
        document.getElementById('cart-total-price').innerText = '$0.00';
        return;
    }

    container.innerHTML = '';
    let total = 0;
    cart.forEach(item => {
        total += item.price * item.quantity;
        container.innerHTML += `
            <div class="cart-item fade-in">
                <img src="${item.img}">
                <div class="cart-item-info">
                    <h4>${item.name}</h4>
                    <span class="cart-item-price">$${(item.price * item.quantity).toFixed(2)}</span>
                </div>
                <div class="cart-controls">
                    <button class="qty-btn" onclick="updateQuantity(${item.item_id}, -1)">-</button>
                    <span>${item.quantity}</span>
                    <button class="qty-btn" onclick="updateQuantity(${item.item_id}, 1)">+</button>
                    <i class="fas fa-trash-alt remove-btn" onclick="removeFromCart(${item.item_id})"></i>
                </div>
            </div>
        `;
    });
    document.getElementById('cart-total-price').innerText = '$' + total.toFixed(2);
}

async function checkout() {
    if(cart.length === 0) return;
    const total = cart.reduce((sum, i) => sum + (i.price * i.quantity), 0);
    
    const res = await fetch(`${API_URL}/orders`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: currentUser.user_id, total_price: total, cart })
    });
    const data = await res.json();
    
    if(res.ok) {
        cart = [];
        updateCartUI();
        toggleCart();
        showToast(`Order #${data.order_id} Placed Successfully!`);
        showSection('history'); 
    }
}

// --- REVIEWS ---
async function openReviews(id, name) {
    currentReviewItemId = id;
    document.getElementById('reviews-modal').classList.remove('hidden');
    document.getElementById('review-title').innerText = name;
    
    const res = await fetch(`${API_URL}/reviews/${id}`);
    const reviews = await res.json();
    const container = document.getElementById('reviews-container');
    
    if(reviews.length === 0) container.innerHTML = '<p style="color:var(--gray)">No reviews yet.</p>';
    else {
        container.innerHTML = reviews.map(r => `
            <div class="review-single">
                <div style="color:#f1c40f; margin-bottom:5px">${'★'.repeat(r.rating)}</div>
                <p style="color:var(--dark)">${r.comment}</p>
            </div>
        `).join('');
    }
}

function closeReviews() { document.getElementById('reviews-modal').classList.add('hidden'); }

async function submitReview() {
    const rating = document.getElementById('new-rating').value;
    const comment = document.getElementById('new-comment').value;
    
    await fetch(`${API_URL}/reviews`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: currentUser.user_id, item_id: currentReviewItemId, rating, comment })
    });
    
    showToast("Review Posted!");
    closeReviews();
}

// --- NAVIGATION & ADMIN ---
async function showSection(section) {
    document.querySelectorAll('.app-container > section').forEach(el => el.classList.add('hidden'));
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    
    document.getElementById(`${section}-section`).classList.remove('hidden');
    
    if(section === 'menu') document.querySelector('.nav-links div:nth-child(2)').classList.add('active');
    if(section === 'history') document.querySelector('.nav-links div:nth-child(3)').classList.add('active');
    
    if(section === 'history') loadHistory();
    if(section === 'admin') loadAdminDashboard();
}

async function loadHistory() {
    const res = await fetch(`${API_URL}/orders/user/${currentUser.user_id}`);
    const orders = await res.json();
    const container = document.getElementById('history-list');
    
    container.innerHTML = orders.map(o => `
        <div class="history-item">
            <div class="admin-table" style="width:100%">
                <div style="display:flex; justify-content:space-between; align-items:center; padding:20px; background:white; border-radius:16px; box-shadow:var(--card-shadow)">
                    <div>
                        <h3 style="margin-bottom:5px">Order #${o.order_id}</h3>
                        <p style="color:var(--gray)">${new Date(o.date).toLocaleDateString()}</p>
                    </div>
                    <div style="text-align:right">
                        <div style="font-weight:800; font-size:1.2em; margin-bottom:5px">$${parseFloat(o.total_price).toFixed(2)}</div>
                        <span class="status-badge status-${o.status.toLowerCase().replace(' ', '_')}">${o.status}</span>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

async function loadAdminDashboard() {
    const statsRes = await fetch(`${API_URL}/admin/stats`);
    const stats = await statsRes.json();
    document.getElementById('stat-revenue').innerText = `$${parseFloat(stats.total_revenue || 0).toFixed(2)}`;
    document.getElementById('stat-orders').innerText = stats.total_orders || 0;

    const ordersRes = await fetch(`${API_URL}/admin/orders`);
    const orders = await ordersRes.json();
    const tbody = document.getElementById('admin-orders-table');
    
    tbody.innerHTML = orders.map(o => {
        let actionHtml = '';
        const s = o.status.toLowerCase();
        
        if(s === 'preparing') {
            actionHtml = `<button class="btn btn-sm" style="background:var(--warning); color:black;" onclick="updateOrderStatus(${o.order_id}, 'on_the_way')">
                            Send <i class="fas fa-motorcycle" style="margin-left:5px"></i>
                          </button>`;
        } else if (s === 'on_the_way' || s === 'on the way') {
            actionHtml = `<button class="btn btn-sm" style="background:var(--success); color:white;" onclick="updateOrderStatus(${o.order_id}, 'delivered')">
                            Deliver <i class="fas fa-check" style="margin-left:5px"></i>
                          </button>`;
        } else {
            actionHtml = `<span style="color:var(--success); font-weight:600"><i class="fas fa-check-circle"></i> Complete</span>`;
        }

        return `
        <tr>
            <td style="font-weight:bold">#${o.order_id}</td>
            <td>User ${o.user_id}</td>
            <td>${new Date(o.date).toLocaleDateString()}</td>
            <td style="font-weight:bold">$${parseFloat(o.total_price).toFixed(2)}</td>
            <td><span class="status-badge status-${s.replace(' ', '_')}">${o.status}</span></td>
            <td>${actionHtml}</td>
        </tr>
    `}).join('');
}

async function updateOrderStatus(id, status) {
    await fetch(`${API_URL}/admin/order-status`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: id, status: status })
    });
    showToast(`Order #${id} Updated!`);
    loadAdminDashboard();
}

function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.innerHTML = `<i class="fas fa-check-circle"></i> <span>${msg}</span>`;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}
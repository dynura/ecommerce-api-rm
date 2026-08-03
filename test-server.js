// test-server.js
const express = require('express');
const path = require('path');
const expressLayouts = require('express-ejs-layouts');

const app = express();

// 1. Setup EJS & Layouts
app.use(expressLayouts);
app.set('layout', 'layouts/main');
app.set('views', path.join(__dirname, 'src/views'));
app.set('view engine', 'ejs');

// 2. Serve Static Assets
app.use(express.static(path.join(__dirname, 'public')));

// 3. Global Mock Data Middleware
app.use((req, res, next) => {
    res.locals.user = { name: 'John Doe', email: 'john@example.com' };
    res.locals.query = req.query.q || '';
    
    // Mock Categories with slugs
    res.locals.categories = [
        { id: 'cat-1', name: 'Electronics', slug: 'electronics' },
        { id: 'cat-2', name: 'Apparel', slug: 'apparel' },
        { id: 'cat-3', name: 'Home & Kitchen', slug: 'home-kitchen' }
    ];

    // Mock Products
    res.locals.products = Array.from({ length: 10 }, (_, i) => ({
        id: `prod-${i + 1}`,
        name: `Sample Product ${i + 1}`,
        categoryId: `cat-${(i % 3) + 1}`,
        category: { id: `cat-${(i % 3) + 1}`, name: ['Electronics', 'Apparel', 'Home & Kitchen'][i % 3] },
        price: (i + 1) * 12.50,
        stock: 15,
        description: 'Sample description for this product'
    }));

    res.locals.cart = [
        { id: 1, name: 'Product 1', price: 100.00, qty: 1 },
        { id: 2, name: 'Product 2', price: 50.00, qty: 1 },
        { id: 3, name: 'Product 3', price: 10.00, qty: 2 }
    ];

    // Mock Checkout Details (Prevents checkout modal undefined errors)
    res.locals.checkoutDetails = {
        subtotal: 210.00,
        shippingFee: 10.00,
        tax: 12.60,
        total: 232.60
    };

    // Mock Customer & Admin Orders
    res.locals.orders = [
        { 
            id: 'ORD-1001', 
            status: 'PENDING', 
            totalAmount: 170.00, 
            total: 170.00,
            user: { name: 'Jane Doe', email: 'jane@example.com' },
            items: [
                { product: { name: 'Sample Product 1' }, quantity: 1, price: 12.50 },
                { product: { name: 'Sample Product 2' }, quantity: 2, price: 25.00 }
            ] 
        },
        { 
            id: 'ORD-1002', 
            status: 'SHIPPED', 
            totalAmount: 85.00, 
            total: 85.00,
            user: { name: 'John Doe', email: 'john@example.com' },
            items: [
                { product: { name: 'Sample Product 3' }, quantity: 1, price: 37.50 }
            ] 
        }
    ];
    next();
});

// Helper: Navigation toolbar overlay using pure CSS & custom tokens
const devToolbar = `
<div id="dev-toolbar" style="position: fixed; bottom: 1rem; right: 1rem; z-index: 9999; background-color: var(--bg-surface); border: 1px solid var(--border-color); box-shadow: var(--drop-shadow); border-radius: 8px; padding: 0.75rem; font-size: 0.75rem; display: flex; flex-direction: column; gap: 0.5rem; max-width: 320px; color: var(--text-main);">
    <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border-opacity); padding-bottom: 0.375rem; font-weight: bold;">
        <span>UI Tester Toolbar</span>
        <button onclick="document.getElementById('dev-toolbar').remove()" style="background: none; border: none; color: var(--text-muted); cursor: pointer; font-weight: bold; font-size: 1rem;">&times;</button>
    </div>
    <div style="display: flex; flex-direction: column; gap: 0.25rem;">
        <p style="font-size: 0.625rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); font-weight: bold;">Auth Pages</p>
        <div style="display: flex; flex-wrap: wrap; gap: 0.25rem;">
            <a href="/pages/auth/login" style="padding: 0.25rem 0.5rem; background: var(--bg-main); border: 1px solid var(--border-opacity); border-radius: 4px; color: var(--text-main); text-decoration: none;">Login</a>
            <a href="/pages/auth/register" style="padding: 0.25rem 0.5rem; background: var(--bg-main); border: 1px solid var(--border-opacity); border-radius: 4px; color: var(--text-main); text-decoration: none;">Register</a>
            <a href="/pages/auth/forgot-password" style="padding: 0.25rem 0.5rem; background: var(--bg-main); border: 1px solid var(--border-opacity); border-radius: 4px; color: var(--text-main); text-decoration: none;">Forgot PW</a>
            <a href="/pages/auth/reset-password" style="padding: 0.25rem 0.5rem; background: var(--bg-main); border: 1px solid var(--border-opacity); border-radius: 4px; color: var(--text-main); text-decoration: none;">Reset PW</a>
            <a href="/pages/auth/verify-email" style="padding: 0.25rem 0.5rem; background: var(--bg-main); border: 1px solid var(--border-opacity); border-radius: 4px; color: var(--text-main); text-decoration: none;">Verify Email</a>
        </div>
    </div>
    <div style="display: flex; flex-direction: column; gap: 0.25rem; padding-top: 0.25rem; border-top: 1px solid var(--border-opacity);">
        <p style="font-size: 0.625rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); font-weight: bold;">Shop Views</p>
        <div style="display: flex; flex-wrap: wrap; gap: 0.25rem;">
            <a href="/pages/shop/home" style="padding: 0.25rem 0.5rem; background: var(--bg-main); border: 1px solid var(--border-opacity); border-radius: 4px; color: var(--text-main); text-decoration: none;">Home</a>
            <a href="/pages/shop/daily-discovery" style="padding: 0.25rem 0.5rem; background: var(--bg-main); border: 1px solid var(--border-opacity); border-radius: 4px; color: var(--text-main); text-decoration: none;">Discovery</a>
            <a href="/pages/shop/search" style="padding: 0.25rem 0.5rem; background: var(--bg-main); border: 1px solid var(--border-opacity); border-radius: 4px; color: var(--text-main); text-decoration: none;">Search</a>
            <a href="/pages/shop/product/1" style="padding: 0.25rem 0.5rem; background: var(--bg-main); border: 1px solid var(--border-opacity); border-radius: 4px; color: var(--text-main); text-decoration: none;">Product Demo</a>
        </div>
    </div>
    <div style="display: flex; flex-direction: column; gap: 0.25rem; padding-top: 0.25rem; border-top: 1px solid var(--border-opacity);">
        <p style="font-size: 0.625rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); font-weight: bold;">Admin Panel</p>
        <div style="display: flex; flex-wrap: wrap; gap: 0.25rem;">
            <a href="/pages/admin/dashboard" style="padding: 0.25rem 0.5rem; background: var(--bg-main); border: 1px solid var(--border-opacity); border-radius: 4px; color: var(--text-main); text-decoration: none;">Dashboard</a>
            <a href="/pages/admin/login" style="padding: 0.25rem 0.5rem; background: var(--bg-main); border: 1px solid var(--border-opacity); border-radius: 4px; color: var(--text-main); text-decoration: none;">Admin Login</a>
            <a href="/pages/admin/products" style="padding: 0.25rem 0.5rem; background: var(--bg-main); border: 1px solid var(--border-opacity); border-radius: 4px; color: var(--text-main); text-decoration: none;">Products</a>
            <a href="/pages/admin/categories" style="padding: 0.25rem 0.5rem; background: var(--bg-main); border: 1px solid var(--border-opacity); border-radius: 4px; color: var(--text-main); text-decoration: none;">Categories</a>
            <a href="/pages/admin/orders" style="padding: 0.25rem 0.5rem; background: var(--bg-main); border: 1px solid var(--border-opacity); border-radius: 4px; color: var(--text-main); text-decoration: none;">Orders</a>
        </div>
    </div>
    <div style="display: flex; flex-direction: column; gap: 0.25rem; padding-top: 0.25rem; border-top: 1px solid var(--border-opacity);">
        <p style="font-size: 0.625rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); font-weight: bold;">Modals Direct Test</p>
        <div style="display: flex; flex-wrap: wrap; gap: 0.25rem;">
            <a href="/pages/shop/cart" style="padding: 0.25rem 0.5rem; background: var(--bg-main); border: 1px solid var(--border-opacity); border-radius: 4px; color: var(--text-main); text-decoration: none;">Cart</a>
            <a href="/pages/shop/checkout" style="padding: 0.25rem 0.5rem; background: var(--bg-main); border: 1px solid var(--border-opacity); border-radius: 4px; color: var(--text-main); text-decoration: none;">Checkout</a>
            <a href="/pages/shop/orders" style="padding: 0.25rem 0.5rem; background: var(--bg-main); border: 1px solid var(--border-opacity); border-radius: 4px; color: var(--text-main); text-decoration: none;">Orders</a>
            <a href="/pages/shop/product" style="padding: 0.25rem 0.5rem; background: var(--bg-main); border: 1px solid var(--border-opacity); border-radius: 4px; color: var(--text-main); text-decoration: none;">Product</a>
        </div>
    </div>
</div>
`;

// Helper renderer function
const renderView = (res, viewPath, title, layout = 'layouts/main', extraVars = {}) => {
    res.render(viewPath, { title, layout, ...extraVars }, (err, html) => {
        if (err) return res.status(500).send(`<h2>Rendering Error in View: <code>${viewPath}</code></h2><pre>${err.stack}</pre>`);
        res.send(html + devToolbar);
    });
};

// --------------------------------------------------
// ROUTE MAPPINGS
// --------------------------------------------------

// Root redirects to shop home
app.get('/', (req, res) => res.redirect('/pages/shop/home'));

// --- AUTH PAGES (Uses layouts/auth) ---
app.get('/pages/auth/login', (req, res) => renderView(res, 'pages/auth/login', 'Login', 'layouts/auth'));
app.get('/pages/auth/register', (req, res) => renderView(res, 'pages/auth/register', 'Register', 'layouts/auth'));
app.get('/pages/auth/forgot-password', (req, res) => renderView(res, 'pages/auth/forgot-password', 'Forgot Password', 'layouts/auth'));
app.get('/pages/auth/reset-password', (req, res) => renderView(res, 'pages/auth/reset-password', 'Reset Password', 'layouts/auth'));
app.get('/pages/auth/verify-email', (req, res) => renderView(res, 'pages/auth/verify-email', 'Verify Email', 'layouts/auth'));
app.get('/pages/auth/confirm-verify-email', (req, res) => renderView(res, 'pages/auth/confirm-verify-email', 'Confirm Email Verification', 'layouts/auth'));

// --- ADMIN PAGES (Uses layouts/admin) ---
app.get('/pages/admin/dashboard', (req, res) => renderView(res, 'pages/admin/dashboard', 'Admin Dashboard', 'layouts/admin'));
app.get('/pages/admin/login', (req, res) => renderView(res, 'pages/admin/login', 'Admin Login', 'layouts/auth'));
app.get('/pages/admin/products', (req, res) => renderView(res, 'pages/admin/products', 'Admin - Products', 'layouts/admin'));
app.get('/pages/admin/categories', (req, res) => renderView(res, 'pages/admin/categories', 'Admin - Categories', 'layouts/admin'));
app.get('/pages/admin/orders', (req, res) => renderView(res, 'pages/admin/orders', 'Admin - Orders', 'layouts/admin'));

// --- SHOP PAGES (Uses layouts/main) ---
app.get('/pages/shop/home', (req, res) => renderView(res, 'pages/shop/home', 'Home', 'layouts/main'));
app.get('/pages/shop/daily-discovery', (req, res) => renderView(res, 'pages/shop/daily-discovery', 'Daily Discovery', 'layouts/main'));
app.get('/pages/shop/search', (req, res) => renderView(res, 'pages/shop/search', 'Search Results', 'layouts/main'));

// Dynamic Product Route
app.get('/pages/shop/product/:id?', (req, res) => {
    const productId = req.params.id || '1';
    renderView(res, 'pages/shop/product', `Product #${productId}`, 'layouts/main', { productId });
});

// --- SHOP MODAL TEMPLATES PREVIEW ---
app.get('/pages/shop/cart', (req, res) => renderView(res, 'pages/shop/cart', 'Cart Modal Direct View', 'layouts/main'));
app.get('/pages/shop/checkout', (req, res) => renderView(res, 'pages/shop/checkout', 'Checkout Modal Direct View', 'layouts/main'));
app.get('/pages/shop/orders', (req, res) => renderView(res, 'pages/shop/orders', 'Orders Modal Direct View', 'layouts/main'));
app.get('/pages/shop/product', (req, res) => renderView(res, 'pages/shop/product', 'Product Detail Modal Direct View', 'layouts/main'));

// --- USER PROFILE ---
app.get('/pages/user/profile', (req, res) => renderView(res, 'pages/user/profile', 'User Profile', 'layouts/main'));

// --------------------------------------------------
// START TEST SERVER
// --------------------------------------------------
const PORT = 8080;
app.listen(PORT, () => {
    console.log(`\n==================================================`);
    console.log(`UI Test Server running at: http://localhost:${PORT}`);
    console.log(`==================================================\n`);
});
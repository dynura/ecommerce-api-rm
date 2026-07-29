const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const productsRoutes = require('./productsRoutes');
const cartRoutes = require('./cartRoutes');
const checkoutRoutes = require('./checkoutRoutes');
const usersRoutes = require('./usersRoutes');
const categoryRoutes = require('./categoryRoutes');
const adminRoutes = require('./adminRoutes');

// Public Home Route
router.get('/', (req, res) => {
  res.redirect('/products');
});

// Mount modular sub-routers
router.use('/auth', authRoutes);
router.use('/products', productsRoutes);
router.use('/cart', cartRoutes);
router.use('/checkout', checkoutRoutes);
router.use('/users', usersRoutes);
router.use('/categories', categoryRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
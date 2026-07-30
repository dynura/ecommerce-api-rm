const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');
const { requireRole } = require('../middleware/authMiddleware');

// Enforce that only logged-in users with the CUSTOMER role can access cart endpoints
router.use(requireRole('CUSTOMER'));

/**
 * @openapi
 * /cart:
 *   get:
 *     summary: Get user's active shopping cart
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Shopping cart details
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Customer role required
 */
router.get('/', cartController.getCart);

/**
 * @openapi
 * /cart/add:
 *   post:
 *     summary: Add product to shopping cart
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [productId]
 *             properties:
 *               productId:
 *                 type: string
 *               quantity:
 *                 type: integer
 *                 default: 1
 *     responses:
 *       200:
 *         description: Item added to cart
 *       400:
 *         description: Invalid product or insufficient stock
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Customer role required
 */
router.post('/add', cartController.addToCart);

/**
 * @openapi
 * /cart/item/{itemId}/update:
 *   post:
 *     summary: Update cart item quantity
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: itemId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [quantity]
 *             properties:
 *               quantity:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Cart item quantity updated
 *       400:
 *         description: Invalid quantity or item not found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Customer role required
 */
router.post('/item/:itemId/update', cartController.updateCartItem);

/**
 * @openapi
 * /cart/item/{itemId}/delete:
 *   post:
 *     summary: Delete item from cart
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: itemId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Cart item removed
 *       400:
 *         description: Item not found in cart
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Customer role required
 */
router.post('/item/:itemId/delete', cartController.removeCartItem);

module.exports = router;
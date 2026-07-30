const express = require('express');
const router = express.Router();
const checkoutController = require('../controllers/checkoutController');
const { requireRole } = require('../middleware/authMiddleware');

// Enforce that only logged-in users with the CUSTOMER role can access checkout
router.use(requireRole('CUSTOMER'));

/**
 * @openapi
 * /checkout:
 *   get:
 *     summary: Render checkout page / fetch checkout info
 *     tags: [Checkout]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Checkout details retrieved
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Customer role required
 */
router.get('/', checkoutController.renderCheckout);

/**
 * @openapi
 * /checkout/process:
 *   post:
 *     summary: Process order checkout
 *     tags: [Checkout]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [shippingAddress, phoneNumber]
 *             properties:
 *               shippingAddress:
 *                 type: string
 *                 example: 123 Main Street, City, Country
 *               phoneNumber:
 *                 type: string
 *                 example: "+60123456789"
 *     responses:
 *       201:
 *         description: Order created and processed successfully
 *       400:
 *         description: Empty cart or missing checkout details
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Customer role required
 */
router.post('/process', checkoutController.processCheckout);

module.exports = router;
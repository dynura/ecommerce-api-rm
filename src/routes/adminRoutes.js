const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { requireRole } = require('../middleware/authMiddleware');

/**
 * @swagger
 * tags:
 *   name: Admin
 *   description: Admin management endpoints for orders and inventory
 */

router.use(requireRole('ADMIN'));

/**
 * @swagger
 * /admin/orders:
 *   get:
 *     summary: Get all customer orders across the platform (Admin only)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, PAID, CANCEL_REQUESTED, SHIPPED, DELIVERED, CANCELLED]
 *         description: Filter orders by OrderStatus
 *     responses:
 *       200:
 *         description: Orders list retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Admin role required
 */
router.get('/orders', adminController.getAllOrders);

/**
 * @swagger
 * /admin/orders/{id}/status:
 *   patch:
 *     summary: Update an order status (Admin only)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Order UUID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [PENDING, PAID, CANCEL_REQUESTED, SHIPPED, DELIVERED, CANCELLED]
 *                 example: SHIPPED
 *     responses:
 *       200:
 *         description: Order status updated successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Admin role required
 */
router.patch('/orders/:id/status', adminController.updateOrderStatus);

module.exports = router;
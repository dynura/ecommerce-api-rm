const express = require('express');
const router = express.Router();
const prisma = require('../config/db');

router.use((req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized. Please log in.' });
  }
  next();
});

/**
 * @openapi
 * /users/orders:
 *   get:
 *     summary: View all past orders for logged-in user
 *     tags: [Users & Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of user orders
 *       401:
 *         description: Unauthorized
 */
router.get('/orders', async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      include: { items: { include: { product: true } } },
      orderBy: { createdAt: 'desc' },
    });

    return res.status(200).json({ orders });
  } catch (err) {
    next(err);
  }
});

/**
 * @openapi
 * /users/orders/{id}:
 *   get:
 *     summary: View single order details
 *     tags: [Users & Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Order details
 *       404:
 *         description: Order not found
 */
router.get('/orders/:id', async (req, res, next) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: { items: { include: { product: true } } },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order Not Found' });
    }

    return res.status(200).json({ order });
  } catch (err) {
    next(err);
  }
});

/**
 * @openapi
 * /users/orders/{id}/cancel-request:
 *   post:
 *     summary: Request to cancel an order before shipping
 *     tags: [Users & Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Cancellation request submitted successfully
 *       400:
 *         description: Order cannot be cancelled (e.g., already shipped or cancelled)
 *       404:
 *         description: Order not found
 */
router.post('/orders/:id/cancel-request', async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const order = await prisma.order.findFirst({
      where: { id, userId },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status === 'SHIPPED' || order.status === 'DELIVERED') {
      return res.status(400).json({ 
        error: 'Order has already been shipped or delivered and cannot be cancelled.' 
      });
    }

    if (order.status === 'CANCELLED' || order.status === 'CANCEL_REQUESTED') {
      return res.status(400).json({ 
        error: `Order status is already '${order.status}'.` 
      });
    }

    const updatedOrder = await prisma.order.update({
      where: { id },
      data: { status: 'CANCEL_REQUESTED' },
    });

    return res.status(200).json({
      message: 'Cancellation request submitted successfully. Awaiting admin review.',
      order: updatedOrder,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
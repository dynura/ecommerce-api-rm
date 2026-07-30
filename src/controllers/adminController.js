const prisma = require('../config/db');

// --- ADMIN ORDER MANAGEMENT ---

exports.getAllOrders = async (req, res, next) => {
    try {
        const { status } = req.query;

        const where = {};
        if (status) {
            where.status = status;
        }

        const orders = await prisma.order.findMany({
            where,
            include: {
                user: {
                    select: { id: true, name: true, email: true },
                },
                items: {
                    include: { product: true },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        return res.status(200).json({ orders });
    } catch (err) {
        next(err);
    }
};

exports.updateOrderStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const validStatuses = ['PENDING', 'PAID', 'CANCEL_REQUESTED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ 
                error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` 
            });
        }

        const currentOrder = await prisma.order.findUnique({
            where: { id },
            include: { items: true },
        });

        if (!currentOrder) {
            return res.status(404).json({ error: 'Order not found' });
        }

        const updatedOrder = await prisma.$transaction(async (tx) => {
            if (status === 'CANCELLED' && currentOrder.status !== 'CANCELLED') {
                for (const item of currentOrder.items) {
                    await tx.product.update({
                        where: { id: item.productId },
                        data: { stock: { increment: item.quantity } },
                    });
                }
            }

            return await tx.order.update({
                where: { id },
                data: { status },
                include: {
                    user: { select: { id: true, name: true, email: true } },
                    items: { include: { product: true } },
                },
            });
        });

        return res.status(200).json({ 
            message: 'Order status updated successfully', 
            order: updatedOrder 
        });
    } catch (err) {
        next(err);
    }
};
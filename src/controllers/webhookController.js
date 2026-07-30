const prisma = require('../config/db');
const stripe = require('../config/stripe');

exports.handleStripeWebhook = async (req, res, next) => {
    const sig = req.headers['stripe-signature'];
    let event;

    try {
        // Use req.rawBody captured by express.json verify hook
        event = stripe.webhooks.constructEvent(
            req.rawBody || req.body,
            sig,
            process.env.STRIPE_WEBHOOK_SECRET
        );
    } catch (err) {
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === 'checkout.session.completed') {
        const session = event.data.object;
        const { orderId, cartId } = session.metadata;

        try {
            await prisma.$transaction(async (tx) => {
                // 1. Update Order Status to PAID
                const order = await tx.order.update({
                    where: { id: orderId },
                    data: { status: 'PAID' },
                    include: { items: true },
                });

                // 2. Deduct product stock
                for (const item of order.items) {
                    await tx.product.update({
                        where: { id: item.productId },
                        data: { stock: { decrement: item.quantity } },
                    });
                }

                // 3. Clear cart items
                if (cartId) {
                    await tx.cartItem.deleteMany({ where: { cartId } });
                }
            });
        } catch (err) {
            console.error('Error fulfilling order after payment:', err);
            return res.status(500).json({ error: 'Order fulfillment failed' });
        }
    }

    res.status(200).json({ received: true });
};
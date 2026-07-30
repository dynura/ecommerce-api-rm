const prisma = require('../config/db');
const stripe = require('../config/stripe');

// Render checkout page / fetch checkout info
exports.renderCheckout = async (req, res, next) => {
    try {
        const userId = req.user.id;

        const cart = await prisma.cart.findFirst({
            where: { userId },
            include: {
                items: { include: { product: true } },
            },
        });

        if (!cart || cart.items.length === 0) {
            return res.status(200).json({ cart: { items: [] }, total: 0, message: 'Cart is empty' });
        }

        const total = cart.items.reduce((acc, item) => {
            return acc + item.quantity * Number(item.product.price);
        }, 0);

        return res.status(200).json({ cart, total });
    } catch (err) {
        next(err);
    }
};

// Process checkout order and initialize Stripe Checkout Session
exports.processCheckout = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { shippingAddress, phoneNumber } = req.body;

        if (!shippingAddress || !phoneNumber) {
            return res.status(400).json({ error: 'Shipping address and phone number are required' });
        }

        const cart = await prisma.cart.findFirst({
            where: { userId },
            include: {
                items: { include: { product: true } },
            },
        });

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({ error: 'Cannot checkout with an empty cart' });
        }

        const totalAmount = cart.items.reduce((acc, item) => {
            return acc + item.quantity * Number(item.product.price);
        }, 0);

        // 1. Create a PENDING Order record in Database
        const order = await prisma.order.create({
            data: {
                userId,
                totalAmount,
                shippingAddress,
                phoneNumber,
                status: 'PENDING',
                items: {
                    create: cart.items.map((item) => ({
                        productId: item.productId,
                        quantity: item.quantity,
                        price: item.product.price,
                    })),
                },
            },
        });

        // 2. Map cart items for Stripe Checkout Session
        const lineItems = cart.items.map((item) => ({
            price_data: {
                currency: 'myr',
                product_data: {
                    name: item.product.name,
                    description: item.product.description || undefined,
                },
                unit_amount: Math.round(Number(item.product.price) * 100), // Stripe expects amounts in sen
            },
            quantity: item.quantity,
        }));

        // 3. Create Stripe Checkout Session
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: lineItems,
            mode: 'payment',
            success_url: `${req.protocol}://${req.get('host')}/users/orders/${order.id}?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${req.protocol}://${req.get('host')}/checkout`,
            metadata: {
                orderId: order.id,
                userId: userId,
                cartId: cart.id,
            },
        });

        return res.status(201).json({
            message: 'Checkout session created successfully',
            orderId: order.id,
            stripeCheckoutUrl: session.url,
        });
    } catch (err) {
        next(err);
    }
};
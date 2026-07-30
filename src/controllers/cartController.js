const prisma = require('../config/db');

// Render cart page with all items and total price
exports.getCart = async (req, res, next) => {
    try {
        const userId = req.user.id;

        // Fetch user's active cart or create one if it doesn't exist yet
        let cart = await prisma.cart.findFirst({
            where: { userId },
            include: {
                items: {
                    include: { product: true },
                    orderBy: { createdAt: 'desc' },
                },
            },
        });

        if (!cart) {
            cart = await prisma.cart.create({
                data: { userId },
                include: { items: { include: { product: true } } },
            });
        }

        // Calculate subtotal
        const total = cart.items.reduce((acc, item) => {
            return acc + item.quantity * item.product.price;
        }, 0);

        return res.status(200).json({ cart, total });
    } catch (err) {
        next(err);
    }
};

// Add product to cart
exports.addToCart = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const { productId, quantity } = req.body;
        const qtyToAdd = parseInt(quantity, 10) || 1;

        // Get or create cart
        let cart = await prisma.cart.findFirst({ where: { userId } });
        if (!cart) {
            cart = await prisma.cart.create({ data: { userId } });
        }

        // Check if item already exists in cart
        const existingItem = await prisma.cartItem.findFirst({
            where: { cartId: cart.id, productId },
        });

        if (existingItem) {
            await prisma.cartItem.update({
                where: { id: existingItem.id },
                data: { quantity: existingItem.quantity + qtyToAdd },
            });
        } else {
            await prisma.cartItem.create({
                data: {
                    cartId: cart.id,
                    productId,
                    quantity: qtyToAdd,
                },
            });
        }

        return res.status(200).json({ message: 'Cart added successfully' });
    } catch (err) {
        next(err);
    }
};

// Update item quantity in cart
exports.updateCartItem = async (req, res, next) => {
    try {
        const { itemId } = req.params;
        const { quantity } = req.body;
        const newQty = parseInt(quantity, 10);

        if (newQty <= 0) {
            await prisma.cartItem.delete({ where: { id: itemId } });
        } else {
            await prisma.cartItem.update({
                where: { id: itemId },
                data: { quantity: newQty },
            });
        }

        return res.status(200).json({ message: 'Cart updated successfully' });
    } catch (err) {
        next(err);
    }
};

// Remove single item from cart
exports.removeCartItem = async (req, res, next) => {
    try {
        const { itemId } = req.params;

        await prisma.cartItem.delete({ where: { id: itemId } });

        return res.status(200).json({ message: 'Cart deleted successfully' });
    } catch (err) {
        next(err);
    }
};
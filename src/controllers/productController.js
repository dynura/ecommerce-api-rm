const prisma = require('../config/db');

// --- PUBLIC VIEWS ---

// Get all products (with optional search filter)
exports.getAllProducts = async (req, res, next) => {
    try {
        const { search, category } = req.query;

        const where = {};
        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
            ];
        }
        if (category) {
            where.categoryId = category;
        }

        const products = await prisma.product.findMany({
            where,
            include: { category: true },
            orderBy: { createdAt: 'desc' },
        });

        const categories = await prisma.category.findMany();

        return res.status(200).json({ 
            products,
            categories,
            search: search || '',
            selectedCategory: category || '', 
        });
    } catch (err) {
        next(err);
    }
};

// Get single product details
exports.getProductById = async (req, res, next) => {
    try {
        const { id } = req.params;

        const product = await prisma.product.findUnique({
            where: { id },
            include: { category: true },
        });

        if (!product) {
            return res.status(404).json({ error: 'Product Not Found' });
        }

        return res.status(200).json({ product });
    } catch (err) {
        next(err);
    }
};

// --- ADMIN CONTROLLERS ---

// Render admin product management page
exports.renderAdminProducts = async (req, res, next) => {
    try {
        const products = await prisma.product.findMany({
            include: { category: true },
            orderBy: { createdAt: 'desc' },
        });
        const categories = await prisma.category.findMany();

        return res.status(200).json({ products, categories });
    } catch (err) {
        next(err);
    }
};

// Create a new product
exports.createProduct = async (req, res, next) => {
    try {
        const { name, description, price, stock, imageUrl, categoryId } = req.body;

        const newProduct = await prisma.product.create({
            data: {
                name,
                description,
                price: parseFloat(price),
                stock: parseInt(stock, 10),
                imageUrl: imageUrl || null,
                categoryId: categoryId || null,
            },
        });

        return res.status(201).json(newProduct);
    } catch (err) {
        next(err);
    }
};

// Update an existing product
exports.updateProduct = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, description, price, stock, imageUrl, categoryId } = req.body;

        const updatedProduct = await prisma.product.update({
            where: { id },
            data: {
                name,
                description,
                price: parseFloat(price),
                stock: parseInt(stock, 10),
                imageUrl: imageUrl || null,
                categoryId: categoryId || null,
            },
        });

        return res.status(200).json(updatedProduct);
    } catch (err) {
        next(err);
    }
};

// Delete a product
exports.deleteProduct = async (req, res, next) => {
    try {
        const { id } = req.params;

        const deletedProduct = await prisma.product.delete({
            where: { id },
        });

        return res.status(200).json({ message: 'Product deleted successfully', deletedProduct });
    } catch (err) {
        next(err);
    }
};
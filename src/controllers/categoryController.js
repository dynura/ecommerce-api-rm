const prisma = require('../config/db');

// Helper to convert "Food & Drinks" to "food-and-drinks"
const slugify = (text) => {
    return text
        .toString()
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')     // Replace spaces with -
        .replace(/[^\w\-]+/g, '') // Remove all non-word chars
        .replace(/\-\-+/g, '-');   // Replace multiple - with single -
};

// Get all categories
exports.getAllCategories = async (req, res, next) => {
    try {
        const categories = await prisma.category.findMany({
            include: {
                _count: {
                    select: { products: true }, // Returns how many products belong to each category
                },
            },
            orderBy: { name: 'asc' },
        });

        return res.status(200).json({ categories });
    } catch (err) {
        next(err);
    }
};

// Create a new category
exports.createCategory = async (req, res, next) => {
    try {
        const { name } = req.body;
        if (!name) return res.sendStatus(400);

        const slug = slugify(name);

        const newCategory = await prisma.category.create({
            data: { name, slug },
        });

        // Use 201 status code to match Swagger
        return res.status(201).json({ 
            message: 'Category created successfully', 
            category: newCategory 
        });
    } catch (err) {
        return res.sendStatus(400);
    }
};

// Update a category
exports.updateCategory = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name } = req.body;

        if (!name) {
            return res.status(400).json({ error: 'Category name is required' });
        }

        const slug = slugify(name);

        const updatedCategory = await prisma.category.update({
            where: { id },
            data: { name, slug },
        });

        return res.status(200).json({ message: 'Category updated successfully', category: updatedCategory });
    } catch (err) {
        next(err);
    }
};

// Delete a category
exports.deleteCategory = async (req, res, next) => {
    try {
        const { id } = req.params;

        const deletedCategory = await prisma.category.delete({
            where: { id },
        });

        return res.status(200).json({ message: 'Category deleted successfully', deletedCategory });
    } catch (err) {
        next(err);
    }
};
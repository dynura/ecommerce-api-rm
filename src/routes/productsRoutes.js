const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { requireRole } = require('../middleware/authMiddleware');

/**
 * @openapi
 * /products:
 *   get:
 *     summary: Get list of all products
 *     tags: [Products]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term for product name
 *     responses:
 *       200:
 *         description: List of products
 */
router.get('/', productController.getAllProducts);

/**
 * @openapi
 * /products/admin/manage:
 *   get:
 *     summary: Render admin product management view
 *     tags: [Admin - Products]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Admin page rendered
 *       403:
 *         description: Forbidden (Admin role required)
 */
router.get('/admin/manage', requireRole('ADMIN'), productController.renderAdminProducts);

/**
 * @openapi
 * /products/admin/create:
 *   post:
 *     summary: Create a new product (Admin only)
 *     tags: [Admin - Products]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, price, stock]
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *               stock:
 *                 type: integer
 *               imageUrl:
 *                 type: string
 *               categoryId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Product created successfully
 *       400:
 *         description: Invalid payload or missing required fields
 */
router.post('/admin/create', requireRole('ADMIN'), productController.createProduct);

/**
 * @openapi
 * /products/admin/{id}/update:
 *   post:
 *     summary: Update an existing product (Admin only)
 *     tags: [Admin - Products]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *               stock:
 *                 type: integer
 *               imageUrl:
 *                 type: string
 *               categoryId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Product updated successfully
 *       400:
 *         description: Invalid input or product not found
 */
router.post('/admin/:id/update', requireRole('ADMIN'), productController.updateProduct);

/**
 * @openapi
 * /products/admin/{id}/delete:
 *   post:
 *     summary: Delete a product (Admin only)
 *     tags: [Admin - Products]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Product deleted successfully
 *       400:
 *         description: Product not found
 */
router.post('/admin/:id/delete', requireRole('ADMIN'), productController.deleteProduct);

/**
 * @openapi
 * /products/{id}:
 *   get:
 *     summary: Get single product by ID
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Product details
 *       404:
 *         description: Product not found
 */
router.get('/:id', productController.getProductById);

module.exports = router;
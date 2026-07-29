// src/config/swagger.js
const swaggerJSDoc = require('swagger-jsdoc');
const path = require('path');

const options = {
    definition: {
        openapi: '3.0.0',
        info: {
        title: 'E-Commerce API',
        version: '1.0.0',
        description: 'Interactive API documentation for backend testing',
        },
        servers: [
        {
            url: 'http://localhost:3000',
            description: 'Development Server',
        },
        ],
        components: {
        securitySchemes: {
            bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
            description: 'Enter your JWT token (obtained from POST /auth/login)',
            },
            cookieAuth: {
            type: 'apiKey',
            in: 'cookie',
            name: 'token',
            },
        },
        },
        // Enables security globally across Swagger endpoints
        security: [
        {
            bearerAuth: [],
        },
        {
            cookieAuth: [],
        },
        ],
    },
    // Use path.resolve with forward slashes for cross-platform compatibility
    apis: [path.resolve(__dirname, '../routes/*.js').replace(/\\/g, '/')],
};

module.exports = swaggerJSDoc(options);
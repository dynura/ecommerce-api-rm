require('dotenv').config();
var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
var expressLayouts = require('express-ejs-layouts');

var swaggerUi = require('swagger-ui-express');
var swaggerSpec = require('./src/config/swagger');

// Import custom middleware
var { authenticate } = require('./src/middleware/authMiddleware');
var errorHandler = require('./src/middleware/errorHandler');

// Import main route aggregator
var indexRouter = require('./src/routes/index');

var app = express();

// 1. Setup EJS Layouts
app.use(expressLayouts);
app.set('layout', 'layouts/main');

// 2. Setup View Engine pointing to src/views
app.set('views', path.join(__dirname, 'src/views'));
app.set('view engine', 'ejs');

// 3. Core Middlewares
app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// 4. Global Auth Middleware
app.use(authenticate);

// 5. Mount Swagger UI BEFORE routes and 404 handler
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// 6. Mount Main App Routes
app.use('/', indexRouter);

// 7. Catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404, 'Page Not Found'));
});

// 8. Custom Centralized Error Handler
app.use(errorHandler);

// Start Server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log(`Swagger UI available at http://localhost:${PORT}/api-docs`);
});

module.exports = app;
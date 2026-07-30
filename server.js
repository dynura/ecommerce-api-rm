require('dotenv').config();
var createError = require('http-errors');
var express = require('express');
var path = require('path');
var helmet = require('helmet');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
var expressLayouts = require('express-ejs-layouts');

var swaggerUi = require('swagger-ui-express');
var swaggerSpec = require('./src/config/swagger');

// Import webhook controller
var webhookController = require('./src/controllers/webhookController');

// Import custom middleware
var { authenticate } = require('./src/middleware/authMiddleware');
var errorHandler = require('./src/middleware/errorHandler');

// Import main route aggregator
var indexRouter = require('./src/routes/index');

var app = express();

// Set secure HTTP headers
app.use(helmet({
    contentSecurityPolicy: false, // Set to false if Swagger UI styling gets blocked in dev
}));

// 1. Setup EJS Layouts
app.use(expressLayouts);
app.set('layout', 'layouts/main');

// 2. Setup View Engine pointing to src/views
app.set('views', path.join(__dirname, 'src/views'));
app.set('view engine', 'ejs');

// 3. Core Middlewares
app.use(logger('dev'));

// Configure express.json to attach rawBody for the Stripe webhook
app.use(
  express.json({
    verify: (req, res, buf) => {
      if (req.originalUrl === '/webhook') {
        req.rawBody = buf;
      }
    },
  })
);

app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// 4. Mount Webhook Route
app.post('/webhook', webhookController.handleStripeWebhook);

// 5. Global Auth Middleware
app.use(authenticate);

// 6. Mount Swagger UI BEFORE routes and 404 handler (Development only)
if (process.env.NODE_ENV !== 'production') {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  console.log(`Swagger UI enabled at /api-docs`);
}

// 7. Mount Main App Routes
app.use('/', indexRouter);

// 8. Catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404, 'Page Not Found'));
});

// 9. Custom Centralized Error Handler
app.use(errorHandler);

// Start Server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log(`Swagger UI available at http://localhost:${PORT}/api-docs`);
});

module.exports = app;
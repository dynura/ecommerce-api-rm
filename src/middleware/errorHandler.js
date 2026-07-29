function errorHandler(err, req, res, next) {
    const status = err.status || 500;
    
    // Log error details during development
    if (process.env.NODE_ENV !== 'production') {
        console.error(`[Error] ${err.message}`, err.stack);
    }

    res.status(status);

  // If request expects JSON (API client), send JSON error response
    if (req.xhr || req.headers.accept?.includes('application/json')) {
        return res.json({
        error: {
            message: err.message || 'Internal Server Error',
            status: status,
        },
        });
    }

  // Render the error EJS page
    res.render('pages/error', {
        message: err.message || 'An unexpected error occurred.',
        error: process.env.NODE_ENV === 'development' ? err : {},
    });
}

module.exports = errorHandler;
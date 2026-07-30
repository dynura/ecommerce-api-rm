function errorHandler(err, req, res, next) {
    const status = err.status || 500;
    
    if (process.env.NODE_ENV !== 'production') {
        const sanitizedBody = { ...req.body };
        if (sanitizedBody.password) sanitizedBody.password = '***';
        if (sanitizedBody.confirmPassword) sanitizedBody.confirmPassword = '***';
        if (sanitizedBody.token) sanitizedBody.token = '***';

        console.error(`[Error] ${req.method} ${req.originalUrl}: ${err.message}`);
        console.error('Request Body:', sanitizedBody);
        console.error(err.stack);
    }

    res.status(status);

    if (req.xhr || req.headers.accept?.includes('application/json')) {
        return res.json({
            error: {
                message: err.message || 'Internal Server Error',
                status: status,
            },
        });
    }

    res.render('pages/error', {
        message: err.message || 'An unexpected error occurred.',
        error: process.env.NODE_ENV === 'development' ? err : {},
    });
}

module.exports = errorHandler;
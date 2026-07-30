const logRequest = (req, res, next) => {
    const sanitizedBody = { ...req.body };
    
    // Mask sensitive fields
    if (sanitizedBody.password) sanitizedBody.password = '***';
    if (sanitizedBody.confirmPassword) sanitizedBody.confirmPassword = '***';
    if (sanitizedBody.token) sanitizedBody.token = '***';

    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, sanitizedBody);
    next();
};

module.exports = logRequest;
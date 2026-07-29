const { verifyToken } = require('../utils/auth');

function authenticate(req, res, next) {
    // Grab token from cookies/Bearer auth header
    const token = req.cookies?.token || req.headers.authorization?.split(' ')[1];

    if (!token) {
        req.user = null;
        res.locals.currentUser = null;
        return next();
    }

    const decoded = verifyToken(token);
    if (!decoded) {
        res.clearCookie('token');
        req.user = null;
        res.locals.currentUser = null;
        return next();
    }

    req.user = decoded;
    res.locals.currentUser = decoded; // Makes user data accessible directly in EJS templates
    next();
}

// Higher-order middleware to restrict routes to specific roles (e.g. requireRole('ADMIN'))
function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user) {
        return res.redirect('/auth/login');
        }

        if (!roles.includes(req.user.role)) {
        return res.status(403).render('pages/error', {
            message: '403 Forbidden',
            error: { status: 403, stack: 'You do not have permission to access this resource.' }
        });
        }

        next();
    };
}

module.exports = {
    authenticate,
    requireRole,
};
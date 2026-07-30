const prisma = require('../config/db');
const { verifyToken } = require('../utils/auth');
const isApiRequest = require('../utils/isApiRequest');

async function authenticate(req, res, next) {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;
    const token = req.cookies?.token || bearerToken;

    if (!token) {
        req.user = null;
        res.locals.currentUser = null;
        return next();
    }

    const decoded = verifyToken(token);
    if (!decoded) {
        if (req.cookies?.token) {
            res.clearCookie('token');
        }
        req.user = null;
        res.locals.currentUser = null;
        return next();
    }

    // --- SECURITY FIX: Fetch current DB user & check tokenVersion ---
    try {
        const user = await prisma.user.findUnique({
            where: { id: decoded.id },
            select: { id: true, email: true, role: true, name: true, tokenVersion: true }
        });

        if (!user || (decoded.tokenVersion !== undefined && decoded.tokenVersion !== user.tokenVersion)) {
            if (req.cookies?.token) {
                res.clearCookie('token');
            }
            req.user = null;
            res.locals.currentUser = null;
            return next();
        }

        req.user = user;
        res.locals.currentUser = user;
        next();
    } catch (err) {
        req.user = null;
        res.locals.currentUser = null;
        next();
    }
}

function requireRole(...roles) {
    return (req, res, next) => {
        const isApi = isApiRequest(req);

        if (!req.user) {
            if (isApi) {
                return res.status(401).json({ error: 'Unauthorized - Please log in' });
            }
            return res.redirect('/auth/login');
        }

        if (!roles.includes(req.user.role)) {
            if (isApi) {
                return res.status(403).json({ error: 'Forbidden - Insufficient permissions' });
            }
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
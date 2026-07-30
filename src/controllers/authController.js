const prisma = require('../config/db');
const { hashPassword, verifyPassword, generateToken, verifyToken } = require('../utils/auth');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../utils/mailer');
const isApiRequest = require('../utils/isApiRequest');

// --- RENDER VIEWS ---

exports.renderRegister = (req, res) => {
    if (isApiRequest(req)) {
        return res.status(200).json({ error: null });
    }
    res.render('pages/auth/register', { error: null });
};

exports.renderLogin = (req, res) => {
    if (isApiRequest(req)) {
        return res.status(200).json({ error: null });
    }
    res.render('pages/auth/login', { error: null });
};

// --- ACTION HANDLERS ---

exports.register = async (req, res, next) => {
    try {
        const { name, email, password, confirmPassword } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ error: 'All fields are required.' });
        }

        if (confirmPassword && password !== confirmPassword) {
            return res.status(400).json({ error: 'Passwords do not match.' });
        }

        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ error: 'Email is already registered.' });
        }

        const hashedPassword = await hashPassword(password);

        // At least 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special character
        const isStrongPassword = (password) => {
            const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
            return strongPasswordRegex.test(password);
        };

        if (!isStrongPassword(password)) {
            return res.status(400).json({
                error: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character (@$!%*?&).'
            });
        }

        const verificationToken = generateToken({ action: 'VERIFY_EMAIL' });

        await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                isVerified: false,
                verificationToken,
            },
        });

        try {
            await sendVerificationEmail(email, verificationToken);
        } catch (mailError) {
            console.error('Brevo SMTP failed to send email:', mailError.message);
        }

        return res.status(200).json({
            error: null,
            message: 'Registration successful! Please check your email to verify your account.',
        });
    } catch (err) {
        next(err);
    }
};

exports.verifyEmail = async (req, res, next) => {
    try {
        const { token } = req.query;

        if (!token) {
            return res.status(400).json({ error: 'Invalid or missing verification token.' });
        }

        const decoded = verifyToken(token);
        if (!decoded || decoded.action !== 'VERIFY_EMAIL') {
            return res.status(400).json({ error: 'Verification link expired or invalid.' });
        }

        const user = await prisma.user.findFirst({
            where: { verificationToken: token },
        });

        if (!user) {
            return res.status(400).json({ error: 'Verification link is invalid or has already been used.' });
        }

        await prisma.user.update({
            where: { id: user.id },
            data: {
                isVerified: true,
                verificationToken: null,
            },
        });

        return res.status(200).json({
            error: null,
            message: 'Email verified successfully! You can now log in.',
        });
    } catch (err) {
        next(err);
    }
};

exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            if (isApiRequest(req)) {
                return res.status(400).json({ error: 'Please enter both email and password.' });
            }
            return res.status(400).render('pages/auth/login', { error: 'Please enter both email and password.' });
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            if (isApiRequest(req)) {
                return res.status(401).json({ error: 'Invalid email or password.' });
            }
            return res.status(401).render('pages/auth/login', { error: 'Invalid email or password.' });
        }

        const isMatch = await verifyPassword(password, user.password);
        if (!isMatch) {
            if (isApiRequest(req)) {
                return res.status(401).json({ error: 'Invalid email or password.' });
            }
            return res.status(401).render('pages/auth/login', { error: 'Invalid email or password.' });
        }

        if (!user.isVerified) {
            if (isApiRequest(req)) {
                return res.status(403).json({ error: 'Please verify your email address before logging in.' });
            }
            return res.status(403).render('pages/auth/login', { error: 'Please verify your email address before logging in.' });
        }

        // Fresh token issued on every login (loginTime ensures unique signature)
        const token = generateToken({ 
            id: user.id, 
            email: user.email, 
            role: user.role, 
            name: user.name,
            tokenVersion: user.tokenVersion,
            loginTime: Date.now() 
        });

        res.cookie('token', token, {
            httpOnly: true, // Prevents client-side JS / XSS access
            secure: process.env.NODE_ENV === 'production', // HTTPS only in prod
            sameSite: 'strict', // CSRF protection
            maxAge: 24 * 60 * 60 * 1000, // 1 day
        });

        if (isApiRequest(req)) {
            return res.status(200).json({
                message: 'Login successful',
                token: token,
                user: { id: user.id, email: user.email, role: user.role, name: user.name }
            });
        }

        res.redirect('/');
    } catch (err) {
        next(err);
    }
};

// --- ADMIN LOGIN ---
exports.adminLogin = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Please enter both email and password.' });
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || user.role !== 'ADMIN') {
            return res.status(403).json({ error: 'Access denied: Admin accounts only.' });
        }

        const isMatch = await verifyPassword(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid admin credentials.' });
        }

        // Fresh token issued on every admin login
        const token = generateToken({ 
            id: user.id, 
            email: user.email, 
            role: user.role, 
            name: user.name,
            tokenVersion: user.tokenVersion,
            loginTime: Date.now() 
        });

        return res.status(200).json({
            message: 'Admin authentication successful',
            token: token,
            role: user.role
        });
    } catch (err) {
        next(err);
    }
};

// --- FORGOT PASSWORD ---
exports.forgotPassword = async (req, res, next) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ error: 'Please provide an email address.' });
        }

        const user = await prisma.user.findUnique({ where: { email } });
        
        // Prevent account enumeration by sending the same success response
        if (!user) {
            return res.status(200).json({
                message: 'If an account exists with that email, a password reset link has been sent to your inbox.',
            });
        }

        // Generate signed JWT reset token with action tag
        const resetToken = generateToken({ id: user.id, action: 'RESET_PASSWORD' });

        try {
            await sendPasswordResetEmail(user.email, resetToken);
        } catch (mailError) {
            console.error('Failed to send reset email:', mailError.message);
        }

        return res.status(200).json({
            message: 'If an account exists with that email, a password reset link has been sent to your inbox.',
        });
    } catch (err) {
        next(err);
    }
};

// --- RESET PASSWORD ---
exports.resetPassword = async (req, res, next) => {
    try {
        const { token, newPassword, confirmPassword } = req.body;

        if (!token || !newPassword) {
            return res.status(400).json({ error: 'Token and new password are required.' });
        }

        if (confirmPassword && newPassword !== confirmPassword) {
            return res.status(400).json({ error: 'Passwords do not match.' });
        }

        // At least 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special character
        const isStrongPassword = (password) => {
            const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
            return strongPasswordRegex.test(password);
        };

        if (!isStrongPassword(password)) {
            return res.status(400).json({
                error: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character (@$!%*?&).'
            });
        }

        const decoded = verifyToken(token);
        if (!decoded || decoded.action !== 'RESET_PASSWORD') {
            return res.status(400).json({ error: 'Invalid or expired password reset link.' });
        }

        const user = await prisma.user.findUnique({
            where: { id: decoded.id },
        });

        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }

        const hashedPassword = await hashPassword(newPassword);

        await prisma.user.update({
            where: { id: user.id },
            data: { 
                password: hashedPassword,
                tokenVersion: { increment: 1 }
            },
        });

        return res.status(200).json({
            message: 'Password reset successfully! You can now log in with your new password.',
        });
    } catch (err) {
        next(err);
    }
};

exports.logout = (req, res) => {
    res.clearCookie('token');
    if (isApiRequest(req)) {
        return res.status(200).json({ message: 'Logout successfully' });
    }
    res.redirect('/auth/login');
};
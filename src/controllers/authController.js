const prisma = require('../config/db');
const { hashPassword, verifyPassword, generateToken, verifyToken } = require('../utils/auth');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../utils/mailer');
const isApiRequest = require('../utils/isApiRequest');

// Helper for password strength validation
const isStrongPassword = (password) => {
    const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return strongPasswordRegex.test(password);
};

// ==========================================
// 1. RENDER VIEWS (GET Controllers)
// ==========================================

exports.renderLogin = (req, res) => {
    if (isApiRequest(req)) {
        return res.status(200).json({ message: 'Login page endpoint active' });
    }
    res.render('pages/auth/login', { 
        title: 'Login', 
        layout: 'layouts/auth', 
        error: null 
    });
};

exports.renderRegister = (req, res) => {
    if (isApiRequest(req)) {
        return res.status(200).json({ message: 'Register page endpoint active' });
    }
    res.render('pages/auth/register', { 
        title: 'Register', 
        layout: 'layouts/auth', 
        error: null 
    });
};

exports.renderForgotPassword = (req, res) => {
    if (isApiRequest(req)) {
        return res.status(200).json({ message: 'Forgot password page endpoint active' });
    }
    res.render('pages/auth/forgot-password', { 
        title: 'Forgot Password', 
        layout: 'layouts/auth', 
        error: null,
        message: null
    });
};

exports.renderResetPassword = (req, res) => {
    if (isApiRequest(req)) {
        return res.status(200).json({ message: 'Reset password page endpoint active' });
    }
    res.render('pages/auth/reset-password', { 
        title: 'Reset Password', 
        layout: 'layouts/auth', 
        token: req.query.token || '',
        error: null 
    });
};

exports.renderVerifyEmail = (req, res) => {
    if (isApiRequest(req)) {
        return res.status(200).json({ message: 'Verify email page endpoint active' });
    }
    res.render('pages/auth/verify-email', { 
        title: 'Verify Email', 
        layout: 'layouts/auth', 
        error: null 
    });
};

exports.renderConfirmVerifyEmail = (req, res) => {
    if (isApiRequest(req)) {
        return res.status(200).json({ message: 'Confirm verify email page endpoint active' });
    }
    res.render('pages/auth/confirm-verify-email', { 
        title: 'Confirm Email Verification', 
        layout: 'layouts/auth', 
        error: null 
    });
};

exports.renderAdminLogin = (req, res) => {
    if (isApiRequest(req)) {
        return res.status(200).json({ message: 'Admin login page endpoint active' });
    }
    res.render('pages/admin/login', { 
        title: 'Admin Login', 
        layout: 'layouts/auth', 
        error: null 
    });
};

// ==========================================
// 2. ACTION HANDLERS (POST / PUT / GET Actions)
// ==========================================

exports.register = async (req, res, next) => {
    try {
        const { name, email, password, confirmPassword } = req.body;

        if (!name || !email || !password) {
            const error = 'All fields are required.';
            if (isApiRequest(req)) return res.status(400).json({ error });
            return res.status(400).render('pages/auth/register', { title: 'Register', layout: 'layouts/auth', error });
        }

        if (confirmPassword && password !== confirmPassword) {
            const error = 'Passwords do not match.';
            if (isApiRequest(req)) return res.status(400).json({ error });
            return res.status(400).render('pages/auth/register', { title: 'Register', layout: 'layouts/auth', error });
        }

        if (!isStrongPassword(password)) {
            const error = 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character (@$!%*?&).';
            if (isApiRequest(req)) return res.status(400).json({ error });
            return res.status(400).render('pages/auth/register', { title: 'Register', layout: 'layouts/auth', error });
        }

        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            const error = 'Email is already registered.';
            if (isApiRequest(req)) return res.status(400).json({ error });
            return res.status(400).render('pages/auth/register', { title: 'Register', layout: 'layouts/auth', error });
        }

        const hashedPassword = await hashPassword(password);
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

        if (isApiRequest(req)) {
            return res.status(200).json({
                error: null,
                message: 'Registration successful! Please check your email to verify your account.',
            });
        }

        res.redirect('/auth/verify-email');
    } catch (err) {
        next(err);
    }
};

exports.verifyEmail = async (req, res, next) => {
    try {
        const { token } = req.query;

        if (!token) {
            const error = 'Invalid or missing verification token.';
            if (isApiRequest(req)) return res.status(400).json({ error });
            return res.status(400).render('pages/auth/verify-email', { title: 'Verify Email', layout: 'layouts/auth', error });
        }

        const decoded = verifyToken(token);
        if (!decoded || decoded.action !== 'VERIFY_EMAIL') {
            const error = 'Verification link expired or invalid.';
            if (isApiRequest(req)) return res.status(400).json({ error });
            return res.status(400).render('pages/auth/verify-email', { title: 'Verify Email', layout: 'layouts/auth', error });
        }

        const user = await prisma.user.findFirst({
            where: { verificationToken: token },
        });

        if (!user) {
            const error = 'Verification link is invalid or has already been used.';
            if (isApiRequest(req)) return res.status(400).json({ error });
            return res.status(400).render('pages/auth/verify-email', { title: 'Verify Email', layout: 'layouts/auth', error });
        }

        await prisma.user.update({
            where: { id: user.id },
            data: {
                isVerified: true,
                verificationToken: null,
            },
        });

        if (isApiRequest(req)) {
            return res.status(200).json({
                error: null,
                message: 'Email verified successfully! You can now log in.',
            });
        }

        res.redirect('/auth/confirm-verify-email');
    } catch (err) {
        next(err);
    }
};

exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            const error = 'Please enter both email and password.';
            if (isApiRequest(req)) return res.status(400).json({ error });
            return res.status(400).render('pages/auth/login', { title: 'Login', layout: 'layouts/auth', error });
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            const error = 'Invalid email or password.';
            if (isApiRequest(req)) return res.status(401).json({ error });
            return res.status(401).render('pages/auth/login', { title: 'Login', layout: 'layouts/auth', error });
        }

        const isMatch = await verifyPassword(password, user.password);
        if (!isMatch) {
            const error = 'Invalid email or password.';
            if (isApiRequest(req)) return res.status(401).json({ error });
            return res.status(401).render('pages/auth/login', { title: 'Login', layout: 'layouts/auth', error });
        }

        if (!user.isVerified) {
            const error = 'Please verify your email address before logging in.';
            if (isApiRequest(req)) return res.status(403).json({ error });
            return res.status(403).render('pages/auth/login', { title: 'Login', layout: 'layouts/auth', error });
        }

        const token = generateToken({ 
            id: user.id, 
            email: user.email, 
            role: user.role, 
            name: user.name,
            tokenVersion: user.tokenVersion,
            loginTime: Date.now() 
        });

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 24 * 60 * 60 * 1000,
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

exports.adminLogin = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            const error = 'Please enter both email and password.';
            if (isApiRequest(req)) return res.status(400).json({ error });
            return res.status(400).render('pages/admin/login', { title: 'Admin Login', layout: 'layouts/auth', error });
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || user.role !== 'ADMIN') {
            const error = 'Access denied: Admin accounts only.';
            if (isApiRequest(req)) return res.status(403).json({ error });
            return res.status(403).render('pages/admin/login', { title: 'Admin Login', layout: 'layouts/auth', error });
        }

        const isMatch = await verifyPassword(password, user.password);
        if (!isMatch) {
            const error = 'Invalid admin credentials.';
            if (isApiRequest(req)) return res.status(401).json({ error });
            return res.status(401).render('pages/admin/login', { title: 'Admin Login', layout: 'layouts/auth', error });
        }

        const token = generateToken({ 
            id: user.id, 
            email: user.email, 
            role: user.role, 
            name: user.name,
            tokenVersion: user.tokenVersion,
            loginTime: Date.now() 
        });

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 24 * 60 * 60 * 1000,
        });

        if (isApiRequest(req)) {
            return res.status(200).json({
                message: 'Admin authentication successful',
                token: token,
                role: user.role
            });
        }

        res.redirect('/admin/dashboard');
    } catch (err) {
        next(err);
    }
};

exports.forgotPassword = async (req, res, next) => {
    try {
        const { email } = req.body;

        if (!email) {
            const error = 'Please provide an email address.';
            if (isApiRequest(req)) return res.status(400).json({ error });
            return res.status(400).render('pages/auth/forgot-password', { title: 'Forgot Password', layout: 'layouts/auth', error, message: null });
        }

        const user = await prisma.user.findUnique({ where: { email } });
        const successMessage = 'If an account exists with that email, a password reset link has been sent to your inbox.';

        if (user) {
            const resetToken = generateToken({ id: user.id, action: 'RESET_PASSWORD' });
            try {
                await sendPasswordResetEmail(user.email, resetToken);
            } catch (mailError) {
                console.error('Failed to send reset email:', mailError.message);
            }
        }

        if (isApiRequest(req)) {
            return res.status(200).json({ message: successMessage });
        }

        res.render('pages/auth/forgot-password', { 
            title: 'Forgot Password', 
            layout: 'layouts/auth', 
            error: null, 
            message: successMessage 
        });
    } catch (err) {
        next(err);
    }
};

exports.resetPassword = async (req, res, next) => {
    try {
        const { token, newPassword, confirmPassword } = req.body;

        if (!token || !newPassword) {
            const error = 'Token and new password are required.';
            if (isApiRequest(req)) return res.status(400).json({ error });
            return res.status(400).render('pages/auth/reset-password', { title: 'Reset Password', layout: 'layouts/auth', token: token || '', error });
        }

        if (confirmPassword && newPassword !== confirmPassword) {
            const error = 'Passwords do not match.';
            if (isApiRequest(req)) return res.status(400).json({ error });
            return res.status(400).render('pages/auth/reset-password', { title: 'Reset Password', layout: 'layouts/auth', token, error });
        }

        if (!isStrongPassword(newPassword)) {
            const error = 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character (@$!%*?&).';
            if (isApiRequest(req)) return res.status(400).json({ error });
            return res.status(400).render('pages/auth/reset-password', { title: 'Reset Password', layout: 'layouts/auth', token, error });
        }

        const decoded = verifyToken(token);
        if (!decoded || decoded.action !== 'RESET_PASSWORD') {
            const error = 'Invalid or expired password reset link.';
            if (isApiRequest(req)) return res.status(400).json({ error });
            return res.status(400).render('pages/auth/reset-password', { title: 'Reset Password', layout: 'layouts/auth', token, error });
        }

        const user = await prisma.user.findUnique({ where: { id: decoded.id } });
        if (!user) {
            const error = 'User not found.';
            if (isApiRequest(req)) return res.status(404).json({ error });
            return res.status(404).render('pages/auth/reset-password', { title: 'Reset Password', layout: 'layouts/auth', token, error });
        }

        const hashedPassword = await hashPassword(newPassword);

        await prisma.user.update({
            where: { id: user.id },
            data: { 
                password: hashedPassword,
                tokenVersion: { increment: 1 }
            },
        });

        if (isApiRequest(req)) {
            return res.status(200).json({
                message: 'Password reset successfully! You can now log in with your new password.',
            });
        }

        res.redirect('/auth/login');
    } catch (err) {
        next(err);
    }
};

exports.logout = (req, res) => {
    res.clearCookie('token');
    if (isApiRequest(req)) {
        return res.status(200).json({ message: 'Logged out successfully' });
    }
    res.redirect('/auth/login');
};
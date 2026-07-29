const prisma = require('../config/db');
const { hashPassword, verifyPassword, generateToken, verifyToken } = require('../utils/auth');
const { sendVerificationEmail } = require('../utils/mailer');

// Helper to check if the request comes from an API client (like Swagger UI or Postman)
const isApiRequest = (req) => req.xhr || req.headers.accept?.includes('application/json') || req.path.startsWith('/api');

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
        
        // 1. Generate the verification token
        const verificationToken = generateToken({ action: 'VERIFY_EMAIL' });

        // 2. Create the user storing the verificationToken in DB
        const newUser = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                isVerified: false,
                verificationToken, // Saved to DB
            },
        });

        // Safely attempt email delivery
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

        // 1. Verify token signature/expiration
        const decoded = verifyToken(token);
        if (!decoded || decoded.action !== 'VERIFY_EMAIL') {
            return res.status(400).json({ error: 'Verification link expired or invalid.' });
        }

        // 2. Check if token exists in DB (ensures single-use)
        const user = await prisma.user.findFirst({
            where: { verificationToken: token },
        });

        if (!user) {
            return res.status(400).json({ error: 'Verification link is invalid or has already been used.' });
        }

        // 3. Mark user verified and clear the token from DB
        await prisma.user.update({
            where: { id: user.id },
            data: {
                isVerified: true,
                verificationToken: null, // Revoke token after single use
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

        // Generate auth session token
        const token = generateToken({ id: user.id, email: user.email, role: user.role, name: user.name });

        // Save token to HTTP-only cookie
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 24 * 60 * 60 * 1000, // 1 day
        });

        if (isApiRequest(req)) {
            return res.status(200).json({ message: 'Auth updated successfully' });
        }
        res.redirect('/');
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
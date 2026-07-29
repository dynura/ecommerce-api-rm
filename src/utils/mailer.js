const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp-relay.brevo.com',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false, // true for 465, false for 587
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
    },
    tls: {
        rejectUnauthorized: false, // Bypasses self-signed certificate errors locally
    },
});

async function sendVerificationEmail(toEmail, token) {
    const verificationUrl = `${process.env.APP_URL || 'http://localhost:3000'}/auth/verify-email?token=${token}`;

    const mailOptions = {
        from: `"E-Commerce Store" <${process.env.SMTP_FROM_EMAIL}>`,
        to: toEmail,
        subject: 'Verify your email address',
        html: `
        <h2>Welcome to our store!</h2>
        <p>Please click the link below to verify your account before logging in:</p>
        <a href="${verificationUrl}" style="background-color: #373737; color: white; padding: 10px 20px; text-decoration: none; display: inline-block; border-radius: 5px;">Verify Email</a>
        `,
    };

    return transporter.sendMail(mailOptions);
}

module.exports = { sendVerificationEmail };
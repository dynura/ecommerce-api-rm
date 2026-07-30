require('dotenv').config();
const prisma = require('../src/config/db');
const bcrypt = require('bcryptjs');

async function seed() {
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
        console.error('Error: ADMIN_EMAIL and ADMIN_PASSWORD must be defined in .env');
        process.exit(1);
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const admin = await prisma.user.upsert({
        where: { email },
        update: { role: 'ADMIN' },
        create: {
        email,
        password: hashedPassword,
        name: 'System Admin',
        role: 'ADMIN',
        isVerified: true,
        },
    });

    console.log(`Admin user synchronized successfully: ${admin.email}`);
}

seed()
    .catch((err) => {
        console.error('Seeding failed:', err);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
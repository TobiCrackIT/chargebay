import bcrypt from 'bcryptjs';
import { db } from './index.js';
import { users, chargingBays, operatingHours } from './schema.js';

const seed = async () => {
    console.log('🌱 Seeding database...');

    // Create admin user
    const passwordHash = await bcrypt.hash('Admin123!', 12);

    const [admin] = await db
        .insert(users)
        .values({
            email: 'admin@chargebay.app',
            passwordHash,
            name: 'Admin User',
            role: 'admin',
            emailVerified: true,
        })
        .onConflictDoNothing()
        .returning();

    if (admin) {
        console.log('✅ Created admin user: admin@chargebay.app / Admin123!');
    } else {
        console.log('ℹ️ Admin user already exists');
    }

    // Create sample charging bays
    const bayNames = ['Bay A', 'Bay B', 'Bay C', 'Bay D', 'Bay E'];

    for (const name of bayNames) {
        const [bay] = await db
            .insert(chargingBays)
            .values({
                name,
                description: `Charging bay ${name}`,
                isActive: true,
            })
            .onConflictDoNothing()
            .returning();

        if (bay) {
            // Create operating hours (Mon-Fri 7 AM - 7 PM)
            const defaultHours = [];
            for (let day = 0; day <= 6; day++) {
                defaultHours.push({
                    chargingBayId: bay.id,
                    dayOfWeek: day,
                    openTime: '07:00',
                    closeTime: '19:00',
                    isClosed: day === 0 || day === 6, // Closed on weekends
                });
            }

            await db.insert(operatingHours).values(defaultHours);
            console.log(`✅ Created charging bay: ${name}`);
        }
    }

    console.log('🌱 Seeding complete!');
    process.exit(0);
};

seed().catch((err) => {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
});

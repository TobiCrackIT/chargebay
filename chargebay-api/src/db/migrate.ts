import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { env } from '../config/env.js';

const runMigrations = async () => {
    const client = postgres(env.DATABASE_URL, { max: 1 });
    const db = drizzle(client);

    console.log('🔄 Running migrations...');

    await migrate(db, { migrationsFolder: './drizzle' });

    console.log('✅ Migrations completed!');

    await client.end();
    process.exit(0);
};

runMigrations().catch((err) => {
    console.error('❌ Migration failed:', err);
    process.exit(1);
});

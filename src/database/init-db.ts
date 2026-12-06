import pg from 'pg';

import { config } from '@/config';
import { logger } from '@/utils/logger';

export async function initDB() {
    logger.info('Connecting to PostgreSQL...');

    const pool = new pg.Pool({
        user: config.PGUSER,
        password: config.PGPASSWORD,
        host: config.PGHOST,
        database: 'postgres',
        port: config.PGPORT,
        max: 1,
    });

    try {
        await pool.query(`CREATE DATABASE "${config.PGDATABASE}" `);
    } catch (error: unknown) {
        if (error instanceof Error && 'code' in error && error.code === '42P04') {
            logger.info('Database already exists, skipping creation');
        } else {
            throw error;
        }
    }

    await pool.end();
}

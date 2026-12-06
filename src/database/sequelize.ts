import { Sequelize } from 'sequelize';

import { config } from '@/config';

export const sequelize = new Sequelize({
    dialect: 'postgres',
    password: config.PGPASSWORD,
    host: config.PGHOST,
    username: config.PGUSER,
    port: config.PGPORT,
    database: config.PGDATABASE,
    pool: {
        max: 20,
    },
    logging: false,
});

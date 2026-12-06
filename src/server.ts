import express, { Router } from 'express';
import http from 'http';

import { config } from '@/config';
import { middleware } from '@/middleware';
import { initDB } from '@/database/init-db';
import { sequelize } from '@/database/sequelize';
import { logger } from '@/utils/logger';
import { socketIOServer } from '@/websockets/main';
import { authRouter } from '@/routes/auth.router';

if (config.NODE_ENV !== 'production') {
    logger.warn('----------------------NON-PRODUCTION MODE----------------');
    logger.warn(
        'The server is running in a non-production mode. This may reduce security. Ensure that you are aware of the implications and take necessary precautions. To run the server in production mode, set the NODE_ENV environment variable to "production".',
    );
}

const app = express();

export const server = http.createServer(app);

socketIOServer.attach(server);

(async () => {
    await initDB();
    await sequelize.authenticate();
    await sequelize.sync();

    app.set('trust proxy', config.TRUST_PROXY_DEPTH);
    app.use(middleware.requestMiddleware);

    const apiServer = Router();
    apiServer.use('/auth', authRouter);

    app.use('/api/v1', apiServer);

    app.use(middleware.resultGlobalErrorHandler);

    server.listen(config.PORT, () => {
        logger.info(`> Server is running on http://localhost:${config.PORT}`);
    });
})();

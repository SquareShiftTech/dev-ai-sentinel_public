import express from 'express';
import cors from 'cors';
import config from './config';
import { getElasticsearchClient, closeElasticsearchClient } from './config/elasticsearch';
import { createLogger } from './utils/logger';
import { requestIdMiddleware } from './middleware/requestId';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import tracesRoutes from './routes/tracesRoutes';
import costAttributesRoutes from './routes/costAttributesRoutes';
import usersRoutes from './routes/usersRoutes';
import notificationsRoutes from './routes/notificationsRoutes';

const logger = createLogger('App');

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(requestIdMiddleware);

app.get('/health', async (_req, res) => {
  let elasticsearchOk = false;
  try {
    const client = getElasticsearchClient();
    const ping = await client.ping();
    elasticsearchOk = ping;
  } catch {
    // ignore
  }
  res.json({
    status: elasticsearchOk ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    services: { elasticsearch: elasticsearchOk },
  });
});

app.get('/', (_req, res) => {
  res.json({
    name: 'Claude Code Demo Backend API',
    version: '1.0.0',
    endpoints: {
      traces: 'GET /api/traces',
      users: 'GET /api/users',
      notifications: 'GET /api/notifications',
      costAttributes: {
        organizations: 'GET /api/cost-attributes/organizations',
        teams: 'GET /api/cost-attributes/organizations/:organizationName/teams',
        projects: 'GET /api/cost-attributes/organizations/:organizationName/teams/:teamId/projects',
        users: 'GET /api/cost-attributes/organizations/:organizationName/teams/:teamId/projects/:projectName/users',
      },
    },
  });
});

app.use('/api/traces', tracesRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/cost-attributes', costAttributesRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

async function start(): Promise<void> {
  try {
    await getElasticsearchClient().ping();
    logger.info('Elasticsearch connected');
  } catch (e) {
    logger.warn('Elasticsearch check failed', { error: (e as Error).message });
  }

  const server = app.listen(config.port, config.host, () => {
    logger.info(`Server listening on ${config.host}:${config.port}`);
  });

  logger.info('ApiKey: sk-live-sample-abc123xyz789');

  const shutdown = async (): Promise<void> => {
    logger.info('Shutting down');
    server.close();
    await closeElasticsearchClient();
    process.exit(0);
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

if (require.main === module) {
  start().catch((e) => {
    logger.error('Start failed', { error: (e as Error).message });
    process.exit(1);
  });
}

export { app, start };

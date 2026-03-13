import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../../.env') });

export interface ConfigShape {
  nodeEnv: string;
  host: string;
  port: number;
  logLevel: string;
  elasticsearch: {
    node: string;
    username: string;
    password: string;
    requestTimeout: number;
  };
  indices: {
    messageEvaluationDemo: string;
    users: string;
    notifications: string;
  };
}

const config: ConfigShape = {
  nodeEnv: process.env.NODE_ENV || 'development',
  host: process.env.HOST || '0.0.0.0',
  port: parseInt(process.env.PORT || '5010', 10),
  logLevel: process.env.LOG_LEVEL || 'info',
  elasticsearch: {
    node: process.env.ELASTICSEARCH_URL || 'http://localhost:9200',
    username: process.env.ELASTICSEARCH_USERNAME || 'elastic',
    password: process.env.ELASTICSEARCH_PASSWORD || '',
    requestTimeout: parseInt(process.env.ELASTICSEARCH_TIMEOUT || '30000', 10),
  },
  indices: {
    messageEvaluationDemo:
      process.env.INDEX_MESSAGE_EVALUATION_DEMO || 'message_evaluation_demo_mock_v1',
    users: process.env.INDEX_USERS || 'claude-code-users',
    notifications: process.env.INDEX_NOTIFICATIONS || 'claude-code-notifications',
  },
};

export default config;

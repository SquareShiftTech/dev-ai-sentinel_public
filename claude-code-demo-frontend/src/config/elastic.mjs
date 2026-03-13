// Shared ES client factory — used by proxy server
import { Client } from '@elastic/elasticsearch';
import dotenv from 'dotenv';
dotenv.config();

export function createESClient() {
  const config = {};
  if (process.env.ELASTIC_CLOUD_ID) {
    config.cloud = { id: process.env.ELASTIC_CLOUD_ID };
  } else if (process.env.ELASTIC_URL) {
    config.node = process.env.ELASTIC_URL;
  } else {
    config.node = 'http://localhost:9200';
  }
  if (process.env.ELASTIC_API_KEY) {
    config.auth = { apiKey: process.env.ELASTIC_API_KEY };
  } else if (process.env.ELASTIC_USERNAME) {
    config.auth = {
      username: process.env.ELASTIC_USERNAME,
      password: process.env.ELASTIC_PASSWORD,
    };
  }
  return new Client(config);
}

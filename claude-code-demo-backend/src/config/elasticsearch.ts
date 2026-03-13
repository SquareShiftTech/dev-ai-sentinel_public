import { Client } from '@elastic/elasticsearch';
import config from './index';

let clientInstance: Client | null = null;

export function getElasticsearchClient(): Client {
  if (!clientInstance) {
    clientInstance = new Client({
      node: config.elasticsearch.node,
      auth: {
        username: config.elasticsearch.username,
        password: config.elasticsearch.password,
      },
      requestTimeout: config.elasticsearch.requestTimeout,
    });
  }
  return clientInstance;
}

export async function closeElasticsearchClient(): Promise<void> {
  if (clientInstance) {
    await clientInstance.close();
    clientInstance = null;
  }
}

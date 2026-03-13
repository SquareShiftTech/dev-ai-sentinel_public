import { Client } from '@elastic/elasticsearch';
import config from '../config';
import type { UserIndexDoc, UserResponseItem } from '../types';

const INDEX = config.indices.users;

export async function getUsers(client: Client): Promise<UserResponseItem[]> {
  const all: UserResponseItem[] = [];
  let from = 0;
  const size = 500;

  for (;;) {
    const response = await client.search({
      index: INDEX,
      body: {
        from,
        size,
        query: { match_all: {} },
      },
    });

    const hits = (response.hits.hits ?? []) as Array<{
      _id: string;
      _source: UserIndexDoc;
    }>;
    if (hits.length === 0) break;

    for (const hit of hits) {
      const user = hit._source?.user;
      const email = (user?.email ?? '').trim();
      const name = (user?.name ?? email ?? '').trim();
      all.push({
        id: hit._id,
        name: name || '—',
        email: email || '—',
      });
    }
    if (hits.length < size) break;
    from += size;
  }

  return all;
}

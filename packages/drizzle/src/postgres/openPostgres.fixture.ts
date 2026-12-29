import { randomUUID } from "node:crypto";
import { Client, Pool } from "pg";

/** An empty database of its own, because several runs share one server. */
export const openPostgres = async () => {
  const { DATABASE_URL = "" } = process.env;
  const name = `grant_${randomUUID().replaceAll("-", "")}`;
  const url = new URL(DATABASE_URL);

  const command = async (text: string) => {
    const client = new Client({ connectionString: DATABASE_URL });

    await client.connect();
    await client.query(text);
    await client.end();
  };

  await command(`create database ${name}`);
  url.pathname = `/${name}`;

  // One connection, because a setting such as `enable_seqscan` belongs to it.
  const pool = new Pool({ connectionString: url.href, max: 1 });

  return {
    url: url.href,
    pool,
    close: async () => {
      await pool.end();
      await command(`drop database ${name} with (force)`);
    },
  };
};

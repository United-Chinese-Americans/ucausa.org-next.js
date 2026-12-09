import { Connector, IpAddressTypes } from "@google-cloud/cloud-sql-connector";
import { Pool, type PoolClient } from "pg";

// Cloud SQL Postgres, reached through the Cloud SQL connector both on Cloud Run
// and locally (it uses Application Default Credentials and needs no proxy).

let poolPromise: Promise<Pool> | null = null;
let connector: Connector | null = null;

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

async function createPool(): Promise<Pool> {
  connector ??= new Connector();
  const options = await connector.getOptions({
    instanceConnectionName: required("INSTANCE_CONNECTION_NAME"),
    ipType: IpAddressTypes.PUBLIC,
  });
  return new Pool({
    ...options,
    user: required("DB_USER"),
    password: required("DB_PASSWORD"),
    database: required("DB_NAME"),
    max: 5,
  });
}

export function getPool(): Promise<Pool> {
  if (!poolPromise) {
    poolPromise = createPool().catch((err) => {
      poolPromise = null;
      throw err;
    });
  }
  return poolPromise;
}

/** Ends the pool and the connector's background refresh, so scripts can exit. */
export async function closeDb(): Promise<void> {
  if (poolPromise) await (await poolPromise).end().catch(() => {});
  poolPromise = null;
  connector?.close();
  connector = null;
}

export async function query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  const pool = await getPool();
  const result = await pool.query(sql, params);
  return result.rows as T[];
}

export async function withTx<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const pool = await getPool();
  const client = await pool.connect();
  try {
    await client.query("begin");
    const value = await fn(client);
    await client.query("commit");
    return value;
  } catch (err) {
    await client.query("rollback").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

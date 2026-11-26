import { MongoClient, type Db } from "mongodb";
import { seedCatalog } from "./catalog-seed";

const DEFAULT_DB = "labapp";

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "MongoDB is not configured. Add MONGODB_URI to the environment and restart the app.",
    );
    this.name = "DatabaseNotConfiguredError";
  }
}

type MongoGlobal = typeof globalThis & {
  __labappMongoClient?: Promise<MongoClient>;
  __labappMongoIndexes?: Promise<void>;
};

const globalForMongo = globalThis as MongoGlobal;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI?.trim());
}

function getUri(): string {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new DatabaseNotConfiguredError();
  }
  return uri;
}

function getDatabaseName(): string {
  return process.env.MONGODB_DB?.trim() || DEFAULT_DB;
}

function getClient(): Promise<MongoClient> {
  if (!globalForMongo.__labappMongoClient) {
    const client = new MongoClient(getUri(), {
      serverSelectionTimeoutMS: 8_000,
      maxPoolSize: 10,
    });
    globalForMongo.__labappMongoClient = client.connect().catch((error) => {
      globalForMongo.__labappMongoClient = undefined;
      throw error;
    });
  }

  return globalForMongo.__labappMongoClient;
}

async function ensureIndexes(db: Db): Promise<void> {
  if (!globalForMongo.__labappMongoIndexes) {
    globalForMongo.__labappMongoIndexes = (async () => {
      await Promise.all([
        db.collection("users").createIndexes([
          { key: { email: 1 }, name: "users_email_unique", unique: true },
          {
            key: { username: 1 },
            name: "users_username_unique",
            unique: true,
            partialFilterExpression: { username: { $type: "string" } },
          },
          { key: { role: 1 }, name: "users_role" },
        ]),
        db.collection("assignments").createIndexes([
          {
            key: { itemId: 1, responsibility: 1 },
            name: "assignments_item_responsibility",
          },
          { key: { adminId: 1 }, name: "assignments_admin" },
          {
            key: { itemId: 1, responsibility: 1, adminId: 1 },
            name: "assignments_unique",
            unique: true,
          },
        ]),
        db.collection("requests").createIndexes([
          {
            key: { "createdBy.userId": 1, updatedAt: -1 },
            name: "requests_creator",
          },
          {
            key: { "assignees.userId": 1, updatedAt: -1 },
            name: "requests_assignee",
          },
          { key: { status: 1 }, name: "requests_status" },
          {
            key: { expiresAt: 1 },
            name: "requests_ttl_30d",
            expireAfterSeconds: 0,
          },
        ]),
        db.collection("bookings").createIndexes([
          { key: { userId: 1, date: 1 }, name: "bookings_user_date" },
          {
            key: { itemId: 1, date: 1, start: 1, end: 1 },
            name: "bookings_item_date_times",
          },
          { key: { roomId: 1, date: 1, start: 1 }, name: "bookings_room_date" },
          {
            key: { equipmentId: 1, date: 1, start: 1 },
            name: "bookings_equipment_date",
          },
          {
            key: { expiresAt: 1 },
            name: "bookings_ttl_90d",
            expireAfterSeconds: 0,
          },
        ]),
        db.collection("usageLogs").createIndexes([
          { key: { itemId: 1, createdAt: -1 }, name: "usage_item_created" },
          { key: { createdAt: -1 }, name: "usage_created" },
          {
            key: { expiresAt: 1 },
            name: "usage_ttl_90d",
            expireAfterSeconds: 0,
          },
        ]),
        db.collection("equipmentLocations").createIndexes([
          { key: { updatedAt: -1 }, name: "locations_updated" },
        ]),
        db.collection("items").createIndexes([
          { key: { kind: -1, order: 1 }, name: "items_kind_order" },
        ]),
      ]);
      await seedCatalog(db);
    })().catch((error) => {
      globalForMongo.__labappMongoIndexes = undefined;
      throw error;
    });
  }

  await globalForMongo.__labappMongoIndexes;
}

export async function getDb(): Promise<Db> {
  const client = await getClient();
  const db = client.db(getDatabaseName());
  await ensureIndexes(db);
  return db;
}

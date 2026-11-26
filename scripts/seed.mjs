#!/usr/bin/env node
/**
 * Create the bootstrap accounts described in .env.
 *
 * Run with `npm run seed`. Existing accounts with the same email are updated,
 * so the command is safe to repeat (for example, after changing a password in
 * .env). Missing email/password pairs are skipped.
 *
 * Bootstrap accounts get a password immediately. Accounts created later in the
 * app start without a password and choose one at first sign-in.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { scrypt, randomBytes } from "node:crypto";
import { promisify } from "node:util";
import { MongoClient } from "mongodb";

const scryptAsync = promisify(scrypt);
const envPath = fileURLToPath(new URL("../.env", import.meta.url));

function loadEnvFile() {
  let contents;

  try {
    contents = readFileSync(envPath, "utf8");
  } catch {
    return;
  }

  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const separator = line.indexOf("=");
    if (separator === -1) {
      continue;
    }

    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    // Real environment variables win over .env, which makes it possible to
    // test against a throwaway database without editing the file.
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const key = await scryptAsync(password, salt, 64);
  return `scrypt$${salt}$${key.toString("hex")}`;
}

const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,31}$/;
const PHONE_PATTERN = /^[+0-9() .-]{6,40}$/;

const BOOTSTRAP_ACCOUNTS = [
  {
    role: "superadmin",
    label: "Superadmin",
    defaultUsername: "superadmin",
    defaultStatus: "head_of_lab",
    nameKey: "SUPERADMIN_NAME",
    usernameKey: "SUPERADMIN_USERNAME",
    emailKey: "SUPERADMIN_EMAIL",
    passwordKey: "SUPERADMIN_PASSWORD",
    phoneKey: "SUPERADMIN_PHONE",
  },
  {
    role: "admin",
    label: "Admin 1",
    defaultUsername: "admin1",
    defaultStatus: "lab_manager",
    nameKey: "ADMIN1_NAME",
    usernameKey: "ADMIN1_USERNAME",
    emailKey: "ADMIN1_EMAIL",
    passwordKey: "ADMIN1_PASSWORD",
    phoneKey: "ADMIN1_PHONE",
  },
  {
    role: "admin",
    label: "Admin 2",
    defaultUsername: "admin2",
    defaultStatus: "lab_manager",
    nameKey: "ADMIN2_NAME",
    usernameKey: "ADMIN2_USERNAME",
    emailKey: "ADMIN2_EMAIL",
    passwordKey: "ADMIN2_PASSWORD",
    phoneKey: "ADMIN2_PHONE",
  },
  {
    role: "admin",
    label: "Admin 3",
    defaultUsername: "admin3",
    defaultStatus: "lab_manager",
    nameKey: "ADMIN3_NAME",
    usernameKey: "ADMIN3_USERNAME",
    emailKey: "ADMIN3_EMAIL",
    passwordKey: "ADMIN3_PASSWORD",
    phoneKey: "ADMIN3_PHONE",
  },
];

function readPair(account) {
  const email = process.env[account.emailKey]?.trim().toLowerCase() ?? "";
  const password = process.env[account.passwordKey] ?? "";
  const name = process.env[account.nameKey]?.trim() || account.label;
  const username =
    (process.env[account.usernameKey]?.trim() || account.defaultUsername).toLowerCase();
  const phone = process.env[account.phoneKey]?.trim() ?? "";

  if (!email && !password) {
    return null;
  }

  if (!email || !password) {
    console.warn(
      `Skipping ${account.label}: set both ${account.emailKey} and ${account.passwordKey} in .env.`,
    );
    return null;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.warn(`Skipping ${account.label}: ${email} is not a valid email.`);
    return null;
  }

  if (!USERNAME_PATTERN.test(username)) {
    console.warn(
      `Skipping ${account.label}: ${account.usernameKey} must be 3-32 letters, numbers, dots, dashes or underscores.`,
    );
    return null;
  }

  if (phone && !PHONE_PATTERN.test(phone)) {
    console.warn(`Skipping ${account.label}: ${account.phoneKey} is not a valid phone number.`);
    return null;
  }

  if (password.length < 8) {
    console.warn(
      `Skipping ${account.label}: password must be at least 8 characters.`,
    );
    return null;
  }

  return {
    name,
    username,
    email,
    phone,
    password,
    role: account.role,
    status: account.defaultStatus,
    label: account.label,
  };
}

async function main() {
  loadEnvFile();

  const uri = process.env.MONGODB_URI?.trim();
  const dbName = process.env.MONGODB_DB?.trim() || "labapp";

  if (!uri) {
    console.error(
      "MONGODB_URI is empty. Add your MongoDB connection string to .env first.",
    );
    process.exitCode = 1;
    return;
  }

  const accounts = BOOTSTRAP_ACCOUNTS.map(readPair).filter(Boolean);
  if (accounts.length === 0) {
    console.error(
      "No bootstrap accounts configured. Fill SUPERADMIN_EMAIL/PASSWORD (and optionally ADMIN1-3) in .env.",
    );
    process.exitCode = 1;
    return;
  }

  if (!process.env.AUTH_SECRET?.trim()) {
    console.warn(
      "AUTH_SECRET is empty. Accounts will be created, but login stays disabled until it is set.",
    );
  }

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 });

  try {
    await client.connect();
    const db = client.db(dbName);
    const users = db.collection("users");

    await users.createIndex(
      { email: 1 },
      { name: "users_email_unique", unique: true },
    );
    await users.createIndex(
      { username: 1 },
      {
        name: "users_username_unique",
        unique: true,
        partialFilterExpression: { username: { $type: "string" } },
      },
    );

    console.log(`Connected to MongoDB database "${dbName}".`);

    for (const account of accounts) {
      const now = new Date();
      const passwordHash = await hashPassword(account.password);

      await users.updateOne(
        { email: account.email },
        {
          $set: {
            name: account.name,
            username: account.username,
            email: account.email,
            ...(account.phone ? { phone: account.phone } : {}),
            status: account.status,
            passwordHash,
            passwordSetAt: now,
            role: account.role,
            active: true,
            updatedAt: now,
          },
          $setOnInsert: { createdAt: now },
        },
        { upsert: true },
      );

      console.log(
        `  ${account.label.padEnd(12)} ${account.role.padEnd(10)} @${account.username.padEnd(12)} ${account.email}`,
      );
    }

    console.log("Seed complete. Sign in with the username and password from .env.");
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error("Seed failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

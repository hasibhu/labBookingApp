import type { Db } from "mongodb";
import { getItemById as getBuiltInItem } from "@/lib/lab-data";
import type { Equipment, ItemKind, LabItem, Room } from "@/lib/types";
import type { ItemDocument } from "./db-types";
import { ApiError } from "./errors";
import { readOptionalString, readString, type JsonRecord } from "./http";
import { getDb, isDatabaseConfigured } from "./mongodb";

const MAX_TAGS = 8;

export type ItemFields =
  | {
      kind: "room";
      name: string;
      description: string;
      tip: string;
      tags: string[];
      sysadmin: string;
    }
  | {
      kind: "equipment";
      name: string;
      description: string;
      tip: string;
      tags: string[];
      location: string;
    };

export function toLabItem(doc: ItemDocument): LabItem {
  const base = {
    id: doc._id,
    name: doc.name,
    description: doc.description,
    tags: doc.tags,
    tip: doc.tip,
  };

  if (doc.kind === "room") {
    const room: Room = { ...base, kind: "room", sysadmin: doc.sysadmin ?? "" };
    return room;
  }

  const equipment: Equipment = {
    ...base,
    kind: "equipment",
    location: doc.location ?? "",
  };
  return equipment;
}

/** Rooms first, then equipment, in the order they were created. */
export async function listCatalog(db: Db): Promise<LabItem[]> {
  const docs = await db
    .collection<ItemDocument>("items")
    .find({})
    .sort({ kind: -1, order: 1 })
    .toArray();

  return docs.map(toLabItem);
}

/**
 * Looks up one item. Without a database (demo mode) the built-in list is used,
 * so pages still render.
 */
export async function findItem(id: string): Promise<LabItem | undefined> {
  if (!isDatabaseConfigured()) {
    return getBuiltInItem(id);
  }

  const db = await getDb();
  const doc = await db
    .collection<ItemDocument>("items")
    .findOne({ _id: id });

  return doc ? toLabItem(doc) : undefined;
}

function readTags(value: unknown): string[] {
  const raw: unknown[] = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : [];

  const tags = [
    ...new Set(
      raw
        .filter((tag): tag is string => typeof tag === "string")
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ];

  if (tags.length > MAX_TAGS) {
    throw new ApiError(400, "validation_error", `Use at most ${MAX_TAGS} tags.`);
  }
  if (tags.some((tag) => tag.length > 40)) {
    throw new ApiError(
      400,
      "validation_error",
      "Each tag must be 40 characters or fewer.",
    );
  }

  return tags;
}

export function readItemFields(body: JsonRecord, kind: ItemKind): ItemFields {
  const name = readString(body.name, "Name", { min: 2, max: 120 });
  const description = readString(body.description, "Description", {
    min: 10,
    max: 1000,
  });
  const tip = readOptionalString(body.tip, "Good to know", { max: 500 });
  const tags = readTags(body.tags);

  if (kind === "room") {
    return {
      kind,
      name,
      description,
      tip,
      tags,
      sysadmin: readString(body.sysadmin, "Responsible person", {
        min: 2,
        max: 120,
      }),
    };
  }

  return {
    kind,
    name,
    description,
    tip,
    tags,
    location: readString(body.location, "Location", { max: 120 }),
  };
}

export function slugifyName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** A readable, unique id. Existing ids never change once created. */
export async function newItemId(db: Db, name: string): Promise<string> {
  const base = slugifyName(name) || "item";
  let candidate = base;
  let suffix = 2;

  while (
    await db
      .collection<ItemDocument>("items")
      .findOne({ _id: candidate }, { projection: { _id: 1 } })
  ) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }

  return candidate;
}

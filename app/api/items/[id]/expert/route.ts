import { requireSuperadmin } from "@/lib/server/auth";
import { findItem } from "@/lib/server/catalog";
import { ApiError, errorResponse } from "@/lib/server/errors";
import { readJson, readString } from "@/lib/server/http";
import { getDb } from "@/lib/server/mongodb";

type ItemExpertDocument = {
  _id: string;
  expertId: string;
  expertName: string;
  expertEmail?: string;
  expertPhone?: string;
  updatedAt: Date;
  updatedBy: string;
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const item = await findItem(id);
    if (!item) {
      throw new ApiError(404, "item_not_found", "That item does not exist.");
    }

    const db = await getDb();
    const doc = await db
      .collection<ItemExpertDocument>("itemExperts")
      .findOne({ _id: item.id });

    if (!doc) {
      return Response.json({ expert: null });
    }

    return Response.json({
      expert: {
        itemId: item.id,
        expertId: doc.expertId,
        expertName: doc.expertName,
        expertEmail: doc.expertEmail,
        expertPhone: doc.expertPhone,
        updatedAt: doc.updatedAt.toISOString(),
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireSuperadmin();
    const { id } = await params;
    const item = await findItem(id);

    if (!item) {
      throw new ApiError(404, "item_not_found", "That item does not exist.");
    }
    if (item.kind !== "equipment") {
      throw new ApiError(
        400,
        "not_equipment",
        "Only equipment can have an expert assigned.",
      );
    }

    const body = await readJson(request);
    const expertId = readString(body.expertId, "Expert", { max: 120 });
    const expertName = readString(body.expertName, "Expert name", { max: 120 });
    const expertEmail =
      typeof body.expertEmail === "string" ? body.expertEmail.trim() : undefined;
    const expertPhone =
      typeof body.expertPhone === "string" ? body.expertPhone.trim() : undefined;

    const db = await getDb();
    const collection = db.collection<ItemExpertDocument>("itemExperts");
    const now = new Date();

    await collection.updateOne(
      { _id: item.id },
      {
        $set: {
          expertId,
          expertName,
          ...(expertEmail !== undefined ? { expertEmail } : {}),
          ...(expertPhone !== undefined ? { expertPhone } : {}),
          updatedAt: now,
          updatedBy: user._id.toString(),
        },
      },
      { upsert: true },
    );

    return Response.json({
      expert: {
        itemId: item.id,
        expertId,
        expertName,
        expertEmail,
        expertPhone,
        updatedAt: now.toISOString(),
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireSuperadmin();
    const { id } = await params;
    const item = await findItem(id);

    if (!item) {
      throw new ApiError(404, "item_not_found", "That item does not exist.");
    }

    const db = await getDb();
    await db.collection<ItemExpertDocument>("itemExperts").deleteOne({ _id: item.id });

    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
import { db } from "@/db";
import { prompts, categories } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await db
      .select({
        id: prompts.id,
        categoryId: prompts.categoryId,
        title: prompts.title,
        content: prompts.content,
        note: prompts.note,
        tags: prompts.tags,
        isFavorite: prompts.isFavorite,
        usageCount: prompts.usageCount,
        version: prompts.version,
        createdAt: prompts.createdAt,
        updatedAt: prompts.updatedAt,
        categoryName: categories.name,
      })
      .from(prompts)
      .leftJoin(categories, eq(prompts.categoryId, categories.id))
      .where(eq(prompts.id, id))
      .limit(1);

    if (result.length === 0) {
      return NextResponse.json(
        { success: false, error: "البرومبت غير موجود" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: result[0] });
  } catch (error) {
    console.error("Error fetching prompt:", error);
    return NextResponse.json(
      { success: false, error: "فشل في جلب البرومبت" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { action } = body;

    if (action === "copy") {
      const [updated] = await db
        .update(prompts)
        .set({
          usageCount: sql`${prompts.usageCount} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(prompts.id, id))
        .returning();

      if (!updated) {
        return NextResponse.json(
          { success: false, error: "البرومبت غير موجود" },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true, data: updated });
    }

    if (action === "toggleFavorite") {
      const current = await db
        .select({ isFavorite: prompts.isFavorite })
        .from(prompts)
        .where(eq(prompts.id, id))
        .limit(1);

      if (current.length === 0) {
        return NextResponse.json(
          { success: false, error: "البرومبت غير موجود" },
          { status: 404 }
        );
      }

      const [updated] = await db
        .update(prompts)
        .set({
          isFavorite: !current[0].isFavorite,
          updatedAt: new Date(),
        })
        .where(eq(prompts.id, id))
        .returning();

      return NextResponse.json({ success: true, data: updated });
    }

    // Regular update
    const { title, content, note, tags, categoryId } = body;
    const updateData: Record<string, unknown> = {
      updatedAt: new Date(),
    };

    if (title !== undefined) updateData.title = title.trim();
    if (content !== undefined) {
      updateData.content = content.trim();
      updateData.version = sql`${prompts.version} + 1`;
    }
    if (note !== undefined) updateData.note = note?.trim() || null;
    if (tags !== undefined) updateData.tags = tags;
    if (categoryId !== undefined) updateData.categoryId = categoryId;

    const [updated] = await db
      .update(prompts)
      .set(updateData)
      .where(eq(prompts.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json(
        { success: false, error: "البرومبت غير موجود" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("Error updating prompt:", error);
    return NextResponse.json(
      { success: false, error: "فشل في تحديث البرومبت" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const [deleted] = await db
      .delete(prompts)
      .where(eq(prompts.id, id))
      .returning();

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "البرومبت غير موجود" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting prompt:", error);
    return NextResponse.json(
      { success: false, error: "فشل في حذف البرومبت" },
      { status: 500 }
    );
  }
}

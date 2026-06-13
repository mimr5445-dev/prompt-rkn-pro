import { db } from "@/db";
import { categories, prompts } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  try {
    const allCategories = await db
      .select({
        id: categories.id,
        name: categories.name,
        icon: categories.icon,
        color: categories.color,
        isSystem: categories.isSystem,
        sortOrder: categories.sortOrder,
        createdAt: categories.createdAt,
        updatedAt: categories.updatedAt,
        promptCount: sql<number>`count(${prompts.id})::int`,
      })
      .from(categories)
      .leftJoin(prompts, eq(categories.id, prompts.categoryId))
      .groupBy(categories.id)
      .orderBy(categories.sortOrder, categories.name);

    return NextResponse.json({ success: true, data: allCategories });
  } catch (error) {
    console.error("Error fetching categories:", error);
    return NextResponse.json(
      { success: false, error: "فشل في جلب التصنيفات" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, icon, color } = body;

    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: "اسم التصنيف مطلوب" },
        { status: 400 }
      );
    }

    // Get max sortOrder
    const maxSort = await db
      .select({ maxSort: sql<number>`coalesce(max(${categories.sortOrder}), -1)` })
      .from(categories);

    const sortOrder = (maxSort[0]?.maxSort ?? -1) + 1;

    const [newCategory] = await db
      .insert(categories)
      .values({
        name: name.trim(),
        icon: icon || null,
        color: color || null,
        isSystem: false,
        sortOrder,
      })
      .returning();

    return NextResponse.json({ success: true, data: newCategory }, { status: 201 });
  } catch (error) {
    console.error("Error creating category:", error);
    return NextResponse.json(
      { success: false, error: "فشل في إنشاء التصنيف" },
      { status: 500 }
    );
  }
}

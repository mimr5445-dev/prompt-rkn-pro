import { db } from "@/db";
import { prompts, categories } from "@/db/schema";
import { eq, desc, asc, like, or, and, SQL } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const categoryId = searchParams.get("categoryId");
    const search = searchParams.get("search");
    const favoritesOnly = searchParams.get("favorites") === "true";
    const sort = searchParams.get("sort") || "newest";
    const limit = parseInt(searchParams.get("limit") || "100");

    const conditions: SQL[] = [];

    if (categoryId) {
      conditions.push(eq(prompts.categoryId, categoryId));
    }

    if (favoritesOnly) {
      conditions.push(eq(prompts.isFavorite, true));
    }

    if (search) {
      conditions.push(
        or(
          like(prompts.title, `%${search}%`),
          like(prompts.content, `%${search}%`),
          like(prompts.note, `%${search}%`)
        )!
      );
    }

    const orderBy =
      sort === "oldest"
        ? asc(prompts.createdAt)
        : sort === "most-used"
        ? desc(prompts.usageCount)
        : sort === "favorites"
        ? desc(prompts.isFavorite)
        : desc(prompts.updatedAt);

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
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(orderBy)
      .limit(limit);

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error("Error fetching prompts:", error);
    return NextResponse.json(
      { success: false, error: "فشل في جلب البرومبتات" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { categoryId, title, content, note, tags } = body;

    if (!title || typeof title !== "string" || title.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: "عنوان البرومبت مطلوب" },
        { status: 400 }
      );
    }

    if (!content || typeof content !== "string" || content.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: "محتوى البرومبت مطلوب" },
        { status: 400 }
      );
    }

    if (!categoryId) {
      return NextResponse.json(
        { success: false, error: "التصنيف مطلوب" },
        { status: 400 }
      );
    }

    const [newPrompt] = await db
      .insert(prompts)
      .values({
        categoryId,
        title: title.trim(),
        content: content.trim(),
        note: note?.trim() || null,
        tags: tags || null,
      })
      .returning();

    return NextResponse.json({ success: true, data: newPrompt }, { status: 201 });
  } catch (error) {
    console.error("Error creating prompt:", error);
    return NextResponse.json(
      { success: false, error: "فشل في إنشاء البرومبت" },
      { status: 500 }
    );
  }
}

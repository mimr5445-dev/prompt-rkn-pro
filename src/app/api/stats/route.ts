import { db } from "@/db";
import { prompts, categories } from "@/db/schema";
import { eq, desc, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const [totalPromptsResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(prompts);

    const [totalCategoriesResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(categories);

    const [totalFavoritesResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(prompts)
      .where(eq(prompts.isFavorite, true));

    // Get unique tags count
    const tagsResult = await db
      .select({ tags: prompts.tags })
      .from(prompts);

    const allTags = new Set<string>();
    tagsResult.forEach((r) => {
      if (r.tags && Array.isArray(r.tags)) {
        r.tags.forEach((tag: string) => allTags.add(tag));
      }
    });

    const recentPrompts = await db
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
      .orderBy(desc(prompts.updatedAt))
      .limit(5);

    const favoritePrompts = await db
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
      .where(eq(prompts.isFavorite, true))
      .orderBy(desc(prompts.updatedAt))
      .limit(5);

    return NextResponse.json({
      success: true,
      data: {
        totalPrompts: totalPromptsResult.count,
        totalCategories: totalCategoriesResult.count,
        totalFavorites: totalFavoritesResult.count,
        totalTags: allTags.size,
        recentPrompts,
        favoritePrompts,
      },
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    return NextResponse.json(
      { success: false, error: "فشل في جلب الإحصائيات" },
      { status: 500 }
    );
  }
}

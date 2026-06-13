import { db } from "@/db";
import { categories } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { DEFAULT_CATEGORIES } from "@/lib/types";

export async function POST() {
  try {
    // Check if categories already exist
    const existing = await db.select({ count: sql<number>`count(*)::int` }).from(categories);

    if (existing[0].count > 0) {
      return NextResponse.json({
        success: true,
        data: { message: "التصنيفات موجودة مسبقاً", count: existing[0].count },
      });
    }

    // Insert default categories
    for (const cat of DEFAULT_CATEGORIES) {
      await db.insert(categories).values({
        name: cat.name,
        icon: cat.icon || null,
        color: cat.color || null,
        isSystem: cat.isSystem,
        sortOrder: cat.sortOrder,
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        message: "تم إنشاء التصنيفات الافتراضية",
        count: DEFAULT_CATEGORIES.length,
      },
    });
  } catch (error) {
    console.error("Error seeding:", error);
    return NextResponse.json(
      { success: false, error: "فشل في إنشاء التصنيفات الافتراضية" },
      { status: 500 }
    );
  }
}

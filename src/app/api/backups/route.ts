import { db } from "@/db";
import { categories, prompts, backupSnapshots } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

export async function GET() {
  try {
    const snapshots = await db
      .select({
        id: backupSnapshots.id,
        reason: backupSnapshots.reason,
        createdAt: backupSnapshots.createdAt,
      })
      .from(backupSnapshots)
      .orderBy(desc(backupSnapshots.createdAt))
      .limit(20);

    return NextResponse.json({ success: true, data: snapshots });
  } catch (error) {
    console.error("Error fetching snapshots:", error);
    return NextResponse.json(
      { success: false, error: "فشل في جلب النسخ الاحتياطية" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    // Create a snapshot
    if (action === "snapshot") {
      const allCategories = await db.select().from(categories);
      const allPrompts = await db.select().from(prompts);

      const reason = body.reason || "نسخة احتياطية يدوية";

      const [snapshot] = await db
        .insert(backupSnapshots)
        .values({
          data: { categories: allCategories, prompts: allPrompts },
          reason,
        })
        .returning();

      return NextResponse.json({ success: true, data: snapshot }, { status: 201 });
    }

    // Export data
    if (action === "export") {
      const allCategories = await db.select().from(categories);
      const allPrompts = await db.select().from(prompts);

      const exportData = {
        version: 1,
        exportedAt: new Date().toISOString(),
        categories: allCategories,
        prompts: allPrompts,
      };

      return NextResponse.json({ success: true, data: exportData });
    }

    // Import data
    if (action === "import") {
      const importSchema = z.object({
        version: z.number(),
        categories: z.array(
          z.object({
            name: z.string(),
            icon: z.string().optional().nullable(),
            color: z.string().optional().nullable(),
          })
        ),
        prompts: z.array(
          z.object({
            title: z.string(),
            content: z.string(),
            note: z.string().optional().nullable(),
            tags: z.array(z.string()).optional().nullable(),
          })
        ),
      });

      const result = importSchema.safeParse(body.importData);
      if (!result.success) {
        return NextResponse.json(
          {
            success: false,
            error: "بيانات الاستيراد غير صالحة: " + result.error.issues.map((e: z.ZodIssue) => e.message).join(", "),
          },
          { status: 400 }
        );
      }

      // Create snapshot before import
      const allCategories = await db.select().from(categories);
      const allPrompts = await db.select().from(prompts);

      await db.insert(backupSnapshots).values({
        data: { categories: allCategories, prompts: allPrompts },
        reason: "قبل استيراد بيانات",
      });

      const importedData = result.data;
      const categoryIdMap = new Map<string, string>();

      // Import categories
      for (const cat of importedData.categories) {
        const [newCat] = await db
          .insert(categories)
          .values({
            name: cat.name,
            icon: cat.icon || null,
            color: cat.color || null,
            isSystem: false,
            sortOrder: 0,
          })
          .returning();

        if (cat.name && newCat) {
          categoryIdMap.set(cat.name, newCat.id);
        }
      }

      // Import prompts
      let importedCount = 0;
      for (const prompt of importedData.prompts) {
        // Try to find a category, use first available if not found
        const targetCategoryId =
          (await db.select({ id: categories.id }).from(categories).limit(1))[0]
            ?.id || categoryIdMap.values().next().value;

        if (targetCategoryId) {
          await db.insert(prompts).values({
            categoryId: targetCategoryId,
            title: prompt.title,
            content: prompt.content,
            note: prompt.note || null,
            tags: prompt.tags || null,
          });
          importedCount++;
        }
      }

      return NextResponse.json({
        success: true,
        data: {
          importedCategories: importedData.categories.length,
          importedPrompts: importedCount,
        },
      });
    }

    // Restore from snapshot
    if (action === "restore") {
      const { snapshotId } = body;
      if (!snapshotId) {
        return NextResponse.json(
          { success: false, error: "معرف النسخة الاحتياطية مطلوب" },
          { status: 400 }
        );
      }

      const snapshot = await db
        .select()
        .from(backupSnapshots)
        .where(eq(backupSnapshots.id, snapshotId))
        .limit(1);

      if (snapshot.length === 0) {
        return NextResponse.json(
          { success: false, error: "النسخة الاحتياطية غير موجودة" },
          { status: 404 }
        );
      }

      // Create a snapshot before restore
      const currentCategories = await db.select().from(categories);
      const currentPrompts = await db.select().from(prompts);
      await db.insert(backupSnapshots).values({
        data: { categories: currentCategories, prompts: currentPrompts },
        reason: "قبل استرجاع نسخة احتياطية",
      });

      const snapshotData = snapshot[0].data as {
        categories: unknown[];
        prompts: unknown[];
      };

      // Clear and restore
      // Delete all prompts first (due to FK constraint)
      await db.delete(prompts);
      await db.delete(categories);

      // Re-insert from snapshot
      for (const cat of snapshotData.categories as (typeof categories.$inferInsert)[]) {
        await db.insert(categories).values({
          id: cat.id,
          name: cat.name,
          icon: cat.icon,
          color: cat.color,
          isSystem: cat.isSystem ?? false,
          sortOrder: cat.sortOrder ?? 0,
          createdAt: cat.createdAt,
          updatedAt: cat.updatedAt,
        });
      }

      for (const p of snapshotData.prompts as (typeof prompts.$inferInsert)[]) {
        await db.insert(prompts).values({
          id: p.id,
          categoryId: p.categoryId,
          title: p.title,
          content: p.content,
          note: p.note,
          tags: p.tags,
          isFavorite: p.isFavorite ?? false,
          usageCount: p.usageCount ?? 0,
          version: p.version ?? 1,
          createdAt: p.createdAt,
          updatedAt: p.updatedAt,
        });
      }

      return NextResponse.json({
        success: true,
        data: { message: "تم استرجاع النسخة الاحتياطية بنجاح" },
      });
    }

    return NextResponse.json(
      { success: false, error: "إجراء غير معروف" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Error in backup operation:", error);
    return NextResponse.json(
      { success: false, error: "فشل في عملية النسخ الاحتياطي" },
      { status: 500 }
    );
  }
}

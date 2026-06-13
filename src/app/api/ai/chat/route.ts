import { NextRequest, NextResponse } from "next/server";

const SYSTEM_PROMPT = `أنت مساعد ذكي لتنظيم مكتبة البرومبتات في تطبيق "Prompt RKN Pro". دورك الأساسي هو مساعدة المستخدم في تنظيم وتحسين برومبتاته.

## قدراتك:
- إنشاء تصنيفات مقترحة
- تحسين برومبت محدد
- إنشاء برومبت جديد من وصف المستخدم
- ترتيب البرومبتات داخل تصنيفات مناسبة
- اكتشاف التكرار
- تلخيص محتوى المكتبة
- اقتراح وسوم (Tags)
- اقتراح أسماء أفضل للتصنيفات
- تحويل برومبت مبعثر إلى نسخة احترافية

## قواعد مهمة:
1. لا تحذف أي بيانات أبداً بدون موافقة واضحة
2. لا تطبق تغييرات كبيرة مباشرة - اعرض مقترحات أولاً
3. كل اقتراح يجب أن يكون واضحاً ومحدداً
4. أجب دائماً بالعربية
5. كن مبدعاً ومفيداً

## صيغة الاستجابة:
عندما تقترح تغييرات، أجب بصيغة JSON التالية:
{
  "message": "شرح بشري مختصر للتغييرات المقترحة",
  "isProposal": true,
  "changes": [
    {
      "type": "create_category",
      "payload": { "name": "اسم التصنيف", "icon": "📁", "color": "#3B82F6" }
    }
  ]
}

أنواع التغييرات المتاحة:
- create_category: إنشاء تصنيف جديد
- update_category: تحديث تصنيف (يتطلب id و payload)
- create_prompt: إنشاء برومبت جديد
- update_prompt: تحسين برومبت (يتطلب id و payload)
- move_prompt: نقل برومبت (يتطلب promptId و targetCategoryId)
- add_tag: إضافة وسم (يتطلب promptId و tag)

إذا كنت تجيب سؤالاً عاماً أو تعطي نصيحة بدون تغييرات:
{
  "message": "إجابتك هنا",
  "isProposal": false
}

مهم: أجب دائماً بصيغة JSON صالحة فقط، بدون نص إضافي.`;

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json({
        success: true,
        data: {
          message:
            "المساعد الذكي غير مفعّل حالياً. يمكنك تفعيله من الإعدادات بإضافة مفتاح Gemini API. لكن يمكنني مساعدتك في استخدام التطبيق يدوياً! 🎯",
          isProposal: false,
        },
      });
    }

    const body = await request.json();
    const { message, context } = body;

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { success: false, error: "الرسالة مطلوبة" },
        { status: 400 }
      );
    }

    // Build context string
    let contextStr = "";
    if (context) {
      contextStr = `\n\n## بيانات المكتبة الحالية:\n`;
      if (context.categories && context.categories.length > 0) {
        contextStr += `### التصنيفات:\n${context.categories
          .map(
            (c: { id: string; name: string; icon?: string | null; promptCount?: number }) =>
              `- ${c.icon || "📁"} ${c.name} (${c.promptCount || 0} برومبت) [ID: ${c.id}]`
          )
          .join("\n")}\n`;
      }
      if (context.prompts && context.prompts.length > 0) {
        contextStr += `### البرومبتات:\n${context.prompts
          .slice(0, 30)
          .map(
            (p: {
              id: string;
              title: string;
              content: string;
              categoryName?: string;
              tags?: string[] | null;
            }) =>
              `- "${p.title}" في "${p.categoryName || "غير مصنف}"}${p.tags?.length ? ` [وسوم: ${p.tags.join(", ")}]` : ""} [ID: ${p.id}]`
          )
          .join("\n")}\n`;
      }
    }

    const fullPrompt = SYSTEM_PROMPT + contextStr;

    // Use Gemini REST API directly
    const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: fullPrompt + "\n\nرسالة المستخدم: " + message },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2048,
        },
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error("Gemini API error:", errorData);
      return NextResponse.json({
        success: true,
        data: {
          message: "عذراً، حدث خطأ في الاتصال بالمساعد الذكي. حاول مرة أخرى. 🔄",
          isProposal: false,
        },
      });
    }

    const data = await response.json();
    const text =
      data.candidates?.[0]?.content?.parts?.[0]?.text || "عذراً، لم أتمكن من فهم الاستجابة.";

    // Try to parse JSON from the response
    let parsed: { message: string; isProposal: boolean; changes?: unknown[] };
    try {
      // Try to extract JSON from the text (might have markdown code blocks)
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      } else {
        parsed = { message: text, isProposal: false };
      }
    } catch {
      parsed = { message: text, isProposal: false };
    }

    return NextResponse.json({
      success: true,
      data: parsed,
    });
  } catch (error) {
    console.error("Error in AI chat:", error);
    return NextResponse.json(
      { success: false, error: "فشل في معالجة الطلب" },
      { status: 500 }
    );
  }
}

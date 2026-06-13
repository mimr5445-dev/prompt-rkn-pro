"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useToast } from "@/components/providers";
import type { ChatMessage, ProposedChange, Category, Prompt } from "@/lib/types";
import {
  Bot,
  Send,
  User,
  Check,
  X,
  Loader2,
  Sparkles,
  FolderPlus,
  FilePlus,
  ArrowRightLeft,
  Tag,
  Edit3,
  FolderOpen,
} from "lucide-react";

export default function AiAssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [promptsContext, setPromptsContext] = useState<Prompt[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { addToast } = useToast();

  useEffect(() => {
    // Load initial data for context
    Promise.all([
      fetch("/api/categories").then((r) => r.json()),
      fetch("/api/prompts?limit=50").then((r) => r.json()),
    ]).then(([catData, promptData]) => {
      if (catData.success) setCategories(catData.data);
      if (promptData.success) setPromptsContext(promptData.data);
    });

    // Welcome message
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content:
          "مرحباً! أنا المساعد الذكي لتنظيم مكتبة البرومبتات. 🤖\n\nأستطيع مساعدتك في:\n• إنشاء تصنيفات جديدة\n• تحسين البرومبتات\n• اكتشاف التكرار\n• اقتراح وسوم\n• ترتيب المكتبة\n\nجرّب أن تقول: \"نظّم مكتبتي\" أو \"اقترح تصنيفات جديدة\"",
        timestamp: new Date().toISOString(),
      },
    ]);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = useCallback(async () => {
    if (!input.trim() || loading) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: input.trim(),
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: input.trim(),
          context: { categories, prompts: promptsContext },
        }),
      });

      const data = await res.json();
      if (data.success) {
        const aiMsg: ChatMessage = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.data.message,
          timestamp: new Date().toISOString(),
          isProposal: data.data.isProposal,
          changes: data.data.changes,
        };
        setMessages((prev) => [...prev, aiMsg]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            content: "عذراً، حدث خطأ. حاول مرة أخرى. 🔄",
            timestamp: new Date().toISOString(),
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "عذراً، فشل الاتصال بالمساعد. 🔄",
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, [input, loading, categories, promptsContext]);

  async function handleApplyProposal(message: ChatMessage) {
    if (!message.changes || message.changes.length === 0) return;

    try {
      // Create backup snapshot first
      await fetch("/api/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "snapshot", reason: "قبل تطبيق مقترح AI" }),
      });

      for (const change of message.changes) {
        if (change.type === "create_category") {
          await fetch("/api/categories", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(change.payload),
          });
        } else if (change.type === "create_prompt") {
          await fetch("/api/prompts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(change.payload),
          });
        } else if (change.type === "update_prompt" && "id" in change) {
          await fetch(`/api/prompts/${change.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(change.payload),
          });
        } else if (change.type === "move_prompt" && "promptId" in change && "targetCategoryId" in change) {
          await fetch(`/api/prompts/${change.promptId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ categoryId: change.targetCategoryId }),
          });
        } else if (change.type === "add_tag" && "promptId" in change && "tag" in change) {
          const promptRes = await fetch(`/api/prompts/${change.promptId}`);
          const promptData = await promptRes.json();
          if (promptData.success) {
            const currentTags = promptData.data.tags || [];
            const newTags = [...new Set([...currentTags, change.tag])];
            await fetch(`/api/prompts/${change.promptId}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ tags: newTags }),
            });
          }
        }
      }

      addToast("تم تطبيق المقترح بنجاح ✓");

      // Reload context
      const [catData, promptData] = await Promise.all([
        fetch("/api/categories").then((r) => r.json()),
        fetch("/api/prompts?limit=50").then((r) => r.json()),
      ]);
      if (catData.success) setCategories(catData.data);
      if (promptData.success) setPromptsContext(promptData.data);

      // Mark message as applied
      setMessages((prev) =>
        prev.map((m) =>
          m.id === message.id
            ? { ...m, content: m.content + "\n\n✅ تم التطبيق", isProposal: false }
            : m
        )
      );
    } catch {
      addToast("فشل في تطبيق المقترح", "error");
    }
  }

  function handleRejectProposal(message: ChatMessage) {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === message.id
          ? { ...m, content: m.content + "\n\n❌ تم الرفض", isProposal: false }
          : m
      )
    );
    addToast("تم رفض المقترح", "info");
  }

  function getChangeIcon(type: string) {
    switch (type) {
      case "create_category": return <FolderPlus className="w-4 h-4 text-emerald-500" />;
      case "update_category": return <FolderOpen className="w-4 h-4 text-blue-500" />;
      case "create_prompt": return <FilePlus className="w-4 h-4 text-indigo-500" />;
      case "update_prompt": return <Edit3 className="w-4 h-4 text-amber-500" />;
      case "move_prompt": return <ArrowRightLeft className="w-4 h-4 text-purple-500" />;
      case "add_tag": return <Tag className="w-4 h-4 text-pink-500" />;
      default: return <Sparkles className="w-4 h-4 text-slate-400" />;
    }
  }

  function getChangeLabel(change: ProposedChange): string {
    switch (change.type) {
      case "create_category":
        return `إنشاء تصنيف: ${"name" in change.payload ? change.payload.name : ""}`;
      case "update_category":
        return `تحديث تصنيف`;
      case "create_prompt":
        return `إنشاء برومبت: ${"title" in change.payload ? change.payload.title : ""}`;
      case "update_prompt":
        return `تحسين برومبت`;
      case "move_prompt":
        return `نقل برومبت إلى تصنيف آخر`;
      case "add_tag":
        return `إضافة وسم: ${"tag" in change ? change.tag : ""}`;
      default:
        return "تغيير";
    }
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
          <Bot className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            المساعد الذكي
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            منظّم مكتبة البرومبتات الذكي
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-1">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
          >
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                msg.role === "user"
                  ? "bg-indigo-500 text-white"
                  : "bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400"
              }`}
            >
              {msg.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>
            <div
              className={`max-w-[75%] rounded-2xl p-4 ${
                msg.role === "user"
                  ? "bg-indigo-500 text-white rounded-br-md"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-bl-md"
              }`}
            >
              <p className="text-sm whitespace-pre-wrap leading-relaxed">
                {msg.content}
              </p>

              {/* Proposal Changes */}
              {msg.isProposal && msg.changes && msg.changes.length > 0 && (
                <div className="mt-3 space-y-2">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                    التغييرات المقترحة:
                  </div>
                  {msg.changes.map((change, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 text-xs bg-slate-50 dark:bg-slate-800/50 rounded-lg p-2"
                    >
                      {getChangeIcon(change.type)}
                      <span className="text-slate-700 dark:text-slate-300">
                        {getChangeLabel(change)}
                      </span>
                    </div>
                  ))}

                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() => handleApplyProposal(msg)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-medium transition-colors"
                    >
                      <Check className="w-3 h-3" />
                      تطبيق
                    </button>
                    <button
                      onClick={() => handleRejectProposal(msg)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white text-xs font-medium transition-colors"
                    >
                      <X className="w-3 h-3" />
                      رفض
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl rounded-bl-md p-4">
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin" />
                يفكر...
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3 flex gap-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
          className="flex-1 bg-transparent text-slate-900 dark:text-white text-sm outline-none placeholder:text-slate-400"
          placeholder="اكتب رسالتك... مثال: نظّم مكتبتي"
          disabled={loading}
        />
        <button
          onClick={handleSend}
          disabled={loading || !input.trim()}
          className="p-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white transition-colors disabled:opacity-50"
        >
          <Send className="w-4 h-4 rotate-180" />
        </button>
      </div>
    </div>
  );
}

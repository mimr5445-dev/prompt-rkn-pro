"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useToast } from "@/components/providers";
import { copyToClipboard, formatDate, formatRelativeTime } from "@/lib/utils";
import type { Prompt, Category } from "@/lib/types";
import {
  ArrowRight,
  Copy,
  Star,
  StarOff,
  Edit3,
  Trash2,
  Calendar,
  Hash,
  Repeat,
  Eye,
  StickyNote,
  FolderOpen,
} from "lucide-react";

export default function PromptDetailPage() {
  const params = useParams();
  const router = useRouter();
  const promptId = params.id as string;
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [editing, setEditing] = useState(false);
  const [moveMode, setMoveMode] = useState(false);
  const { addToast } = useToast();

  // Edit form state
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editTags, setEditTags] = useState("");

  const loadPrompt = useCallback(async () => {
    try {
      const [promptRes, catRes] = await Promise.all([
        fetch(`/api/prompts/${promptId}`),
        fetch("/api/categories"),
      ]);
      const promptData = await promptRes.json();
      const catData = await catRes.json();
      if (promptData.success) {
        setPrompt(promptData.data);
        setEditTitle(promptData.data.title);
        setEditContent(promptData.data.content);
        setEditNote(promptData.data.note || "");
        setEditTags(promptData.data.tags?.join(", ") || "");
      }
      if (catData.success) setCategories(catData.data);
    } catch {
      addToast("فشل في تحميل البرومبت", "error");
    } finally {
      setLoading(false);
    }
  }, [promptId, addToast]);

  useEffect(() => {
    loadPrompt();
  }, [loadPrompt]);

  async function handleCopy() {
    if (!prompt) return;
    await copyToClipboard(prompt.content);
    await fetch(`/api/prompts/${prompt.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "copy" }),
    });
    addToast("تم نسخ البرومبت ✓");
    loadPrompt();
  }

  async function handleToggleFavorite() {
    if (!prompt) return;
    try {
      const res = await fetch(`/api/prompts/${prompt.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggleFavorite" }),
      });
      const data = await res.json();
      if (data.success) {
        addToast(data.data.isFavorite ? "تمت الإضافة إلى المفضلة ⭐" : "تمت الإزالة من المفضلة");
        loadPrompt();
      }
    } catch {
      addToast("فشل في تحديث المفضلة", "error");
    }
  }

  async function handleDelete() {
    if (!prompt) return;
    try {
      const res = await fetch(`/api/prompts/${prompt.id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        addToast("تم حذف البرومبت ✓");
        router.push(`/categories/${prompt.categoryId}`);
      }
    } catch {
      addToast("فشل في حذف البرومبت", "error");
    }
  }

  async function handleUpdate() {
    if (!prompt) return;
    try {
      const tags = editTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await fetch(`/api/prompts/${prompt.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          content: editContent,
          note: editNote || null,
          tags: tags.length > 0 ? tags : null,
        }),
      });
      const data = await res.json();
      if (data.success) {
        addToast("تم تحديث البرومبت بنجاح ✓");
        setEditing(false);
        loadPrompt();
      }
    } catch {
      addToast("فشل في تحديث البرومبت", "error");
    }
  }

  async function handleMove(targetCategoryId: string) {
    if (!prompt) return;
    try {
      const res = await fetch(`/api/prompts/${prompt.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId: targetCategoryId }),
      });
      const data = await res.json();
      if (data.success) {
        addToast("تم نقل البرومبت بنجاح ✓");
        setMoveMode(false);
        loadPrompt();
      }
    } catch {
      addToast("فشل في نقل البرومبت", "error");
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
        <div className="h-48 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
        <div className="h-32 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!prompt) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-500 dark:text-slate-400 text-lg">البرومبت غير موجود</p>
      </div>
    );
  }

  if (editing) {
    return (
      <div className="space-y-6 animate-fade-in max-w-3xl">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setEditing(false)}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ArrowRight className="w-5 h-5 text-slate-500" />
          </button>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            تعديل البرومبت
          </h1>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              العنوان
            </label>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="input-field w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              المحتوى
            </label>
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={8}
              className="input-field w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm resize-y"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              ملاحظة
            </label>
            <textarea
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              rows={3}
              className="input-field w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm resize-y"
              placeholder="ملاحظة اختيارية..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              الوسوم (مفصولة بفواصل)
            </label>
            <input
              type="text"
              value={editTags}
              onChange={(e) => setEditTags(e.target.value)}
              className="input-field w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
              placeholder="مثال: برمجة, python, API"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setEditing(false)}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              إلغاء
            </button>
            <button
              onClick={handleUpdate}
              className="flex-1 btn-primary px-4 py-2.5 rounded-xl text-sm font-medium"
            >
              حفظ التعديلات
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            href={`/categories/${prompt.categoryId}`}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ArrowRight className="w-5 h-5 text-slate-500" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {prompt.title}
            </h1>
            {prompt.categoryName && (
              <p className="text-sm text-indigo-500 mt-0.5 flex items-center gap-1">
                <FolderOpen className="w-3.5 h-3.5" />
                {prompt.categoryName}
              </p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleCopy}
            className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 text-indigo-500 hover:bg-indigo-100 dark:hover:bg-indigo-950/50 transition-colors"
            title="نسخ"
          >
            <Copy className="w-5 h-5" />
          </button>
          <button
            onClick={handleToggleFavorite}
            className={`p-2.5 rounded-xl transition-colors ${
              prompt.isFavorite
                ? "bg-amber-50 dark:bg-amber-950/30 text-amber-500"
                : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-amber-500"
            }`}
            title="مفضلة"
          >
            {prompt.isFavorite ? <Star className="w-5 h-5 fill-amber-500" /> : <StarOff className="w-5 h-5" />}
          </button>
          <button
            onClick={() => setEditing(true)}
            className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-indigo-500 transition-colors"
            title="تعديل"
          >
            <Edit3 className="w-5 h-5" />
          </button>
          <button
            onClick={() => setDeleteConfirm(true)}
            className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-red-500 transition-colors"
            title="حذف"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex items-center gap-2 mb-3">
          <Eye className="w-4 h-4 text-slate-400" />
          <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
            المحتوى
          </span>
        </div>
        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-5 text-slate-800 dark:text-slate-200 text-sm leading-relaxed whitespace-pre-wrap font-mono">
          {prompt.content}
        </div>
      </div>

      {/* Note */}
      {prompt.note && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-center gap-2 mb-3">
            <StickyNote className="w-4 h-4 text-amber-500" />
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              ملاحظة
            </span>
          </div>
          <p className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed">
            {prompt.note}
          </p>
        </div>
      )}

      {/* Tags */}
      {prompt.tags && prompt.tags.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-center gap-2 mb-3">
            <Hash className="w-4 h-4 text-purple-500" />
            <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
              الوسوم
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {prompt.tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400 text-xs font-medium"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Meta */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <div className="flex items-center gap-1.5 text-slate-400 text-xs mb-1">
              <Calendar className="w-3 h-3" />
              إنشاء
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300">
              {formatDate(prompt.createdAt)}
            </p>
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-slate-400 text-xs mb-1">
              <Calendar className="w-3 h-3" />
              تعديل
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300">
              {formatRelativeTime(prompt.updatedAt)}
            </p>
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-slate-400 text-xs mb-1">
              <Copy className="w-3 h-3" />
              نسخ
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300">
              {prompt.usageCount} مرة
            </p>
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-slate-400 text-xs mb-1">
              <Repeat className="w-3 h-3" />
              نسخة
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300">
              v{prompt.version}
            </p>
          </div>
        </div>
      </div>

      {/* Move to Category */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <FolderOpen className="w-4 h-4" />
            نقل إلى تصنيف
          </span>
          <button
            onClick={() => setMoveMode(!moveMode)}
            className="text-xs text-indigo-500 hover:text-indigo-600 font-medium"
          >
            {moveMode ? "إلغاء" : "نقل"}
          </button>
        </div>
        {moveMode && (
          <div className="flex flex-wrap gap-2">
            {categories
              .filter((c) => c.id !== prompt.categoryId)
              .map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => handleMove(cat.id)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 text-sm text-slate-700 dark:text-slate-300 hover:text-indigo-500 transition-colors"
                >
                  <span>{cat.icon || "📁"}</span>
                  <span>{cat.name}</span>
                </button>
              ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 w-full max-w-sm shadow-2xl border border-slate-200 dark:border-slate-700 animate-slide-in-up">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              حذف البرومبت؟
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
              هذا الإجراء لا يمكن التراجع عنه. سيتم حذف البرومبت نهائياً.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(false)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                إلغاء
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 btn-danger px-4 py-2.5 rounded-xl text-sm font-medium"
              >
                حذف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

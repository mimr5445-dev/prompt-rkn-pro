"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useToast } from "@/components/providers";
import { copyToClipboard, formatRelativeTime, truncateText } from "@/lib/utils";
import type { Category, Prompt } from "@/lib/types";
import {
  ArrowRight,
  Plus,
  Search,
  Copy,
  Star,
  StarOff,
  SortAsc,
  SortDesc,
  FolderOpen,
  ChevronDown,
} from "lucide-react";

export default function CategoryPromptsPage() {
  const params = useParams();
  const categoryId = params.id as string;
  const [category, setCategory] = useState<Category | null>(null);
  const [promptsList, setPrompts] = useState<Prompt[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest" | "most-used" | "favorites">("newest");
  const [showSort, setShowSort] = useState(false);
  const { addToast } = useToast();

  const loadData = useCallback(async () => {
    try {
      const [catRes, promptsRes] = await Promise.all([
        fetch(`/api/categories/${categoryId}`),
        fetch(`/api/prompts?categoryId=${categoryId}&sort=${sort}`),
      ]);
      const catData = await catRes.json();
      const promptsData = await promptsRes.json();
      if (catData.success) setCategory(catData.data);
      if (promptsData.success) setPrompts(promptsData.data);
    } catch {
      addToast("فشل في تحميل البيانات", "error");
    } finally {
      setLoading(false);
    }
  }, [categoryId, sort, addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCopy(prompt: Prompt) {
    await copyToClipboard(prompt.content);
    await fetch(`/api/prompts/${prompt.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "copy" }),
    });
    addToast("تم نسخ البرومبت ✓");
  }

  async function handleToggleFavorite(prompt: Prompt) {
    try {
      const res = await fetch(`/api/prompts/${prompt.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggleFavorite" }),
      });
      const data = await res.json();
      if (data.success) {
        addToast(data.data.isFavorite ? "تمت الإضافة إلى المفضلة ⭐" : "تمت الإزالة من المفضلة");
        loadData();
      }
    } catch {
      addToast("فشل في تحديث المفضلة", "error");
    }
  }

  const filteredPrompts = promptsList.filter((p) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      p.content.toLowerCase().includes(q) ||
      (p.note && p.note.toLowerCase().includes(q)) ||
      (p.tags && p.tags.some((t) => t.toLowerCase().includes(q)))
    );
  });

  const sortLabels: Record<string, string> = {
    newest: "الأحدث",
    oldest: "الأقدم",
    "most-used": "الأكثر استخداماً",
    favorites: "المفضلة",
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
        <div className="h-12 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/categories"
          className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <ArrowRight className="w-5 h-5 text-slate-500" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            {category?.icon && <span className="text-2xl">{category.icon}</span>}
            <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
              {category?.name || "التصنيف"}
            </h1>
          </div>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            {filteredPrompts.length} برومبت
          </p>
        </div>
        <Link
          href={`/prompts/new?categoryId=${categoryId}`}
          className="btn-primary flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          برومبت جديد
        </Link>
      </div>

      {/* Search & Sort */}
      <div className="flex gap-3">
        <div className="flex-1 relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field w-full pr-10 pl-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
            placeholder="ابحث في البرومبتات..."
          />
        </div>
        <div className="relative">
          <button
            onClick={() => setShowSort(!showSort)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            {sort === "newest" ? <SortDesc className="w-4 h-4" /> : <SortAsc className="w-4 h-4" />}
            {sortLabels[sort]}
            <ChevronDown className="w-3 h-3" />
          </button>
          {showSort && (
            <div className="absolute top-full mt-1 right-0 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-lg py-1 z-10 min-w-[160px]">
              {Object.entries(sortLabels).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => {
                    setSort(key as typeof sort);
                    setShowSort(false);
                  }}
                  className={`w-full text-right px-4 py-2 text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors ${
                    sort === key ? "text-indigo-500 font-medium" : "text-slate-700 dark:text-slate-300"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Prompts List */}
      {filteredPrompts.length === 0 ? (
        <div className="text-center py-20">
          <FolderOpen className="w-16 h-16 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
          {search ? (
            <p className="text-slate-500 dark:text-slate-400 text-lg">
              لا توجد نتائج لـ &quot;{search}&quot;
            </p>
          ) : (
            <>
              <p className="text-slate-500 dark:text-slate-400 text-lg font-medium">
                لا توجد برومبتات هنا بعد
              </p>
              <p className="text-slate-400 dark:text-slate-500 text-sm mt-2">
                أضف أول برومبت قبل أن تصبح هذه الصفحة صحراء رقمية. 🏜️
              </p>
              <Link
                href={`/prompts/new?categoryId=${categoryId}`}
                className="btn-primary mt-4 px-6 py-2.5 rounded-xl text-sm font-medium inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                أضف برومبت
              </Link>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPrompts.map((prompt) => (
            <Link
              key={prompt.id}
              href={`/prompts/${prompt.id}`}
              className="block bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 card-hover group"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm truncate">
                      {prompt.title}
                    </h3>
                    {prompt.isFavorite && <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 flex-shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {truncateText(prompt.content, 150)}
                  </p>
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    {prompt.tags && prompt.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400"
                      >
                        #{tag}
                      </span>
                    ))}
                    {prompt.tags && prompt.tags.length > 3 && (
                      <span className="text-[10px] text-slate-400">
                        +{prompt.tags.length - 3}
                      </span>
                    )}
                    <span className="text-[10px] text-slate-400 mr-auto">
                      {formatRelativeTime(prompt.updatedAt)}
                    </span>
                    {prompt.usageCount > 0 && (
                      <span className="text-[10px] text-emerald-500">
                        نسخ {prompt.usageCount} مرة
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      handleToggleFavorite(prompt);
                    }}
                    className="p-2 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-900/20 text-slate-400 hover:text-amber-500"
                  >
                    {prompt.isFavorite ? <StarOff className="w-4 h-4" /> : <Star className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      handleCopy(prompt);
                    }}
                    className="p-2 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-900/20 text-slate-400 hover:text-indigo-500"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

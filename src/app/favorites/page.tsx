"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useToast } from "@/components/providers";
import { copyToClipboard, formatRelativeTime, truncateText } from "@/lib/utils";
import type { Prompt } from "@/lib/types";
import { Star, StarOff, Copy, FileText } from "lucide-react";

export default function FavoritesPage() {
  const [promptsList, setPrompts] = useState<Prompt[]>([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  const loadData = useCallback(async () => {
    try {
      const res = await fetch("/api/prompts?favorites=true&sort=favorites");
      const data = await res.json();
      if (data.success) setPrompts(data.data);
    } catch {
      addToast("فشل في تحميل المفضلة", "error");
    } finally {
      setLoading(false);
    }
  }, [addToast]);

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
        addToast("تمت الإزالة من المفضلة");
        loadData();
      }
    } catch {
      addToast("فشل في تحديث المفضلة", "error");
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-48 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
          <Star className="w-7 h-7 text-amber-500" />
          المفضلة
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          البرومبتات التي أضفتها إلى المفضلة
        </p>
      </div>

      {/* Prompts */}
      {promptsList.length === 0 ? (
        <div className="text-center py-20">
          <Star className="w-16 h-16 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
          <p className="text-slate-500 dark:text-slate-400 text-lg font-medium">
            لا توجد برومبتات مفضلة
          </p>
          <p className="text-slate-400 dark:text-slate-500 text-sm mt-2">
            اكتشف البرومبتات وأضفها إلى المفضلة ⭐
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {promptsList.map((prompt) => (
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
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 flex-shrink-0" />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {truncateText(prompt.content, 120)}
                  </p>
                  <div className="flex items-center gap-3 mt-2">
                    {prompt.categoryName && (
                      <span className="text-[11px] text-indigo-500 bg-indigo-50 dark:bg-indigo-950/30 px-2 py-0.5 rounded-md flex items-center gap-1">
                        <FileText className="w-3 h-3" />
                        {prompt.categoryName}
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400">
                      {formatRelativeTime(prompt.updatedAt)}
                    </span>
                  </div>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      handleToggleFavorite(prompt);
                    }}
                    className="p-2 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-900/20 text-amber-500"
                  >
                    <StarOff className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      handleCopy(prompt);
                    }}
                    className="p-2 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-900/20 text-indigo-500"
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

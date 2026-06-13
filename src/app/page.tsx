"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useToast } from "@/components/providers";
import { copyToClipboard, formatRelativeTime, truncateText } from "@/lib/utils";
import type { DashboardStats, Prompt } from "@/lib/types";
import {
  FileText,
  FolderOpen,
  Star,
  Hash,
  Plus,
  Copy,
  Bot,
  ArrowLeft,
  Sparkles,
  TrendingUp,
} from "lucide-react";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    try {
      const res = await fetch("/api/stats");
      const data = await res.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch {
      addToast("فشل في تحميل الإحصائيات", "error");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy(prompt: Prompt) {
    await copyToClipboard(prompt.content);
    await fetch(`/api/prompts/${prompt.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "copy" }),
    });
    addToast("تم نسخ البرومبت ✓");
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="h-64 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-500 dark:text-slate-400 text-lg">
          فشل في تحميل البيانات
        </p>
      </div>
    );
  }

  const statCards = [
    {
      label: "إجمالي البرومبتات",
      value: stats.totalPrompts,
      icon: FileText,
      color: "from-indigo-500 to-indigo-600",
      bgLight: "bg-indigo-50",
      bgDark: "dark:bg-indigo-950/40",
      textColor: "text-indigo-600 dark:text-indigo-400",
    },
    {
      label: "التصنيفات",
      value: stats.totalCategories,
      icon: FolderOpen,
      color: "from-emerald-500 to-emerald-600",
      bgLight: "bg-emerald-50",
      bgDark: "dark:bg-emerald-950/40",
      textColor: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "المفضلة",
      value: stats.totalFavorites,
      icon: Star,
      color: "from-amber-500 to-amber-600",
      bgLight: "bg-amber-50",
      bgDark: "dark:bg-amber-950/40",
      textColor: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "الوسوم",
      value: stats.totalTags,
      icon: Hash,
      color: "from-purple-500 to-purple-600",
      bgLight: "bg-purple-50",
      bgDark: "dark:bg-purple-950/40",
      textColor: "text-purple-600 dark:text-purple-400",
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
            مرحباً بك 👋
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            إليك نظرة عامة على مكتبة البرومبتات
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href="/prompts/new"
            className="btn-primary flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            برومبت جديد
          </Link>
          <Link
            href="/ai-assistant"
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium bg-purple-500 hover:bg-purple-600 text-white transition-colors"
          >
            <Bot className="w-4 h-4" />
            المساعد الذكي
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`${card.bgLight} ${card.bgDark} rounded-2xl p-5 card-hover border border-slate-100 dark:border-slate-800`}
            >
              <div className="flex items-center justify-between mb-3">
                <div
                  className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center`}
                >
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <TrendingUp className="w-4 h-4 text-slate-400" />
              </div>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">
                {card.value}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {card.label}
              </p>
            </div>
          );
        })}
      </div>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Prompts */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-500" />
              آخر البرومبتات
            </h2>
            <Link
              href="/categories"
              className="text-sm text-indigo-500 hover:text-indigo-600 font-medium flex items-center gap-1"
            >
              الكل
              <ArrowLeft className="w-3 h-3" />
            </Link>
          </div>
          {stats.recentPrompts.length === 0 ? (
            <EmptyState message="لا توجد برومبتات بعد. أضف أول واحدة قبل أن تصبح هذه الصفحة صحراء رقمية. 🏜️" />
          ) : (
            <div className="space-y-3">
              {stats.recentPrompts.map((prompt) => (
                <PromptCard
                  key={prompt.id}
                  prompt={prompt}
                  onCopy={handleCopy}
                />
              ))}
            </div>
          )}
        </div>

        {/* Favorite Prompts */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-500" />
              المفضلة
            </h2>
            <Link
              href="/favorites"
              className="text-sm text-indigo-500 hover:text-indigo-600 font-medium flex items-center gap-1"
            >
              الكل
              <ArrowLeft className="w-3 h-3" />
            </Link>
          </div>
          {stats.favoritePrompts.length === 0 ? (
            <EmptyState message="لم تضف أي برومبت إلى المفضلة بعد. اكتشف البرومبتات وأضفها. ⭐" />
          ) : (
            <div className="space-y-3">
              {stats.favoritePrompts.map((prompt) => (
                <PromptCard
                  key={prompt.id}
                  prompt={prompt}
                  onCopy={handleCopy}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PromptCard({
  prompt,
  onCopy,
}: {
  prompt: Prompt;
  onCopy: (p: Prompt) => void;
}) {
  return (
    <Link
      href={`/prompts/${prompt.id}`}
      className="block p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors group"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-slate-900 dark:text-white text-sm truncate">
            {prompt.title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
            {truncateText(prompt.content, 100)}
          </p>
          <div className="flex items-center gap-3 mt-2">
            {prompt.categoryName && (
              <span className="text-[11px] text-indigo-500 bg-indigo-50 dark:bg-indigo-950/30 px-2 py-0.5 rounded-md">
                {prompt.categoryName}
              </span>
            )}
            <span className="text-[11px] text-slate-400">
              {formatRelativeTime(prompt.updatedAt)}
            </span>
          </div>
        </div>
        <button
          onClick={(e) => {
            e.preventDefault();
            onCopy(prompt);
          }}
          className="opacity-0 group-hover:opacity-100 p-2 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/30 text-indigo-500 transition-all"
          title="نسخ"
        >
          <Copy className="w-4 h-4" />
        </button>
      </div>
    </Link>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="text-center py-8">
      <p className="text-slate-400 dark:text-slate-500 text-sm">{message}</p>
    </div>
  );
}

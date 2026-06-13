"use client";

import { useState, useEffect, useRef } from "react";
import { useToast } from "@/components/providers";
import { useTheme } from "@/components/providers";
import { downloadJson, readFileAsText } from "@/lib/utils";
import type { ExportData } from "@/lib/types";
import {
  Settings as SettingsIcon,
  Sun,
  Moon,
  Download,
  Upload,
  Database,
  Key,
  Info,
  Shield,
  RefreshCw,
  Trash2,
  Check,
  Loader2,
  AlertTriangle,
} from "lucide-react";

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const { addToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [snapshots, setSnapshots] = useState<{ id: string; reason: string | null; createdAt: string }[]>([]);
  const [loadingSnapshots, setLoadingSnapshots] = useState(true);
  const [restoring, setRestoring] = useState<string | null>(null);
  const [apiKeySet, setApiKeySet] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  useEffect(() => {
    loadSnapshots();
    // Check if API key is set (from env)
    checkApiKey();
  }, []);

  async function loadSnapshots() {
    try {
      const res = await fetch("/api/backups");
      const data = await res.json();
      if (data.success) setSnapshots(data.data);
    } catch {
      // ignore
    } finally {
      setLoadingSnapshots(false);
    }
  }

  async function checkApiKey() {
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "test" }),
      });
      const data = await res.json();
      if (data.success && !data.data.message?.includes("غير مفعّل")) {
        setApiKeySet(true);
      }
    } catch {
      // API not available
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      const res = await fetch("/api/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "export" }),
      });
      const data = await res.json();
      if (data.success) {
        downloadJson(data.data, `prompt-rkn-backup-${new Date().toISOString().slice(0, 10)}.json`);
        addToast("تم تصدير البيانات بنجاح ✓");
      } else {
        addToast(data.error || "فشل في التصدير", "error");
      }
    } catch {
      addToast("فشل في تصدير البيانات", "error");
    } finally {
      setExporting(false);
    }
  }

  async function handleImport() {
    fileInputRef.current?.click();
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      const text = await readFileAsText(file);
      const importData = JSON.parse(text);

      const res = await fetch("/api/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "import", importData }),
      });
      const data = await res.json();
      if (data.success) {
        addToast(
          `تم الاستيراد بنجاح: ${data.data.importedCategories} تصنيف، ${data.data.importedPrompts} برومبت ✓`
        );
        loadSnapshots();
      } else {
        addToast(data.error || "فشل في الاستيراد", "error");
      }
    } catch {
      addToast("ملف غير صالح. تأكد من أنه ملف JSON صحيح.", "error");
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleCreateSnapshot() {
    try {
      const res = await fetch("/api/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "snapshot", reason: "نسخة احتياطية يدوية" }),
      });
      const data = await res.json();
      if (data.success) {
        addToast("تم إنشاء نسخة احتياطية ✓");
        loadSnapshots();
      }
    } catch {
      addToast("فشل في إنشاء النسخة الاحتياطية", "error");
    }
  }

  async function handleRestore(snapshotId: string) {
    setRestoring(snapshotId);
    try {
      const res = await fetch("/api/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore", snapshotId }),
      });
      const data = await res.json();
      if (data.success) {
        addToast("تم استرجاع النسخة الاحتياطية بنجاح ✓");
        loadSnapshots();
      } else {
        addToast(data.error || "فشل في الاسترجاع", "error");
      }
    } catch {
      addToast("فشل في استرجاع النسخة الاحتياطية", "error");
    } finally {
      setRestoring(null);
    }
  }

  async function handleSeed() {
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        addToast(data.data.message);
      } else {
        addToast(data.error || "فشل", "error");
      }
    } catch {
      addToast("فشل في إنشاء التصنيفات", "error");
    }
  }

  async function handleResetAll() {
    try {
      // Create a final snapshot
      await fetch("/api/backups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "snapshot", reason: "قبل إعادة تعيين البيانات" }),
      });

      // We can't delete all data directly, but we can inform the user
      addToast("تم إنشاء نسخة احتياطية. لحذف البيانات، استخدم النسخ الاحتياطي للاسترجاع.", "info");
      setShowResetConfirm(false);
    } catch {
      addToast("فشل", "error");
    }
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
          <SettingsIcon className="w-7 h-7 text-slate-400" />
          الإعدادات
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">
          تخصيص التطبيق وإدارة البيانات
        </p>
      </div>

      {/* Theme */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          {theme === "light" ? <Sun className="w-5 h-5 text-amber-500" /> : <Moon className="w-5 h-5 text-indigo-400" />}
          المظهر
        </h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              الوضع الداكن
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {theme === "dark" ? "مفعّل" : "غير مفعّل"}
            </p>
          </div>
          <button
            onClick={toggleTheme}
            className={`relative w-12 h-6 rounded-full transition-colors ${
              theme === "dark" ? "bg-indigo-500" : "bg-slate-300"
            }`}
          >
            <div
              className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform shadow-sm ${
                theme === "dark" ? "translate-x-1.5" : "translate-x-6"
              }`}
            />
          </button>
        </div>
      </div>

      {/* AI Settings */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <Key className="w-5 h-5 text-amber-500" />
          إعدادات المساعد الذكي
        </h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                مفتاح Gemini API
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {apiKeySet ? "مفعّل ✓" : "غير مفعّل - أضف GEMINI_API_KEY في ملف .env"}
              </p>
            </div>
            <div
              className={`px-3 py-1 rounded-lg text-xs font-medium ${
                apiKeySet
                  ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400"
                  : "bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400"
              }`}
            >
              {apiKeySet ? "مفعّل" : "غير مفعّل"}
            </div>
          </div>
          <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              <Shield className="w-3 h-3 inline ml-1" />
              مفتاح API يُخزّن في الخادم فقط ولن يظهر في المتصفح أبداً.
              أضف المتغير <code className="text-indigo-500">GEMINI_API_KEY</code> في ملف{" "}
              <code className="text-indigo-500">.env</code> لتفعيل المساعد الذكي.
            </p>
          </div>
        </div>
      </div>

      {/* Backup & Restore */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <Database className="w-5 h-5 text-indigo-500" />
          النسخ الاحتياطي والاسترجاع
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
          <button
            onClick={handleExport}
            disabled={exporting}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 text-sm font-medium hover:bg-indigo-100 dark:hover:bg-indigo-950/30 transition-colors disabled:opacity-50"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            تصدير JSON
          </button>
          <button
            onClick={handleImport}
            disabled={importing}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 text-sm font-medium hover:bg-emerald-100 dark:hover:bg-emerald-950/30 transition-colors disabled:opacity-50"
          >
            {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            استيراد JSON
          </button>
          <button
            onClick={handleCreateSnapshot}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-purple-50 dark:bg-purple-950/20 text-purple-600 dark:text-purple-400 text-sm font-medium hover:bg-purple-100 dark:hover:bg-purple-950/30 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            إنشاء نسخة احتياطية
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* Snapshots List */}
        <div>
          <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            النسخ الاحتياطية السابقة
          </h3>
          {loadingSnapshots ? (
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              جاري التحميل...
            </div>
          ) : snapshots.length === 0 ? (
            <p className="text-sm text-slate-400">لا توجد نسخ احتياطية بعد</p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {snapshots.map((snap) => (
                <div
                  key={snap.id}
                  className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 rounded-lg p-3"
                >
                  <div>
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      {snap.reason || "نسخة احتياطية"}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {new Date(snap.createdAt).toLocaleString("ar-SA")}
                    </p>
                  </div>
                  <button
                    onClick={() => handleRestore(snap.id)}
                    disabled={restoring === snap.id}
                    className="flex items-center gap-1 text-xs text-indigo-500 hover:text-indigo-600 font-medium disabled:opacity-50"
                  >
                    {restoring === snap.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3 h-3" />
                    )}
                    استرجاع
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <Info className="w-5 h-5 text-blue-500" />
          إجراءات سريعة
        </h2>
        <div className="space-y-3">
          <button
            onClick={handleSeed}
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <span className="text-sm text-slate-700 dark:text-slate-300">
              إنشاء التصنيفات الافتراضية
            </span>
            <Check className="w-4 h-4 text-slate-400" />
          </button>
          <button
            onClick={() => setShowResetConfirm(true)}
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-red-50 dark:bg-red-950/10 hover:bg-red-100 dark:hover:bg-red-950/20 transition-colors"
          >
            <span className="text-sm text-red-600 dark:text-red-400">
              إعادة تعيين البيانات
            </span>
            <Trash2 className="w-4 h-4 text-red-400" />
          </button>
        </div>
      </div>

      {/* About */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3">
          عن التطبيق
        </h2>
        <div className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
          <p>
            <strong>Prompt RKN Pro</strong> - مدير برومبتات عربي ذكي
          </p>
          <p>الإصدار: 2.0.0</p>
          <p>تقنيات: Next.js + PostgreSQL + Drizzle ORM</p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-3">
            مدير برومبتات عربي ذكي، يجمع بين مكتبة منظمة، مزامنة آمنة، ومساعد AI
            يقترح الترتيب والتحسين دون أن يخرب البيانات من وراء الكواليس.
          </p>
        </div>
      </div>

      {/* Reset Confirmation */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 w-full max-w-sm shadow-2xl border border-slate-200 dark:border-slate-700 animate-slide-in-up">
            <div className="flex items-center gap-3 mb-3">
              <AlertTriangle className="w-6 h-6 text-red-500" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                إعادة تعيين البيانات
              </h3>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
              سيتم إنشاء نسخة احتياطية أولاً. هذا الإجراء خطير.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                إلغاء
              </button>
              <button
                onClick={handleResetAll}
                className="flex-1 btn-danger px-4 py-2.5 rounded-xl text-sm font-medium"
              >
                إنشاء نسخة احتياطية
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

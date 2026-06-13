"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useToast } from "@/components/providers";
import type { Category } from "@/lib/types";
import { CATEGORY_COLORS, CATEGORY_ICONS } from "@/lib/types";
import {
  Plus,
  Edit3,
  Trash2,
  FileText,
  X,
  Check,
  FolderOpen,
} from "lucide-react";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [formName, setFormName] = useState("");
  const [formIcon, setFormIcon] = useState("📁");
  const [formColor, setFormColor] = useState("#6366F1");
  const { addToast } = useToast();

  const loadCategories = useCallback(async () => {
    try {
      const res = await fetch("/api/categories");
      const data = await res.json();
      if (data.success) {
        setCategories(data.data);
      }
    } catch {
      addToast("فشل في تحميل التصنيفات", "error");
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  async function handleCreate() {
    if (!formName.trim()) {
      addToast("اسم التصنيف مطلوب", "error");
      return;
    }

    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formName.trim(),
          icon: formIcon,
          color: formColor,
        }),
      });
      const data = await res.json();
      if (data.success) {
        addToast("تم إنشاء التصنيف بنجاح ✓");
        setShowCreate(false);
        resetForm();
        loadCategories();
      } else {
        addToast(data.error || "فشل في إنشاء التصنيف", "error");
      }
    } catch {
      addToast("فشل في إنشاء التصنيف", "error");
    }
  }

  async function handleUpdate(id: string) {
    if (!formName.trim()) {
      addToast("اسم التصنيف مطلوب", "error");
      return;
    }

    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formName.trim(),
          icon: formIcon,
          color: formColor,
        }),
      });
      const data = await res.json();
      if (data.success) {
        addToast("تم تحديث التصنيف بنجاح ✓");
        setEditingId(null);
        resetForm();
        loadCategories();
      } else {
        addToast(data.error || "فشل في تحديث التصنيف", "error");
      }
    } catch {
      addToast("فشل في تحديث التصنيف", "error");
    }
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        addToast("تم حذف التصنيف بنجاح ✓");
        setDeleteConfirm(null);
        loadCategories();
      } else {
        addToast(data.error || "فشل في حذف التصنيف", "error");
      }
    } catch {
      addToast("فشل في حذف التصنيف", "error");
    }
  }

  function resetForm() {
    setFormName("");
    setFormIcon("📁");
    setFormColor("#6366F1");
  }

  function startEdit(cat: Category) {
    setEditingId(cat.id);
    setFormName(cat.name);
    setFormIcon(cat.icon || "📁");
    setFormColor(cat.color || "#6366F1");
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-48 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-36 bg-slate-200 dark:bg-slate-800 rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
            التصنيفات
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            نظّم برومبتاتك داخل بوابات واضحة
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowCreate(true);
          }}
          className="btn-primary flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          تصنيف جديد
        </button>
      </div>

      {/* Create Category Modal */}
      {(showCreate || editingId) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-700 animate-slide-in-up">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingId ? "تعديل التصنيف" : "تصنيف جديد"}
              </h2>
              <button
                onClick={() => {
                  setShowCreate(false);
                  setEditingId(null);
                  resetForm();
                }}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  اسم التصنيف
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="input-field w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                  placeholder="مثال: برمجة، كتابة، تسويق..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  الأيقونة
                </label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_ICONS.map((icon) => (
                    <button
                      key={icon}
                      onClick={() => setFormIcon(icon)}
                      className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg transition-all ${
                        formIcon === icon
                          ? "bg-indigo-100 dark:bg-indigo-900/30 ring-2 ring-indigo-500"
                          : "bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
                      }`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  اللون
                </label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_COLORS.map((color) => (
                    <button
                      key={color}
                      onClick={() => setFormColor(color)}
                      className={`w-8 h-8 rounded-lg transition-all ${
                        formColor === color
                          ? "ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-slate-900"
                          : "hover:scale-110"
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setShowCreate(false);
                  setEditingId(null);
                  resetForm();
                }}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                إلغاء
              </button>
              <button
                onClick={() =>
                  editingId ? handleUpdate(editingId) : handleCreate()
                }
                className="flex-1 btn-primary px-4 py-2.5 rounded-xl text-sm font-medium flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                {editingId ? "حفظ التعديلات" : "إنشاء"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 w-full max-w-sm shadow-2xl border border-slate-200 dark:border-slate-700 animate-slide-in-up">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              حذف التصنيف؟
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
              سيتم حذف جميع البرومبتات داخل هذا التصنيف. هذا الإجراء لا يمكن التراجع عنه.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                إلغاء
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 btn-danger px-4 py-2.5 rounded-xl text-sm font-medium"
              >
                حذف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Categories Grid */}
      {categories.length === 0 ? (
        <div className="text-center py-20">
          <FolderOpen className="w-16 h-16 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
          <p className="text-slate-500 dark:text-slate-400 text-lg font-medium">
            لا توجد تصنيفات بعد
          </p>
          <p className="text-slate-400 dark:text-slate-500 text-sm mt-2">
            أنشئ أول تصنيف وابدأ بتنظيم برومبتاتك
          </p>
          <button
            onClick={() => {
              resetForm();
              setShowCreate(true);
            }}
            className="btn-primary mt-4 px-6 py-2.5 rounded-xl text-sm font-medium inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            تصنيف جديد
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 card-hover group"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-xl"
                    style={{
                      backgroundColor: (cat.color || "#6366F1") + "20",
                    }}
                  >
                    {cat.icon || "📁"}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">
                      {cat.name}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      {cat.promptCount || 0} برومبت
                    </p>
                  </div>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => startEdit(cat)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                    title="تعديل"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  {!cat.isSystem && (
                    <button
                      onClick={() => setDeleteConfirm(cat.id)}
                      className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-slate-500 hover:text-red-500"
                      title="حذف"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <Link
                href={`/categories/${cat.id}`}
                className="block mt-4 text-center text-sm font-medium text-indigo-500 hover:text-indigo-600 bg-indigo-50 dark:bg-indigo-950/20 hover:bg-indigo-100 dark:hover:bg-indigo-950/30 py-2 rounded-xl transition-colors"
              >
                عرض البرومبتات
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

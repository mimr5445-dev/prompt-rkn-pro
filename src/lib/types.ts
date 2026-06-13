export interface Category {
  id: string;
  name: string;
  icon?: string | null;
  color?: string | null;
  isSystem: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  promptCount?: number;
}

export interface Prompt {
  id: string;
  categoryId: string;
  title: string;
  content: string;
  note?: string | null;
  tags?: string[] | null;
  isFavorite: boolean;
  usageCount: number;
  version: number;
  createdAt: string;
  updatedAt: string;
  categoryName?: string;
}

export interface AiProposal {
  id: string;
  message: string;
  proposedChanges: ProposedChange[];
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
}

export interface BackupSnapshot {
  id: string;
  data: {
    categories: Category[];
    prompts: Prompt[];
  };
  reason?: string | null;
  createdAt: string;
}

export type ProposedChange =
  | { type: "create_category"; payload: { name: string; icon?: string; color?: string } }
  | { type: "update_category"; id: string; payload: Partial<Pick<Category, "name" | "icon" | "color">> }
  | { type: "create_prompt"; payload: { categoryId: string; title: string; content: string; note?: string; tags?: string[] } }
  | { type: "update_prompt"; id: string; payload: Partial<Pick<Prompt, "title" | "content" | "note" | "tags">> }
  | { type: "move_prompt"; promptId: string; targetCategoryId: string }
  | { type: "add_tag"; promptId: string; tag: string };

export interface AiResponse {
  message: string;
  isProposal: boolean;
  changes?: ProposedChange[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  isProposal?: boolean;
  changes?: ProposedChange[];
}

export interface DashboardStats {
  totalPrompts: number;
  totalCategories: number;
  totalFavorites: number;
  totalTags: number;
  recentPrompts: Prompt[];
  favoritePrompts: Prompt[];
}

export interface ExportData {
  version: number;
  exportedAt: string;
  categories: Category[];
  prompts: Prompt[];
}

export const CATEGORY_COLORS = [
  "#EF4444", "#F97316", "#F59E0B", "#84CC16",
  "#22C55E", "#14B8A6", "#06B6D4", "#3B82F6",
  "#6366F1", "#8B5CF6", "#A855F7", "#EC4899",
];

export const CATEGORY_ICONS = [
  "💻", "✍️", "📢", "💡", "📚", "⭐",
  "🎯", "👤", "💼", "🎨", "🔧", "🌐",
  "📝", "🧠", "🚀", "📊", "🎬", "🎵",
];

export const DEFAULT_CATEGORIES: Omit<Category, "id" | "createdAt" | "updatedAt" | "promptCount">[] = [
  { name: "برمجة", icon: "💻", color: "#3B82F6", isSystem: true, sortOrder: 0 },
  { name: "كتابة", icon: "✍️", color: "#8B5CF6", isSystem: true, sortOrder: 1 },
  { name: "تسويق", icon: "📢", color: "#F97316", isSystem: true, sortOrder: 2 },
  { name: "أفكار مشاريع", icon: "💡", color: "#F59E0B", isSystem: true, sortOrder: 3 },
  { name: "تعليم", icon: "📚", color: "#22C55E", isSystem: true, sortOrder: 4 },
  { name: "مفضلة", icon: "⭐", color: "#EC4899", isSystem: true, sortOrder: 5 },
  { name: "برومبتات جاهزة", icon: "🎯", color: "#14B8A6", isSystem: true, sortOrder: 6 },
  { name: "شخصية", icon: "👤", color: "#6366F1", isSystem: true, sortOrder: 7 },
  { name: "أعمال", icon: "💼", color: "#EF4444", isSystem: true, sortOrder: 8 },
];

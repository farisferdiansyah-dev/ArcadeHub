import { getSupabaseBrowserClient, isSupabaseConfigured } from "../lib/supabase/client";
import { Category } from "../types";
import { REGISTRY_CATEGORIES } from "../lib/gameRegistry";

export async function listCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) {
    return REGISTRY_CATEGORIES;
  }

  try {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("name", { ascending: true })
      .abortSignal(AbortSignal.timeout(5000));

    if (error) {
      return REGISTRY_CATEGORIES;
    }

    const bySlug = new Map<string, Category>();
    for (const c of REGISTRY_CATEGORIES) {
      bySlug.set(c.slug, c);
    }
    for (const c of data || []) {
      bySlug.set(c.slug, {
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        icon: c.icon,
        createdAt: c.created_at,
        updatedAt: c.updated_at,
      });
    }
    return Array.from(bySlug.values());
  } catch {
    return REGISTRY_CATEGORIES;
  }
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const categories = await listCategories();
  return categories.find((c) => c.slug === slug) || null;
}

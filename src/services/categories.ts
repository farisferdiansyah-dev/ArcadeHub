import { getSupabaseBrowserClient, isSupabaseConfigured } from "../lib/supabase/client";
import { Category } from "../types";
import { SEED_CATEGORIES } from "./seedData";

export async function listCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) {
    return SEED_CATEGORIES;
  }

  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("name", { ascending: true })
    .abortSignal(AbortSignal.timeout(5000));

  if (error) {
    throw new Error(`Failed to load categories: ${error.message}`);
  }

  return (data || []).map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    icon: c.icon,
    createdAt: c.created_at,
    updatedAt: c.updated_at,
  }));
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const categories = await listCategories();
  return categories.find((c) => c.slug === slug) || null;
}

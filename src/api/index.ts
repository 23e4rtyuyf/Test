import type {
  PantryItem, NutrientGoal, SavedRecipe, MealPlan, ShoppingList,
  UserProfile, RecipeGenResponse, AISuggestion, ExpirySuggestion
} from './types';

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

// Pantry
export const pantryApi = {
  list: () => api<PantryItem[]>('/pantry'),
  create: (data: Omit<PantryItem, 'id' | 'created_at'>) => api<PantryItem>('/pantry', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<PantryItem>) => api<PantryItem>(`/pantry/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) => api<{ success: boolean }>(`/pantry/${id}`, { method: 'DELETE' }),
};

// Nutrient Goals
export const nutrientGoalsApi = {
  list: () => api<NutrientGoal[]>('/nutrient-goals'),
  create: (data: Omit<NutrientGoal, 'id'>) => api<NutrientGoal>('/nutrient-goals', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<NutrientGoal>) => api<NutrientGoal>(`/nutrient-goals/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) => api<{ success: boolean }>(`/nutrient-goals/${id}`, { method: 'DELETE' }),
};

// Recipes
export const recipesApi = {
  list: () => api<SavedRecipe[]>('/recipes'),
  get: (id: string) => api<SavedRecipe>(`/recipes/${id}`),
  create: (data: Omit<SavedRecipe, 'id' | 'created_at'>) => api<SavedRecipe>('/recipes', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<SavedRecipe>) => api<SavedRecipe>(`/recipes/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) => api<{ success: boolean }>(`/recipes/${id}`, { method: 'DELETE' }),
  addReview: (id: string, data: { rating: number; comment?: string; reviewer_name?: string }) =>
    api(`/recipes/${id}/reviews`, { method: 'POST', body: JSON.stringify(data) }),
  getReviews: (id: string) => api(`/recipes/${id}/reviews`),
};

// Meal Plans
export const mealPlansApi = {
  list: () => api<MealPlan[]>('/meal-plans'),
  getByWeek: (date: string) => api<MealPlan | null>(`/meal-plans/week/${date}`),
  create: (data: Omit<MealPlan, 'id'>) => api<MealPlan>('/meal-plans', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<MealPlan>) => api<MealPlan>(`/meal-plans/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) => api<{ success: boolean }>(`/meal-plans/${id}`, { method: 'DELETE' }),
};

// Shopping Lists
export const shoppingListsApi = {
  list: () => api<ShoppingList[]>('/shopping-lists'),
  get: (id: string) => api<ShoppingList>(`/shopping-lists/${id}`),
  create: (data: Omit<ShoppingList, 'id'>) => api<ShoppingList>('/shopping-lists', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: string, data: Partial<ShoppingList>) => api<ShoppingList>(`/shopping-lists/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: string) => api<{ success: boolean }>(`/shopping-lists/${id}`, { method: 'DELETE' }),
};

// Profile
export const profileApi = {
  get: () => api<UserProfile>('/profile'),
  update: (data: Partial<UserProfile>) => api<UserProfile>('/profile', { method: 'PUT', body: JSON.stringify(data) }),
};

// AI
export const aiApi = {
  generateRecipe: (opts: Record<string, unknown>) =>
    api<RecipeGenResponse>('/ai/generate-recipe', { method: 'POST', body: JSON.stringify(opts) }),
  generatePitch: (title: string, description: string) =>
    api<{ pitch: string }>('/ai/generate-pitch', { method: 'POST', body: JSON.stringify({ title, description }) }),
  pantrySuggestions: () =>
    api<AISuggestion[]>('/ai/pantry-suggestions', { method: 'POST', body: JSON.stringify({}) }),
  expirySuggestions: (items: PantryItem[]) =>
    api<ExpirySuggestion[]>('/ai/expiry-suggestions', { method: 'POST', body: JSON.stringify({ items }) }),
};

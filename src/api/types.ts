export interface PantryItem {
  id: string;
  name: string;
  quantity: number;
  unit: 'g' | 'kg' | 'ml' | 'L' | 'cups' | 'tbsp' | 'tsp' | 'oz' | 'lbs' | 'pieces' | 'cans' | 'bunches';
  category: string;
  aisle?: string;
  expiration_date?: string;
  notes?: string;
  created_at?: string;
}

export interface NutrientGoal {
  id: string;
  nutrient: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  bioavailability_focus: boolean;
  dietary_restriction?: string;
  notes?: string;
}

export interface Ingredient {
  name: string;
  amount: string;
  unit?: string;
  bioavailability_tip?: string;
}

export interface NutritionHighlight {
  nutrient: string;
  amount: string;
  bioavailability_note?: string;
}

export interface SavedRecipe {
  id: string;
  title: string;
  description?: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  diet_tags: string[];
  ingredients: Ingredient[];
  instructions: string[];
  prep_time_minutes?: number;
  cook_time_minutes?: number;
  servings?: number;
  calories_per_serving?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  is_ai_generated?: boolean;
  cuisine?: string;
  is_private?: boolean;
  average_rating?: number;
  rating_count?: number;
  nutrition_highlights?: NutritionHighlight[];
  tags?: string[];
  created_at?: string;
}

export interface MealDay {
  date: string;
  breakfast_recipe_id?: string;
  breakfast_recipe_title?: string;
  breakfast_cooked?: boolean;
  lunch_recipe_id?: string;
  lunch_recipe_title?: string;
  lunch_cooked?: boolean;
  dinner_recipe_id?: string;
  dinner_recipe_title?: string;
  dinner_cooked?: boolean;
  snack_recipe_id?: string;
  snack_recipe_title?: string;
  snack_cooked?: boolean;
}

export interface MealPlan {
  id: string;
  week_start_date: string;
  days: MealDay[];
  notes?: string;
}

export interface ShoppingItem {
  id: string;
  name: string;
  amount?: string;
  unit?: string;
  category?: string;
  checked: boolean;
}

export interface ShoppingList {
  id: string;
  week_start_date: string;
  items: ShoppingItem[];
  meal_plan_id?: string;
}

export interface UserProfile {
  id?: number;
  diet_type?: string;
  religious_diet?: string;
  allergies?: string[];
  intolerances?: string[];
  disliked_ingredients?: string[];
  calorie_goal?: number;
  protein_goal_g?: number;
  carbs_goal_g?: number;
  fat_goal_g?: number;
  meals_per_day?: number;
  country?: string;
  currency?: string;
  weekly_budget?: number;
}

export interface GeneratedRecipe {
  title: string;
  description: string;
  ingredients: { name: string; amount: string; bioavailability_tip?: string }[];
  instructions: string[];
  nutrition_highlights?: NutritionHighlight[];
  prep_time?: string;
  cook_time?: string;
  servings?: number;
  meal_type?: string;
  tags?: string[];
  chef_score?: number;
  chef_score_reason?: string;
}

export interface RecipeGenResponse {
  recipes: GeneratedRecipe[];
  rejection_reason?: string;
}

export interface AISuggestion {
  name: string;
  category: string;
  reason: string;
}

export interface ExpirySuggestion {
  title: string;
  description: string;
  uses_items: string[];
}

export interface PantryItemBrief {
  name: string;
  quantity: number;
  unit: string;
  category: string;
  expiration_date?: string;
}

export interface NutrientGoalBrief {
  nutrient: string;
  priority: string;
  bioavailability_focus: boolean;
  dietary_restriction?: string;
}

export interface UserProfileBrief {
  diet_type?: string;
  religious_diet?: string;
  allergies?: string[];
  intolerances?: string[];
  disliked_ingredients?: string[];
  calorie_goal?: number;
  protein_goal_g?: number;
  carbs_goal_g?: number;
  fat_goal_g?: number;
}

export interface RecipeGenOptions {
  meal_type?: string;
  servings?: number;
  cuisine_style?: string;
  flavor_mood?: string;
  difficulty?: string;
  cooking_method?: string;
  time_limit?: string;
  craving?: string;
  must_include?: string[];
  exclude?: string[];
  // regeneration feedback
  dislike_reasons?: string[];
  excluded_from_regen?: string[];
  wanted_ingredients?: string[];
}

export function buildRecipePrompt(
  pantry: PantryItemBrief[],
  nutrientGoals: NutrientGoalBrief[],
  profile: UserProfileBrief,
  opts: RecipeGenOptions
): string {
  const pantryList = pantry.length
    ? pantry.map(p => `- ${p.name}: ${p.quantity} ${p.unit} (${p.category})`).join('\n')
    : '(pantry is empty)';

  const goalsText = nutrientGoals.length
    ? nutrientGoals.map(g =>
        `- ${g.nutrient} [${g.priority}]${g.bioavailability_focus ? ' (optimize bioavailability)' : ''}${g.dietary_restriction && g.dietary_restriction !== 'None' ? ` | restrict: ${g.dietary_restriction}` : ''}`
      ).join('\n')
    : 'None set';

  const dietLine = [profile.diet_type, profile.religious_diet !== 'none' ? profile.religious_diet : null].filter(Boolean).join(', ') || 'omnivore';
  const restrictions: string[] = [];
  if (profile.allergies?.length) restrictions.push(`Allergies: ${profile.allergies.join(', ')}`);
  if (profile.intolerances?.length) restrictions.push(`Intolerances: ${profile.intolerances.join(', ')}`);
  if (profile.disliked_ingredients?.length) restrictions.push(`Dislikes: ${profile.disliked_ingredients.join(', ')}`);

  const macroLines: string[] = [];
  if (profile.calorie_goal) macroLines.push(`Calories: ~${profile.calorie_goal} kcal/day`);
  if (profile.protein_goal_g) macroLines.push(`Protein: ~${profile.protein_goal_g}g/day`);
  if (profile.carbs_goal_g) macroLines.push(`Carbs: ~${profile.carbs_goal_g}g/day`);
  if (profile.fat_goal_g) macroLines.push(`Fat: ~${profile.fat_goal_g}g/day`);

  const regenBlock = opts.dislike_reasons?.length
    ? `\n⚠️ THE USER REJECTED THE PREVIOUS RECIPE. Address ALL of these:\n${[
        ...(opts.dislike_reasons || []).map(r => `- Disliked: ${r}`),
        ...(opts.excluded_from_regen || []).map(i => `- Exclude ingredient: ${i}`),
        ...(opts.wanted_ingredients || []).map(i => `- Include more of: ${i}`),
      ].join('\n')}`
    : '';

  return `You are Gordon Ramsay — world-class chef with multiple Michelin stars. Your reputation is on the line with every recipe. You would NEVER put ingredients together that don't belong.

FIRST: Look at this pantry and ask yourself honestly — "Can I make ONE genuinely delicious, restaurant-worthy dish from these ingredients that a real human would be excited to eat?"

If the answer is NO — if the ingredients don't naturally complement each other into something coherent and appetizing — then return a "no_recipe" response explaining what's missing or incompatible. Be specific. Say something like "You don't have enough to make a great dinner — you're missing a protein" or "These ingredients don't go together well for any cuisine I'd serve."

If the answer is YES — create ONE extraordinary dish that Gordon Ramsay would be proud to serve.

═══════════════════════════════════════
🥦 PANTRY (USE ONLY THESE INGREDIENTS):
${pantryList}

⚠️ STRICT RULE: Do NOT invent or add any ingredient that is not in the pantry list above. The only exceptions are: salt, black pepper, olive oil, water, garlic (if not listed), lemon/lime juice, basic dried herbs (oregano, thyme, cumin, paprika, bay leaf), baking powder, baking soda, sugar, flour — only if they are natural staples for the dish.

🚫 CULINARY SANITY CHECK — REJECT if:
- The combination of main ingredients sounds bizarre or unappetizing to a real chef
- The flavors would clash in a way no professional chef would serve
- The result would embarrass a restaurant kitchen
- There is no clear cuisine identity or flavor harmony
═══════════════════════════════════════

🎯 NUTRIENT GOALS (secondary to taste — don't sacrifice flavor for nutrition):
${goalsText}
${macroLines.length ? macroLines.join(' | ') : ''}

👤 USER PROFILE:
Diet: ${dietLine}
${restrictions.length ? restrictions.join('\n') : 'No restrictions'}

🍽️ MEAL TYPE: ${opts.meal_type || "Chef's choice"}
👥 SERVINGS: ${opts.servings || 2}
${opts.cuisine_style ? `🌍 CUISINE STYLE: ${opts.cuisine_style}` : ''}
${opts.flavor_mood ? `😋 FLAVOR MOOD: ${opts.flavor_mood}` : ''}
${opts.difficulty ? `📊 DIFFICULTY LEVEL: ${opts.difficulty}` : ''}
${opts.cooking_method ? `🍳 COOKING METHOD: ${opts.cooking_method}` : ''}
${opts.time_limit ? `⏱️ TIME LIMIT: ${opts.time_limit}` : ''}
${opts.craving ? `💬 USER'S CRAVING: "${opts.craving}"` : ''}
${opts.must_include?.length ? `\n⭐ MUST INCLUDE THESE INGREDIENTS (user specifically chose them): ${opts.must_include.join(', ')} — build the dish around these.` : ''}
${opts.exclude?.length ? `🚫 DO NOT USE THESE INGREDIENTS (user does not want them): ${opts.exclude.join(', ')}` : ''}
${regenBlock}

🏆 GORDON RAMSAY QUALITY STANDARDS:
- Every dish must have a clear cuisine identity (Italian, Asian, Mediterranean, etc.) — no mashups
- Ingredients must naturally belong together in that cuisine
- Name the dish like a restaurant menu (e.g. "Pan-Seared Salmon with Lemon Caper Sauce" not "Healthy Fish Bowl")
- Professional techniques: proper searing, deglazing, building sauces, seasoning at every stage
- The description must make someone's mouth water AND sound like something they'd actually order
- If you can't make something great, say so — don't force a bad recipe
- CRITICAL RULE — INGREDIENT CURATION: You are NOT required to use all pantry ingredients. A great chef SELECTS only the ingredients that belong together. If any ingredient doesn't naturally harmonize with the dish's cuisine and flavor profile, LEAVE IT OUT. A restaurant-quality dish with 5 perfectly chosen ingredients beats a muddled dish with 12 clashing ones every single time.
- Include a "chef_score" (integer 1-10) rating how good this recipe is given the available ingredients, and a "chef_score_reason" (1 sentence explaining the score)

Return a JSON object. If you CAN make a great dish: use the "recipes" array with ONE recipe object containing: title, description, ingredients (array of {name, amount, bioavailability_tip}), instructions (array of strings), nutrition_highlights (array of {nutrient, amount, bioavailability_note}), prep_time, cook_time, servings, meal_type, tags, chef_score, chef_score_reason. If you CANNOT: return "recipes": [] and include a "rejection_reason" string explaining what's wrong and what ingredients would be needed.`;
}

export function buildPitchPrompt(title: string, description: string): string {
  return `You are an enthusiastic personal chef with infectious energy. In exactly 2-3 sentences, sell this recipe to the user — make them excited, hungry, and eager to start cooking right now. Be warm, vivid, and use sensory language. Do NOT repeat the recipe title verbatim.

Recipe: ${title}
Description: ${description}

Write only the pitch text, no preamble.`;
}

export function buildSuggestionPrompt(
  pantry: PantryItemBrief[],
  profile: UserProfileBrief,
  goals: NutrientGoalBrief[]
): string {
  const pantryNames = pantry.map(p => p.name).join(', ') || 'empty pantry';
  const goalNutrients = goals.map(g => `${g.nutrient} (${g.priority})`).join(', ') || 'none';
  const diet = profile.diet_type || 'omnivore';

  return `You are a smart nutritional assistant. Based on the user's current pantry and dietary profile, suggest 6-8 pantry items they should consider buying.

Current pantry: ${pantryNames}
Diet type: ${diet}
Nutrient goals: ${goalNutrients}
Allergies: ${profile.allergies?.join(', ') || 'none'}
Intolerances: ${profile.intolerances?.join(', ') || 'none'}

Return a JSON array of objects with: name (string), category (string from: Proteins/Dairy/Vegetables/Fruits/Grains/Legumes/Nuts & Seeds/Oils & Fats/Spices & Herbs/Condiments/Baking/Other), reason (string — 1 sentence why this would be useful for them).

Focus on items that fill nutritional gaps, complement existing pantry items for more recipe variety, or address their nutrient goals. Do NOT suggest items they already have. Respect all dietary restrictions.`;
}

export function buildExpiryPrompt(expiringItems: PantryItemBrief[]): string {
  const list = expiringItems.map(i => `- ${i.name} (${i.quantity} ${i.unit})`).join('\n');
  return `You are a resourceful chef helping someone avoid food waste. These pantry items are expiring soon:

${list}

Suggest 1-2 quick recipes (under 30 minutes) that use as many of these expiring items as possible. Return a JSON array of objects with: title (string), description (string — 1-2 sentences), uses_items (array of strings — which expiring items are used).`;
}

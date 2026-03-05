import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, RefreshCw, Loader2, ChefHat, Star, Clock, Users, Heart,
  Save, AlertCircle, Utensils, ThumbsDown
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { pantryApi, aiApi, recipesApi } from '@/api';
import type { GeneratedRecipe, PantryItem } from '@/api/types';

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Dessert'];
const CUISINES = ['Italian', 'Asian', 'Mediterranean', 'Mexican', 'French', 'Indian', 'American', 'Middle Eastern', 'Japanese', 'Thai'];
const MOODS = ['Comforting', 'Light & Fresh', 'Spicy', 'Sweet', 'Savory', 'Umami', 'Refreshing'];
const DIFFICULTIES = ['Easy', 'Medium', 'Advanced'];
const METHODS = ['Pan-fry', 'Bake', 'Roast', 'Steam', 'Grill', 'Stir-fry', 'Braise', 'Raw'];
const TIME_LIMITS = ['15 min', '30 min', '45 min', '1 hour', '2 hours'];
const DISLIKE_REASONS = ['Too heavy', 'Too light', 'Wrong cuisine', 'Too complex', 'Missing protein', 'Missing vegetables', 'Boring flavors', 'Wrong meal type'];

interface GenOptions {
  meal_type: string; servings: number; cuisine_style: string; flavor_mood: string;
  difficulty: string; cooking_method: string; time_limit: string; craving: string;
  must_include: string[]; exclude: string[];
}

export default function RecipeGenerator() {
  const qc = useQueryClient();
  const { data: pantry = [] } = useQuery({ queryKey: ['pantry'], queryFn: pantryApi.list });

  const [opts, setOpts] = useState<GenOptions>({
    meal_type: '', servings: 2, cuisine_style: '', flavor_mood: '',
    difficulty: '', cooking_method: '', time_limit: '', craving: '',
    must_include: [], exclude: [],
  });

  const [phase, setPhase] = useState<'idle' | 'generating' | 'pitch' | 'recipe_view' | 'error'>('idle');
  const isGenerating = phase === 'generating';
  const [pitch, setPitch] = useState('');
  const [recipe, setRecipe] = useState<GeneratedRecipe | null>(null);
  const [rejection, setRejection] = useState('');
  const [showFeedback, setShowFeedback] = useState(false);
  const [dislikeReasons, setDislikeReasons] = useState<string[]>([]);
  const [wantedIngredients, setWantedIngredients] = useState('');
  const [savedId, setSavedId] = useState<string | null>(null);

  function opt<K extends keyof GenOptions>(k: K, v: GenOptions[K]) {
    setOpts(o => ({ ...o, [k]: v }));
  }

  function toggleMustInclude(name: string) {
    setOpts(o => ({
      ...o,
      must_include: o.must_include.includes(name) ? o.must_include.filter(x => x !== name) : [...o.must_include, name]
    }));
  }

  async function generate(isRegen = false) {
    setPhase('generating');
    setRecipe(null);
    setPitch('');
    setRejection('');
    setSavedId(null);

    const payload: Record<string, unknown> = {
      ...opts,
      ...(isRegen && {
        dislike_reasons: dislikeReasons,
        wanted_ingredients: wantedIngredients ? wantedIngredients.split(',').map(s => s.trim()) : [],
        excluded_from_regen: recipe?.ingredients.map(i => i.name) ?? [],
      }),
    };

    try {
      const result = await aiApi.generateRecipe(payload);
      if (!result.recipes?.length) {
        setRejection(result.rejection_reason || 'Could not generate a recipe with these ingredients.');
        setPhase('error');
        return;
      }
      const gen = result.recipes[0];
      setRecipe(gen);

      // Get pitch
      try {
        const pitchRes = await aiApi.generatePitch(gen.title, gen.description);
        setPitch(pitchRes.pitch);
      } catch { setPitch(''); }

      setPhase('pitch');
    } catch (err: any) {
      setRejection(err.message || 'Something went wrong. Please try again.');
      setPhase('error');
    }
  }

  async function saveRecipe() {
    if (!recipe) return;
    const saved = await recipesApi.create({
      title: recipe.title,
      description: recipe.description,
      meal_type: (recipe.meal_type?.toLowerCase() as any) || 'dinner',
      diet_tags: recipe.tags || [],
      ingredients: recipe.ingredients,
      instructions: recipe.instructions,
      is_ai_generated: true,
      nutrition_highlights: recipe.nutrition_highlights,
      tags: recipe.tags,
    });
    setSavedId(saved.id);
    qc.invalidateQueries({ queryKey: ['recipes'] });
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-sage-800 flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-warm-500" /> AI Recipe Generator
        </h1>
        <p className="text-sm text-muted-foreground">Powered by Claude — using what's in your pantry</p>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-xl border border-sage-100 p-5 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[
            { label: 'Meal Type', key: 'meal_type', options: MEAL_TYPES },
            { label: 'Cuisine', key: 'cuisine_style', options: CUISINES },
            { label: 'Mood', key: 'flavor_mood', options: MOODS },
            { label: 'Difficulty', key: 'difficulty', options: DIFFICULTIES },
            { label: 'Method', key: 'cooking_method', options: METHODS },
            { label: 'Time', key: 'time_limit', options: TIME_LIMITS },
          ].map(({ label, key, options }) => (
            <div key={key} className="space-y-1">
              <Label className="text-xs">{label}</Label>
              <Select value={(opts as any)[key] || '_none'} onValueChange={v => opt(key as any, v === '_none' ? '' : v)}>
                <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Any" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">Any</SelectItem>
                  {options.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          ))}
          <div className="space-y-1">
            <Label className="text-xs">Servings</Label>
            <Input type="number" min={1} max={12} value={opts.servings} onChange={e => opt('servings', parseInt(e.target.value))} className="h-8 text-xs" />
          </div>
          <div className="col-span-2 sm:col-span-2 space-y-1">
            <Label className="text-xs">Craving</Label>
            <Input value={opts.craving} onChange={e => opt('craving', e.target.value)} placeholder="e.g. something creamy and comforting..." className="h-8 text-xs" />
          </div>
        </div>

        {/* Must include */}
        {pantry.length > 0 && (
          <div className="space-y-1">
            <Label className="text-xs">Must Include (click to toggle)</Label>
            <div className="flex flex-wrap gap-1.5">
              {pantry.slice(0, 20).map(item => (
                <button
                  key={item.id}
                  onClick={() => toggleMustInclude(item.name)}
                  className={`text-xs px-2 py-1 rounded-full border transition-all ${
                    opts.must_include.includes(item.name)
                      ? 'bg-sage-500 text-white border-sage-500'
                      : 'bg-white text-sage-700 border-sage-200 hover:border-sage-400'
                  }`}
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <Button className="w-full gap-2" onClick={() => generate(false)} disabled={isGenerating}>
          {phase === 'generating' ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Gordon is thinking...</>
          ) : (
            <><ChefHat className="w-4 h-4" /> Generate Recipe</>
          )}
        </Button>
      </div>

      {/* Results */}
      <AnimatePresence mode="wait">
        {phase === 'error' && (
          <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-red-50 rounded-xl border border-red-200 p-5 flex gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-red-700 text-sm">Can't make a great dish right now</p>
              <p className="text-sm text-red-600 mt-1">{rejection}</p>
            </div>
          </motion.div>
        )}

        {phase === 'pitch' && recipe && (
          <motion.div key="pitch" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            {pitch && (
              <div className="bg-gradient-to-br from-sage-50 to-warm-50 rounded-xl border border-sage-200 p-6">
                <div className="flex items-center gap-2 mb-3">
                  <ChefHat className="w-5 h-5 text-warm-500" />
                  <span className="font-semibold text-sage-700">Your chef says…</span>
                </div>
                <p className="text-sage-800 italic text-lg leading-relaxed">"{pitch}"</p>
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xl text-sage-800">{recipe.title}</span>
                    {recipe.chef_score && (
                      <Badge variant="warm" className="gap-1"><Star className="w-3 h-3" /> {recipe.chef_score}/10</Badge>
                    )}
                  </div>
                  <Button onClick={() => setPhase('recipe_view')} className="gap-2">
                    <Utensils className="w-4 h-4" /> Show Recipe
                  </Button>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {phase === 'recipe_view' && recipe && (
          <motion.div key="recipe_view" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            {/* Header */}
            <div className="bg-white rounded-xl border border-sage-100 p-5">
              <div className="flex items-start justify-between flex-wrap gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl font-bold text-sage-800">{recipe.title}</h2>
                    {recipe.chef_score && <Badge variant="warm" className="gap-1"><Star className="w-3 h-3" /> {recipe.chef_score}/10</Badge>}
                    {recipe.tags?.map(t => <Badge key={t} variant="sage">{t}</Badge>)}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{recipe.description}</p>
                  {recipe.chef_score_reason && <p className="text-xs text-sage-600 mt-1 italic">"{recipe.chef_score_reason}"</p>}
                  <div className="flex gap-3 mt-2 text-xs text-muted-foreground">
                    {recipe.prep_time && <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Prep: {recipe.prep_time}</span>}
                    {recipe.cook_time && <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Cook: {recipe.cook_time}</span>}
                    {recipe.servings && <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {recipe.servings} servings</span>}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="gap-1" onClick={() => setShowFeedback(f => !f)}>
                    <ThumbsDown className="w-3.5 h-3.5" /> Not great
                  </Button>
                  {savedId ? (
                    <Badge variant="sage" className="gap-1"><Heart className="w-3 h-3" /> Saved</Badge>
                  ) : (
                    <Button size="sm" className="gap-1" onClick={saveRecipe}>
                      <Save className="w-3.5 h-3.5" /> Save
                    </Button>
                  )}
                </div>
              </div>

              {/* Feedback */}
              <AnimatePresence>
                {showFeedback && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden mt-4 pt-4 border-t border-sage-100">
                    <p className="text-sm font-medium mb-2">What was wrong?</p>
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {DISLIKE_REASONS.map(r => (
                        <button key={r} onClick={() => setDislikeReasons(d => d.includes(r) ? d.filter(x => x !== r) : [...d, r])}
                          className={`text-xs px-2 py-1 rounded-full border transition-all ${dislikeReasons.includes(r) ? 'bg-red-100 text-red-700 border-red-300' : 'border-gray-200 hover:border-gray-400'}`}>
                          {r}
                        </button>
                      ))}
                    </div>
                    <Input className="text-xs mb-3" placeholder="Ingredients you want more of (comma separated)..." value={wantedIngredients} onChange={e => setWantedIngredients(e.target.value)} />
                    <Button onClick={() => { setShowFeedback(false); generate(true); }} className="gap-2" disabled={isGenerating}>
                      <RefreshCw className="w-4 h-4" /> Regenerate
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Ingredients */}
            <div className="bg-white rounded-xl border border-sage-100 p-5">
              <h3 className="font-semibold text-sage-800 mb-3">Ingredients</h3>
              <ul className="space-y-2">
                {recipe.ingredients.map((ing, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="w-2 h-2 rounded-full bg-sage-400 mt-1.5 flex-shrink-0" />
                    <div>
                      <span className="font-medium">{ing.amount} {ing.name}</span>
                      {ing.bioavailability_tip && <span className="text-xs text-sage-500 ml-2">({ing.bioavailability_tip})</span>}
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Instructions */}
            <div className="bg-white rounded-xl border border-sage-100 p-5">
              <h3 className="font-semibold text-sage-800 mb-3">Instructions</h3>
              <ol className="space-y-3">
                {recipe.instructions.map((step, i) => (
                  <li key={i} className="flex gap-3 text-sm">
                    <span className="w-6 h-6 rounded-full bg-sage-100 text-sage-700 font-bold text-xs flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
                    <p>{step}</p>
                  </li>
                ))}
              </ol>
            </div>

            {/* Nutrition */}
            {recipe.nutrition_highlights?.length ? (
              <div className="bg-white rounded-xl border border-sage-100 p-5">
                <h3 className="font-semibold text-sage-800 mb-3">Nutrition Highlights</h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {recipe.nutrition_highlights.map((n, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm">
                      <span className="w-2 h-2 rounded-full bg-warm-400 mt-1.5 flex-shrink-0" />
                      <div>
                        <span className="font-medium">{n.nutrient}</span>
                        {n.amount && <span className="text-muted-foreground"> — {n.amount}</span>}
                        {n.bioavailability_note && <p className="text-xs text-sage-500">{n.bioavailability_note}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <Button variant="outline" className="w-full gap-2" onClick={() => generate(false)} disabled={isGenerating}>
              <RefreshCw className="w-4 h-4" /> Generate New Recipe
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

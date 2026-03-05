import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Search, Clock, Users, Star, Trash2, X, Bot } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { recipesApi } from '@/api';
import type { SavedRecipe } from '@/api/types';

export default function Recipes() {
  const qc = useQueryClient();
  const { data: recipes = [], isLoading } = useQuery({ queryKey: ['recipes'], queryFn: recipesApi.list });
  const [search, setSearch] = useState('');
  const [mealType, setMealType] = useState('all');
  const [selected, setSelected] = useState<SavedRecipe | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  const deleteMutation = useMutation({
    mutationFn: recipesApi.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['recipes'] }),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: string; rating: number; comment: string }) =>
      recipesApi.addReview(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['recipes'] }); setRating(0); setComment(''); },
  });

  const filtered = recipes.filter(r => {
    const matchSearch = r.title.toLowerCase().includes(search.toLowerCase());
    const matchType = mealType === 'all' || r.meal_type === mealType;
    return matchSearch && matchType;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-sage-800">Recipes</h1>
          <p className="text-sm text-muted-foreground">{recipes.length} saved</p>
        </div>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search recipes..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={mealType} onValueChange={setMealType}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {['breakfast', 'lunch', 'dinner', 'snack'].map(t => <SelectItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-40 rounded-xl bg-gray-100 animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <BookOpen className="w-12 h-12 text-sage-300 mx-auto mb-3" />
          <p className="text-muted-foreground">{recipes.length === 0 ? 'No saved recipes yet. Generate one with the AI Chef!' : 'No recipes match your search.'}</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence>
            {filtered.map(recipe => (
              <motion.div
                key={recipe.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-xl border border-sage-100 p-4 hover:shadow-md transition-shadow cursor-pointer group"
                onClick={() => setSelected(recipe)}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Badge variant="sage" className="text-xs capitalize">{recipe.meal_type}</Badge>
                      {recipe.is_ai_generated && <Badge variant="outline" className="text-xs gap-1"><Bot className="w-2.5 h-2.5" />AI</Badge>}
                    </div>
                    <h3 className="font-semibold text-sage-800 leading-tight">{recipe.title}</h3>
                    {recipe.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{recipe.description}</p>}
                  </div>
                  <Button size="icon" variant="ghost" className="h-7 w-7 opacity-0 group-hover:opacity-100 flex-shrink-0"
                    onClick={e => { e.stopPropagation(); deleteMutation.mutate(recipe.id); }}>
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </Button>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground mt-2">
                  {recipe.prep_time_minutes && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{recipe.prep_time_minutes}m</span>}
                  {recipe.servings && <span className="flex items-center gap-1"><Users className="w-3 h-3" />{recipe.servings}</span>}
                  {recipe.average_rating && <span className="flex items-center gap-1"><Star className="w-3 h-3 text-yellow-500" />{recipe.average_rating}</span>}
                </div>
                {recipe.diet_tags?.length > 0 && (
                  <div className="flex gap-1 mt-2 flex-wrap">
                    {recipe.diet_tags.slice(0, 3).map(t => <Badge key={t} variant="outline" className="text-xs">{t}</Badge>)}
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Recipe Detail Dialog */}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="text-xl">{selected.title}</DialogTitle>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="sage" className="capitalize">{selected.meal_type}</Badge>
                  {selected.is_ai_generated && <Badge variant="outline" className="gap-1"><Bot className="w-3 h-3" />AI Generated</Badge>}
                  {selected.diet_tags?.map(t => <Badge key={t} variant="outline">{t}</Badge>)}
                </div>
                {selected.description && <p className="text-sm text-muted-foreground">{selected.description}</p>}
                <div className="flex gap-4 text-xs text-muted-foreground">
                  {selected.prep_time_minutes && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />Prep: {selected.prep_time_minutes}m</span>}
                  {selected.cook_time_minutes && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />Cook: {selected.cook_time_minutes}m</span>}
                  {selected.servings && <span className="flex items-center gap-1"><Users className="w-3 h-3" />{selected.servings} servings</span>}
                  {selected.average_rating && <span className="flex items-center gap-1"><Star className="w-3 h-3 text-yellow-500" />{selected.average_rating} ({selected.rating_count})</span>}
                </div>
              </DialogHeader>
              <div className="space-y-4 mt-2">
                <div>
                  <h4 className="font-semibold text-sage-700 mb-2">Ingredients</h4>
                  <ul className="space-y-1">
                    {selected.ingredients?.map((ing, i) => (
                      <li key={i} className="text-sm flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-sage-400 mt-2 flex-shrink-0" />
                        {typeof ing === 'string' ? ing : `${ing.amount} ${ing.name}`}
                        {typeof ing !== 'string' && ing.bioavailability_tip && <span className="text-xs text-sage-500">({ing.bioavailability_tip})</span>}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold text-sage-700 mb-2">Instructions</h4>
                  <ol className="space-y-2">
                    {selected.instructions?.map((step, i) => (
                      <li key={i} className="text-sm flex gap-3">
                        <span className="w-5 h-5 rounded-full bg-sage-100 text-sage-700 font-bold text-xs flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
                {/* Macros */}
                {(selected.calories_per_serving || selected.protein_g) && (
                  <div className="bg-sage-50 rounded-lg p-3 grid grid-cols-4 gap-2 text-center text-xs">
                    {selected.calories_per_serving && <div><div className="font-bold text-sage-700">{selected.calories_per_serving}</div><div className="text-muted-foreground">kcal</div></div>}
                    {selected.protein_g && <div><div className="font-bold text-sage-700">{selected.protein_g}g</div><div className="text-muted-foreground">protein</div></div>}
                    {selected.carbs_g && <div><div className="font-bold text-sage-700">{selected.carbs_g}g</div><div className="text-muted-foreground">carbs</div></div>}
                    {selected.fat_g && <div><div className="font-bold text-sage-700">{selected.fat_g}g</div><div className="text-muted-foreground">fat</div></div>}
                  </div>
                )}
                {/* Rate */}
                <div className="border-t border-sage-100 pt-3">
                  <h4 className="font-semibold text-sage-700 mb-2 text-sm">Rate this recipe</h4>
                  <div className="flex gap-1 mb-2">
                    {[1,2,3,4,5].map(n => (
                      <button key={n} onClick={() => setRating(n)}
                        className={`text-xl transition-transform hover:scale-110 ${rating >= n ? 'text-yellow-500' : 'text-gray-300'}`}>★</button>
                    ))}
                  </div>
                  <Input className="text-xs mb-2" placeholder="Add a comment (optional)..." value={comment} onChange={e => setComment(e.target.value)} />
                  <Button size="sm" disabled={!rating} onClick={() => reviewMutation.mutate({ id: selected.id, rating, comment })}>
                    Submit Rating
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

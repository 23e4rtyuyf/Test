import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Check, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { mealPlansApi, recipesApi, shoppingListsApi } from '@/api';
import type { MealDay, SavedRecipe } from '@/api/types';
import { getMonday, formatDateISO } from '@/lib/utils';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MEAL_SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
type MealSlot = typeof MEAL_SLOTS[number];

export default function MealPlanner() {
  const qc = useQueryClient();
  const [currentWeek, setCurrentWeek] = useState(getMonday(new Date()));
  const weekKey = formatDateISO(currentWeek);

  const { data: plan } = useQuery({
    queryKey: ['meal-plan', weekKey],
    queryFn: () => mealPlansApi.getByWeek(weekKey),
  });
  const { data: recipes = [] } = useQuery({ queryKey: ['recipes'], queryFn: recipesApi.list });

  const [pickSlot, setPickSlot] = useState<{ dayIdx: number; slot: MealSlot } | null>(null);

  const saveMutation = useMutation({
    mutationFn: (days: MealDay[]) => {
      if (plan?.id) return mealPlansApi.update(plan.id, { week_start_date: weekKey, days });
      return mealPlansApi.create({ week_start_date: weekKey, days });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['meal-plan', weekKey] }),
  });

  function getDay(idx: number): MealDay {
    const date = new Date(currentWeek);
    date.setDate(date.getDate() + idx);
    const dateStr = formatDateISO(date);
    return plan?.days?.find(d => d.date === dateStr) || { date: dateStr };
  }

  function getDays(): MealDay[] {
    return Array.from({ length: 7 }, (_, i) => getDay(i));
  }

  function assignRecipe(recipe: SavedRecipe) {
    if (!pickSlot) return;
    const { dayIdx, slot } = pickSlot;
    const days = getDays();
    days[dayIdx] = {
      ...days[dayIdx],
      [`${slot}_recipe_id`]: recipe.id,
      [`${slot}_recipe_title`]: recipe.title,
    } as MealDay;
    saveMutation.mutate(days);
    setPickSlot(null);
  }

  function toggleCooked(dayIdx: number, slot: MealSlot) {
    const days = getDays();
    const key = `${slot}_cooked` as keyof MealDay;
    days[dayIdx] = { ...days[dayIdx], [key]: !days[dayIdx][key] };
    saveMutation.mutate(days);
  }

  function clearSlot(dayIdx: number, slot: MealSlot) {
    const days = getDays();
    days[dayIdx] = {
      ...days[dayIdx],
      [`${slot}_recipe_id`]: undefined,
      [`${slot}_recipe_title`]: undefined,
      [`${slot}_cooked`]: false,
    } as MealDay;
    saveMutation.mutate(days);
  }

  async function generateShoppingList() {
    if (!plan) return;
    const existing = await shoppingListsApi.list();
    const existingForWeek = existing.find(s => s.week_start_date === weekKey);

    // Collect all recipe titles from plan
    const items = getDays().flatMap(day =>
      MEAL_SLOTS.flatMap(slot => {
        const title = (day as any)[`${slot}_recipe_title`];
        if (!title) return [];
        const recipe = recipes.find(r => r.title === title);
        if (!recipe?.ingredients) return [];
        return recipe.ingredients.map(ing => ({
          id: Math.random().toString(36).slice(2),
          name: typeof ing === 'string' ? ing : ing.name,
          amount: typeof ing === 'string' ? '' : ing.amount,
          category: 'Other',
          checked: false,
        }));
      })
    );

    if (existingForWeek) {
      await shoppingListsApi.update(existingForWeek.id, { week_start_date: weekKey, items, meal_plan_id: plan.id });
    } else {
      await shoppingListsApi.create({ week_start_date: weekKey, items, meal_plan_id: plan.id });
    }
    qc.invalidateQueries({ queryKey: ['shopping-lists'] });
    alert('Shopping list generated! Check the Shopping page.');
  }

  const weekLabel = `${currentWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} — ${new Date(currentWeek.getTime() + 6 * 864e5).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-sage-800">Meal Planner</h1>
          <p className="text-sm text-muted-foreground">{weekLabel}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="icon" variant="outline" onClick={() => setCurrentWeek(w => { const d = new Date(w); d.setDate(d.getDate() - 7); return d; })}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button size="icon" variant="outline" onClick={() => setCurrentWeek(w => { const d = new Date(w); d.setDate(d.getDate() + 7); return d; })}>
            <ChevronRight className="w-4 h-4" />
          </Button>
          <Button size="sm" variant="outline" className="gap-1" onClick={generateShoppingList} disabled={!plan}>
            <ShoppingCart className="w-4 h-4" /> Generate List
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="min-w-[700px]">
          {/* Day headers */}
          <div className="grid grid-cols-8 gap-1 mb-1">
            <div className="text-xs font-medium text-muted-foreground p-2" />
            {DAYS.map((d, i) => {
              const date = new Date(currentWeek);
              date.setDate(date.getDate() + i);
              const isToday = formatDateISO(date) === formatDateISO(new Date());
              return (
                <div key={d} className={`text-center p-2 rounded-lg text-xs font-medium ${isToday ? 'bg-sage-100 text-sage-700' : 'text-muted-foreground'}`}>
                  <div>{d}</div>
                  <div className="text-[10px]">{date.getDate()}</div>
                </div>
              );
            })}
          </div>

          {/* Meal rows */}
          {MEAL_SLOTS.map(slot => (
            <div key={slot} className="grid grid-cols-8 gap-1 mb-1">
              <div className="text-xs font-medium text-muted-foreground capitalize p-2 flex items-center">{slot}</div>
              {Array.from({ length: 7 }, (_, i) => {
                const day = getDay(i);
                const titleKey = `${slot}_recipe_title` as keyof MealDay;
                const cookedKey = `${slot}_cooked` as keyof MealDay;
                const title = day[titleKey] as string | undefined;
                const cooked = day[cookedKey] as boolean | undefined;
                return (
                  <div
                    key={i}
                    className={`min-h-[64px] rounded-lg border-2 border-dashed p-1.5 text-xs cursor-pointer transition-all hover:border-sage-300 ${
                      title ? 'border-sage-200 bg-sage-50' : 'border-gray-200 hover:bg-sage-50/50'
                    }`}
                    onClick={() => !title && setPickSlot({ dayIdx: i, slot })}
                  >
                    {title ? (
                      <div className="space-y-1">
                        <p className={`font-medium leading-tight ${cooked ? 'line-through text-muted-foreground' : 'text-sage-800'}`} style={{ fontSize: '10px' }}>
                          {title}
                        </p>
                        <div className="flex gap-1">
                          <button onClick={e => { e.stopPropagation(); toggleCooked(i, slot); }}
                            className={`text-[9px] px-1 py-0.5 rounded ${cooked ? 'bg-sage-200 text-sage-700' : 'bg-sage-100 text-sage-600 hover:bg-sage-200'}`}>
                            {cooked ? '✓ done' : 'mark done'}
                          </button>
                          <button onClick={e => { e.stopPropagation(); clearSlot(i, slot); }}
                            className="text-[9px] px-1 py-0.5 rounded bg-red-50 text-red-500 hover:bg-red-100">×</button>
                        </div>
                      </div>
                    ) : (
                      <div className="h-full flex items-center justify-center text-gray-300 text-[10px]">+ add</div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Recipe picker dialog */}
      <Dialog open={!!pickSlot} onOpenChange={() => setPickSlot(null)}>
        <DialogContent className="max-w-md max-h-[70vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Pick a Recipe</DialogTitle>
          </DialogHeader>
          {recipes.length === 0 ? (
            <p className="text-sm text-muted-foreground">No saved recipes yet. Generate some with the AI Chef!</p>
          ) : (
            <div className="space-y-2">
              {recipes.map(r => (
                <button key={r.id} onClick={() => assignRecipe(r)}
                  className="w-full text-left p-3 rounded-lg border border-sage-100 hover:bg-sage-50 transition-colors">
                  <div className="font-medium text-sm text-sage-800">{r.title}</div>
                  <div className="text-xs text-muted-foreground capitalize">{r.meal_type}</div>
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

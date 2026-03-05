import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Target, Plus, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { nutrientGoalsApi } from '@/api';
import type { NutrientGoal } from '@/api/types';

const NUTRIENTS = ['Calcium','Iron','Magnesium','Zinc','Potassium','Sodium','Vitamin A','Vitamin B12','Vitamin C','Vitamin D','Vitamin E','Vitamin K','Folate','Omega-3','Fiber','Protein','Carbohydrates','Healthy Fats','Phosphorus','Selenium','Iodine'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const DIETARY_RESTRICTIONS = ['None','Vegan','Vegetarian','Gluten-Free','Dairy-Free','Nut-Free','Low-Sodium','Keto','Paleo'];

const priorityColor: Record<string, string> = {
  Low: 'bg-gray-100 text-gray-600', Medium: 'bg-blue-100 text-blue-700',
  High: 'bg-orange-100 text-orange-700', Critical: 'bg-red-100 text-red-700',
};

interface FormState { nutrient: string; priority: string; bioavailability_focus: boolean; dietary_restriction: string; notes: string; }

const defaultForm: FormState = { nutrient: 'Calcium', priority: 'Medium', bioavailability_focus: true, dietary_restriction: 'None', notes: '' };

export default function NutrientGoals() {
  const qc = useQueryClient();
  const { data: goals = [], isLoading } = useQuery({ queryKey: ['nutrient-goals'], queryFn: nutrientGoalsApi.list });
  const [formOpen, setFormOpen] = useState(false);
  const [editGoal, setEditGoal] = useState<NutrientGoal | null>(null);
  const [form, setForm] = useState<FormState>(defaultForm);

  const createMutation = useMutation({
    mutationFn: nutrientGoalsApi.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['nutrient-goals'] }); setFormOpen(false); },
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: NutrientGoal) => nutrientGoalsApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['nutrient-goals'] }); setEditGoal(null); setFormOpen(false); },
  });
  const deleteMutation = useMutation({
    mutationFn: nutrientGoalsApi.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['nutrient-goals'] }),
  });

  function openEdit(goal: NutrientGoal) {
    setEditGoal(goal);
    setForm({ nutrient: goal.nutrient, priority: goal.priority, bioavailability_focus: goal.bioavailability_focus, dietary_restriction: goal.dietary_restriction || 'None', notes: goal.notes || '' });
    setFormOpen(true);
  }

  function openCreate() {
    setEditGoal(null);
    setForm(defaultForm);
    setFormOpen(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const typedForm = { ...form, priority: form.priority as NutrientGoal['priority'] };
    if (editGoal) updateMutation.mutate({ ...editGoal, ...typedForm });
    else createMutation.mutate(typedForm as Omit<NutrientGoal, 'id'>);
  }

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-sage-800">Nutrient Goals</h1>
          <p className="text-sm text-muted-foreground">Set nutritional targets for AI recipe generation</p>
        </div>
        <Button onClick={openCreate} className="gap-2"><Plus className="w-4 h-4" />Add Goal</Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-16 rounded-xl bg-gray-100 animate-pulse" />)}</div>
      ) : goals.length === 0 ? (
        <div className="text-center py-16">
          <Target className="w-12 h-12 text-sage-300 mx-auto mb-3" />
          <p className="text-muted-foreground">No nutrient goals set. Add goals to personalize your AI recipes.</p>
        </div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence>
            {goals.map(goal => (
              <motion.div key={goal.id} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}
                className="bg-white rounded-xl border border-sage-100 p-4 flex items-start justify-between group">
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sage-800">{goal.nutrient}</span>
                    <Badge className={`text-xs ${priorityColor[goal.priority]}`} variant="outline">{goal.priority}</Badge>
                    {goal.dietary_restriction && goal.dietary_restriction !== 'None' && (
                      <Badge variant="sage" className="text-xs">{goal.dietary_restriction}</Badge>
                    )}
                    {goal.bioavailability_focus && <Badge variant="outline" className="text-xs text-green-700 border-green-200">Bioavailability</Badge>}
                  </div>
                  {goal.notes && <p className="text-xs text-muted-foreground mt-1">{goal.notes}</p>}
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(goal)}><Pencil className="w-3.5 h-3.5" /></Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => deleteMutation.mutate(goal.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <Dialog open={formOpen} onOpenChange={() => { setFormOpen(false); setEditGoal(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editGoal ? 'Edit Goal' : 'Add Nutrient Goal'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1">
              <Label>Nutrient *</Label>
              <Select value={form.nutrient} onValueChange={v => setForm(f => ({ ...f, nutrient: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{NUTRIENTS.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Priority</Label>
              <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{PRIORITIES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Dietary Restriction</Label>
              <Select value={form.dietary_restriction} onValueChange={v => setForm(f => ({ ...f, dietary_restriction: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{DIETARY_RESTRICTIONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Optimize Bioavailability</Label>
                <p className="text-xs text-muted-foreground">Focus on maximally absorbable sources</p>
              </div>
              <Switch checked={form.bioavailability_focus} onCheckedChange={v => setForm(f => ({ ...f, bioavailability_focus: v }))} />
            </div>
            <div className="space-y-1">
              <Label>Notes</Label>
              <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional notes..." rows={2} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { setFormOpen(false); setEditGoal(null); }}>Cancel</Button>
              <Button type="submit">{editGoal ? 'Save Changes' : 'Add Goal'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

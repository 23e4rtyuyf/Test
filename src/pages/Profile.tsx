import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { User, Plus, X, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { profileApi } from '@/api';
import type { UserProfile } from '@/api/types';

const DIET_TYPES = ['omnivore', 'vegetarian', 'vegan', 'pescatarian', 'keto', 'paleo', 'mediterranean'];
const RELIGIOUS_DIETS = ['none', 'halal', 'kosher', 'hindu_vegetarian', 'jain'];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'INR', 'BRL'];

function TagInput({ label, values, onChange }: { label: string; values: string[]; onChange: (v: string[]) => void }) {
  const [input, setInput] = useState('');
  function add() {
    const v = input.trim();
    if (v && !values.includes(v)) { onChange([...values, v]); setInput(''); }
  }
  return (
    <div className="space-y-1">
      <Label>{label}</Label>
      <div className="flex gap-2">
        <Input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} placeholder={`Add ${label.toLowerCase()}...`} className="flex-1" />
        <Button type="button" size="sm" variant="outline" onClick={add}><Plus className="w-4 h-4" /></Button>
      </div>
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-1">
          {values.map(v => (
            <Badge key={v} variant="secondary" className="gap-1">
              {v}
              <button onClick={() => onChange(values.filter(x => x !== v))} className="hover:text-destructive"><X className="w-3 h-3" /></button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Profile() {
  const qc = useQueryClient();
  const { data: profile } = useQuery({ queryKey: ['profile'], queryFn: profileApi.get });
  const [form, setForm] = useState<UserProfile>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (profile) setForm(profile);
  }, [profile]);

  const updateMutation = useMutation({
    mutationFn: profileApi.update,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['profile'] }); setSaved(true); setTimeout(() => setSaved(false), 2000); },
  });

  function set<K extends keyof UserProfile>(k: K, v: UserProfile[K]) {
    setForm(f => ({ ...f, [k]: v }));
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-sage-800 flex items-center gap-2"><User className="w-6 h-6" />Profile</h1>
          <p className="text-sm text-muted-foreground">Your preferences power AI recipe generation</p>
        </div>
        <Button onClick={() => updateMutation.mutate(form)} disabled={updateMutation.isPending} className="gap-2">
          <Save className="w-4 h-4" />
          {saved ? 'Saved!' : updateMutation.isPending ? 'Saving...' : 'Save'}
        </Button>
      </div>

      <div className="bg-white rounded-xl border border-sage-100 p-5 space-y-4">
        <h2 className="font-semibold text-sage-700">Diet Preferences</h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label>Diet Type</Label>
            <Select value={form.diet_type || 'omnivore'} onValueChange={v => set('diet_type', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{DIET_TYPES.map(d => <SelectItem key={d} value={d} className="capitalize">{d}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>Religious Diet</Label>
            <Select value={form.religious_diet || 'none'} onValueChange={v => set('religious_diet', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{RELIGIOUS_DIETS.map(r => <SelectItem key={r} value={r} className="capitalize">{r.replace('_', ' ')}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <TagInput label="Allergies" values={form.allergies || []} onChange={v => set('allergies', v)} />
        <TagInput label="Intolerances" values={form.intolerances || []} onChange={v => set('intolerances', v)} />
        <TagInput label="Disliked Ingredients" values={form.disliked_ingredients || []} onChange={v => set('disliked_ingredients', v)} />
      </div>

      <div className="bg-white rounded-xl border border-sage-100 p-5 space-y-4">
        <h2 className="font-semibold text-sage-700">Daily Macro Goals</h2>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: 'Calories (kcal)', key: 'calorie_goal', placeholder: '2000' },
            { label: 'Protein (g)', key: 'protein_goal_g', placeholder: '150' },
            { label: 'Carbs (g)', key: 'carbs_goal_g', placeholder: '250' },
            { label: 'Fat (g)', key: 'fat_goal_g', placeholder: '65' },
          ].map(({ label, key, placeholder }) => (
            <div key={key} className="space-y-1">
              <Label>{label}</Label>
              <Input type="number" placeholder={placeholder} value={(form as any)[key] || ''} onChange={e => set(key as any, parseFloat(e.target.value) || undefined)} />
            </div>
          ))}
        </div>
        <div className="space-y-1">
          <Label>Meals per Day</Label>
          <Input type="number" min={1} max={8} value={form.meals_per_day || 3} onChange={e => set('meals_per_day', parseInt(e.target.value))} className="w-24" />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-sage-100 p-5 space-y-4">
        <h2 className="font-semibold text-sage-700">Budget & Location</h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label>Country</Label>
            <Input placeholder="e.g. United States" value={form.country || ''} onChange={e => set('country', e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label>Currency</Label>
            <Select value={form.currency || 'USD'} onValueChange={v => set('currency', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{CURRENCIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="col-span-2 space-y-1">
            <Label>Weekly Grocery Budget ({form.currency || 'USD'})</Label>
            <Input type="number" placeholder="e.g. 150" value={form.weekly_budget || ''} onChange={e => set('weekly_budget', parseFloat(e.target.value) || undefined)} />
          </div>
        </div>
      </div>
    </div>
  );
}

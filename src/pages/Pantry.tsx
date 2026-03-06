import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Pencil, Trash2, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import PantryItemForm from '@/components/pantry/PantryItemForm';
import ExpiryBanner from '@/components/pantry/ExpiryBanner';
import AISuggestionsPanel from '@/components/pantry/AISuggestionsPanel';
import { pantryApi } from '@/api';
import type { PantryItem } from '@/api/types';
import { daysUntil } from '@/lib/utils';

const CATEGORIES = ['All', 'Proteins', 'Dairy', 'Vegetables', 'Fruits', 'Grains', 'Legumes', 'Nuts & Seeds', 'Oils & Fats', 'Spices & Herbs', 'Condiments', 'Baking', 'Other'];

const categoryColor: Record<string, string> = {
  Proteins: 'bg-red-100 text-red-700', Dairy: 'bg-blue-100 text-blue-700',
  Vegetables: 'bg-green-100 text-green-700', Fruits: 'bg-orange-100 text-orange-700',
  Grains: 'bg-yellow-100 text-yellow-700', Legumes: 'bg-amber-100 text-amber-700',
  'Nuts & Seeds': 'bg-stone-100 text-stone-700', 'Oils & Fats': 'bg-lime-100 text-lime-700',
  'Spices & Herbs': 'bg-purple-100 text-purple-700', Condiments: 'bg-pink-100 text-pink-700',
  Baking: 'bg-rose-100 text-rose-700', Other: 'bg-gray-100 text-gray-600',
};

export default function Pantry() {
  const qc = useQueryClient();
  const { data: items = [], isLoading } = useQuery({ queryKey: ['pantry'], queryFn: pantryApi.list });
  const [formOpen, setFormOpen] = useState(false);
  const [editItem, setEditItem] = useState<PantryItem | null>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const createMutation = useMutation({
    mutationFn: pantryApi.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['pantry'] }); setFormOpen(false); },
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: PantryItem) => pantryApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['pantry'] }); setEditItem(null); setFormOpen(false); },
  });
  const deleteMutation = useMutation({
    mutationFn: pantryApi.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pantry'] }),
  });

  const filtered = items.filter(i => {
    const matchSearch = i.name.toLowerCase().includes(search.toLowerCase());
    const matchCat = category === 'All' || i.category === category;
    return matchSearch && matchCat;
  });

  function handleSave(data: Omit<PantryItem, 'id' | 'created_at'>) {
    if (editItem) updateMutation.mutate({ ...editItem, ...data });
    else createMutation.mutate(data);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-sage-800">Pantry</h1>
          <p className="text-sm text-muted-foreground">{items.length} item{items.length !== 1 ? 's' : ''} tracked</p>
        </div>
        <Button onClick={() => { setEditItem(null); setFormOpen(true); }} className="gap-2">
          <Plus className="w-4 h-4" /> Add Item
        </Button>
      </div>

      <ExpiryBanner items={items} />

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[160px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search pantry..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <Package className="w-12 h-12 text-sage-300 mx-auto mb-3" />
          <p className="text-muted-foreground">{items.length === 0 ? 'Your pantry is empty. Add your first item!' : 'No items match your search.'}</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence>
            {filtered.map(item => {
              const days = item.expiration_date ? daysUntil(item.expiration_date) : null;
              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-white rounded-xl border border-sage-100 p-4 hover:shadow-sm transition-shadow group"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sage-800 truncate">{item.name}</span>
                        <span className={`text-xs px-1.5 py-0.5 rounded-full ${categoryColor[item.category] || categoryColor.Other}`}>
                          {item.category}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {item.quantity} {item.unit}
                      </p>
                      {days !== null && (
                        <p className={`text-xs mt-1 font-medium ${days <= 0 ? 'text-red-600' : days <= 3 ? 'text-warm-600' : 'text-muted-foreground'}`}>
                          {days <= 0 ? 'Expired' : days <= 3 ? `Expires in ${days}d` : `Exp: ${item.expiration_date}`}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => { setEditItem(item); setFormOpen(true); }}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => deleteMutation.mutate(item.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <AISuggestionsPanel onAdd={(s) => createMutation.mutate({ name: s.name, category: s.category, quantity: 1, unit: 'pieces' })} />

      <PantryItemForm
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditItem(null); }}
        onSave={handleSave}
        item={editItem}
      />
    </div>
  );
}

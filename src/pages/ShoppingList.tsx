import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingCart, Plus, Trash2, CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { shoppingListsApi } from '@/api';
import type { ShoppingItem, ShoppingList } from '@/api/types';

const CATEGORIES = ['Produce', 'Meat & Seafood', 'Dairy & Eggs', 'Bakery', 'Frozen', 'Canned Goods', 'Dry Goods & Pasta', 'Snacks', 'Beverages', 'Condiments & Sauces', 'Spices', 'Other'];

export default function ShoppingListPage() {
  const qc = useQueryClient();
  const { data: lists = [], isLoading } = useQuery({ queryKey: ['shopping-lists'], queryFn: shoppingListsApi.list });
  const [selectedId, setSelectedId] = useState<string>('');
  const [newItem, setNewItem] = useState({ name: '', amount: '', category: 'Other' });

  const list: ShoppingList | undefined = lists.find(l => l.id === selectedId) || lists[0];

  const updateMutation = useMutation({
    mutationFn: ({ id, items }: { id: string; items: ShoppingItem[] }) =>
      shoppingListsApi.update(id, { ...list!, items }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shopping-lists'] }),
  });

  function toggleItem(itemId: string) {
    if (!list) return;
    const items = list.items.map(i => i.id === itemId ? { ...i, checked: !i.checked } : i);
    updateMutation.mutate({ id: list.id, items });
  }

  function deleteItem(itemId: string) {
    if (!list) return;
    const items = list.items.filter(i => i.id !== itemId);
    updateMutation.mutate({ id: list.id, items });
  }

  function addItem() {
    if (!list || !newItem.name.trim()) return;
    const item: ShoppingItem = {
      id: Math.random().toString(36).slice(2),
      name: newItem.name.trim(),
      amount: newItem.amount,
      category: newItem.category,
      checked: false,
    };
    updateMutation.mutate({ id: list.id, items: [...list.items, item] });
    setNewItem({ name: '', amount: '', category: 'Other' });
  }

  function clearChecked() {
    if (!list) return;
    updateMutation.mutate({ id: list.id, items: list.items.filter(i => !i.checked) });
  }

  const grouped = list?.items.reduce<Record<string, ShoppingItem[]>>((acc, item) => {
    const cat = item.category || 'Other';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {});

  const checkedCount = list?.items.filter(i => i.checked).length ?? 0;
  const totalCount = list?.items.length ?? 0;

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-sage-800">Shopping List</h1>
          {list && <p className="text-sm text-muted-foreground">{checkedCount}/{totalCount} items checked</p>}
        </div>
        {lists.length > 1 && (
          <Select value={selectedId || list?.id} onValueChange={setSelectedId}>
            <SelectTrigger className="w-48"><SelectValue placeholder="Select list" /></SelectTrigger>
            <SelectContent>{lists.map(l => <SelectItem key={l.id} value={l.id}>Week of {l.week_start_date}</SelectItem>)}</SelectContent>
          </Select>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-12 rounded-lg bg-gray-100 animate-pulse" />)}</div>
      ) : !list ? (
        <div className="text-center py-16">
          <ShoppingCart className="w-12 h-12 text-sage-300 mx-auto mb-3" />
          <p className="text-muted-foreground">No shopping list yet. Generate one from the Meal Planner!</p>
        </div>
      ) : (
        <>
          {/* Add item */}
          <div className="bg-white rounded-xl border border-sage-100 p-4 flex gap-2 flex-wrap">
            <Input className="flex-1 min-w-[120px]" placeholder="Item name..." value={newItem.name} onChange={e => setNewItem(n => ({ ...n, name: e.target.value }))}
              onKeyDown={e => e.key === 'Enter' && addItem()} />
            <Input className="w-20" placeholder="Qty" value={newItem.amount} onChange={e => setNewItem(n => ({ ...n, amount: e.target.value }))} />
            <Select value={newItem.category} onValueChange={v => setNewItem(n => ({ ...n, category: v }))}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
            <Button onClick={addItem} className="gap-1"><Plus className="w-4 h-4" />Add</Button>
          </div>

          {/* Progress */}
          {totalCount > 0 && (
            <div className="bg-white rounded-xl border border-sage-100 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">{checkedCount} of {totalCount} items</span>
                {checkedCount > 0 && (
                  <Button size="sm" variant="ghost" className="text-xs gap-1" onClick={clearChecked}>
                    <CheckCheck className="w-3.5 h-3.5" /> Clear checked
                  </Button>
                )}
              </div>
              <div className="h-2 bg-sage-100 rounded-full overflow-hidden">
                <motion.div className="h-full bg-sage-500 rounded-full" animate={{ width: `${totalCount ? (checkedCount / totalCount) * 100 : 0}%` }} />
              </div>
            </div>
          )}

          {/* Grouped items */}
          {grouped && Object.entries(grouped).map(([cat, items]) => (
            <div key={cat} className="bg-white rounded-xl border border-sage-100 p-4">
              <h3 className="font-semibold text-sage-700 text-sm mb-2">{cat}</h3>
              <div className="space-y-2">
                <AnimatePresence>
                  {items.map(item => (
                    <motion.div key={item.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="flex items-center gap-3">
                      <Checkbox checked={item.checked} onCheckedChange={() => toggleItem(item.id)} />
                      <span className={`flex-1 text-sm ${item.checked ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                        {item.name} {item.amount && <span className="text-muted-foreground">({item.amount})</span>}
                      </span>
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => deleteItem(item.id)}>
                        <Trash2 className="w-3.5 h-3.5 text-destructive" />
                      </Button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import type { PantryItem } from '@/api/types';

const UNITS = ['g', 'kg', 'ml', 'L', 'cups', 'tbsp', 'tsp', 'oz', 'lbs', 'pieces', 'cans', 'bunches'];
const CATEGORIES = ['Proteins', 'Dairy', 'Vegetables', 'Fruits', 'Grains', 'Legumes', 'Nuts & Seeds', 'Oils & Fats', 'Spices & Herbs', 'Condiments', 'Baking', 'Spices', 'Produce', 'Beverages', 'Snacks', 'Frozen', 'Canned Goods', 'Other'];
const AISLES = ['Produce', 'Meat & Seafood', 'Dairy & Eggs', 'Bakery', 'Frozen', 'Canned Goods', 'Dry Goods & Pasta', 'Snacks', 'Beverages', 'Condiments & Sauces', 'Spices', 'Other'];

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (data: Omit<PantryItem, 'id' | 'created_at'>) => void;
  item?: PantryItem | null;
}

export default function PantryItemForm({ open, onClose, onSave, item }: Props) {
  const [form, setForm] = useState({
    name: '', quantity: '', unit: 'g', category: 'Other', aisle: '', expiration_date: '', notes: ''
  });

  useEffect(() => {
    if (item) {
      setForm({
        name: item.name, quantity: String(item.quantity), unit: item.unit,
        category: item.category, aisle: item.aisle || '', expiration_date: item.expiration_date || '',
        notes: item.notes || ''
      });
    } else {
      setForm({ name: '', quantity: '', unit: 'g', category: 'Other', aisle: '', expiration_date: '', notes: '' });
    }
  }, [item, open]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSave({
      name: form.name,
      quantity: parseFloat(form.quantity),
      unit: form.unit as PantryItem['unit'],
      category: form.category,
      aisle: form.aisle || undefined,
      expiration_date: form.expiration_date || undefined,
      notes: form.notes || undefined,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{item ? 'Edit Item' : 'Add Pantry Item'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1">
              <Label>Name *</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Chicken Breast" required />
            </div>
            <div className="space-y-1">
              <Label>Quantity *</Label>
              <Input type="number" min="0" step="any" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} placeholder="0" required />
            </div>
            <div className="space-y-1">
              <Label>Unit *</Label>
              <Select value={form.unit} onValueChange={v => setForm(f => ({ ...f, unit: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{UNITS.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Category *</Label>
              <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Aisle</Label>
              <Select value={form.aisle || '_none'} onValueChange={v => setForm(f => ({ ...f, aisle: v === '_none' ? '' : v }))}>
                <SelectTrigger><SelectValue placeholder="Optional" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">None</SelectItem>
                  {AISLES.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Expiration Date</Label>
              <Input type="date" value={form.expiration_date} onChange={e => setForm(f => ({ ...f, expiration_date: e.target.value }))} />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Notes</Label>
              <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional notes..." rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit">{item ? 'Save Changes' : 'Add Item'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, ChevronDown, ChevronUp, Loader2, Utensils } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { aiApi } from '@/api';
import type { PantryItem, ExpirySuggestion } from '@/api/types';
import { daysUntil, formatDate } from '@/lib/utils';

interface Props { items: PantryItem[]; }

export default function ExpiryBanner({ items }: Props) {
  const expiring = items.filter(i => i.expiration_date && daysUntil(i.expiration_date) <= 3);
  const [expanded, setExpanded] = useState(false);
  const [suggestions, setSuggestions] = useState<ExpirySuggestion[]>([]);
  const [loading, setLoading] = useState(false);

  if (!expiring.length) return null;

  async function fetchSuggestions() {
    setLoading(true);
    try {
      const data = await aiApi.expirySuggestions(expiring);
      setSuggestions(data);
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-4 rounded-xl border border-warm-300 bg-warm-50 p-4"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-warm-600 flex-shrink-0" />
          <div>
            <p className="font-medium text-warm-800 text-sm">
              {expiring.length} item{expiring.length > 1 ? 's' : ''} expiring soon
            </p>
            <p className="text-xs text-warm-600">
              {expiring.map(i => `${i.name} (${daysUntil(i.expiration_date!) <= 0 ? 'expired' : `${daysUntil(i.expiration_date!)}d`})`).join(', ')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!suggestions.length && (
            <Button size="sm" variant="warm" onClick={fetchSuggestions} disabled={loading} className="text-xs">
              {loading ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Utensils className="w-3 h-3 mr-1" />}
              {loading ? 'Thinking...' : 'Suggest Recipes'}
            </Button>
          )}
          {suggestions.length > 0 && (
            <Button size="sm" variant="ghost" onClick={() => setExpanded(e => !e)}>
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </Button>
          )}
        </div>
      </div>
      <AnimatePresence>
        {expanded && suggestions.length > 0 && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden mt-3 pt-3 border-t border-warm-200">
            <p className="text-xs font-semibold text-warm-700 mb-2">Use them up with:</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {suggestions.map((s, i) => (
                <div key={i} className="bg-white rounded-lg p-3 border border-warm-200">
                  <p className="font-medium text-sm text-warm-800">{s.title}</p>
                  <p className="text-xs text-warm-600 mt-0.5">{s.description}</p>
                  <p className="text-xs text-sage-600 mt-1">Uses: {s.uses_items.join(', ')}</p>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

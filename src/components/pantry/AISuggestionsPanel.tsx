import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ChevronDown, ChevronUp, Loader2, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { aiApi } from '@/api';
import type { AISuggestion } from '@/api/types';

export default function AISuggestionsPanel() {
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<AISuggestion[]>([]);
  const [loading, setLoading] = useState(false);

  async function fetchSuggestions() {
    setLoading(true);
    try {
      const data = await aiApi.pantrySuggestions();
      setSuggestions(data);
      setOpen(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl border border-sage-200 bg-sage-50">
      <button
        className="w-full flex items-center justify-between p-4 text-left"
        onClick={() => suggestions.length ? setOpen(o => !o) : fetchSuggestions()}
        disabled={loading}
      >
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-sage-600" />
          <span className="font-medium text-sage-800 text-sm">AI Pantry Suggestions</span>
          {suggestions.length > 0 && <Badge variant="sage" className="text-xs">{suggestions.length}</Badge>}
        </div>
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin text-sage-500" />
        ) : open ? (
          <ChevronUp className="w-4 h-4 text-sage-500" />
        ) : (
          <ChevronDown className="w-4 h-4 text-sage-500" />
        )}
      </button>
      <AnimatePresence>
        {open && suggestions.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 border-t border-sage-200 pt-3 grid gap-2">
              {suggestions.map((s, i) => (
                <div key={i} className="flex items-start gap-3 bg-white rounded-lg p-3 border border-sage-100">
                  <ShoppingBag className="w-4 h-4 text-sage-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-sage-800">{s.name}</span>
                      <Badge variant="sage" className="text-xs">{s.category}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{s.reason}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

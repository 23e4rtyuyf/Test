import { Router, Request, Response } from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import db, { parseJsonCols } from '../db';
import {
  buildRecipePrompt,
  buildPitchPrompt,
  buildSuggestionPrompt,
  buildExpiryPrompt,
  PantryItemBrief,
  NutrientGoalBrief,
  UserProfileBrief,
} from '../ai/prompts';

const router = Router();
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? '');

function getProfile(): UserProfileBrief {
  const row: any = db.prepare('SELECT * FROM user_profile WHERE id=1').get();
  if (!row) return {};
  return parseJsonCols(row, ['allergies', 'intolerances', 'disliked_ingredients']);
}

function getPantry(): PantryItemBrief[] {
  return db.prepare('SELECT name, quantity, unit, category, expiration_date FROM pantry_items').all() as PantryItemBrief[];
}

function getGoals(): NutrientGoalBrief[] {
  return (db.prepare('SELECT nutrient, priority, bioavailability_focus, dietary_restriction FROM nutrient_goals').all() as any[])
    .map(g => ({ ...g, bioavailability_focus: Boolean(g.bioavailability_focus) }));
}

async function callGemini(prompt: string): Promise<string> {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
  const result = await model.generateContent(prompt);
  return result.response.text();
}

// POST /api/ai/generate-recipe
router.post('/generate-recipe', async (req: Request, res: Response) => {
  try {
    const [pantry, goals, profile] = await Promise.all([
      Promise.resolve(getPantry()),
      Promise.resolve(getGoals()),
      Promise.resolve(getProfile()),
    ]);

    const prompt = buildRecipePrompt(pantry, goals, profile, req.body);
    const raw = await callGemini(prompt);

    // Extract JSON from response
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return res.json({ recipes: [], rejection_reason: 'Could not parse AI response. Please try again.' });
    }
    const parsed = JSON.parse(jsonMatch[0]);
    res.json(parsed);
  } catch (err: any) {
    console.error('generate-recipe error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ai/generate-pitch
router.post('/generate-pitch', async (req: Request, res: Response) => {
  try {
    const { title, description } = req.body;
    const prompt = buildPitchPrompt(title, description);
    const text = await callGemini(prompt);
    res.json({ pitch: text.trim() });
  } catch (err: any) {
    console.error('generate-pitch error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ai/pantry-suggestions
router.post('/pantry-suggestions', async (req: Request, res: Response) => {
  try {
    const [pantry, profile, goals] = await Promise.all([
      Promise.resolve(getPantry()),
      Promise.resolve(getProfile()),
      Promise.resolve(getGoals()),
    ]);
    const prompt = buildSuggestionPrompt(pantry, profile, goals);
    const raw = await callGemini(prompt);
    const jsonMatch = raw.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return res.json([]);
    res.json(JSON.parse(jsonMatch[0]));
  } catch (err: any) {
    console.error('pantry-suggestions error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/ai/expiry-suggestions
router.post('/expiry-suggestions', async (req: Request, res: Response) => {
  try {
    const { items } = req.body; // array of expiring PantryItemBrief
    if (!items?.length) return res.json([]);
    const prompt = buildExpiryPrompt(items);
    const raw = await callGemini(prompt);
    const jsonMatch = raw.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return res.json([]);
    res.json(JSON.parse(jsonMatch[0]));
  } catch (err: any) {
    console.error('expiry-suggestions error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

export default router;

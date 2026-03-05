import { Router, Request, Response } from 'express';
import db, { parseJsonCols, stringifyJsonCols } from '../db';

const router = Router();
const JSON_COLS = ['diet_tags', 'ingredients', 'instructions', 'nutrition_highlights', 'tags'];

function parseRow(r: any) {
  return parseJsonCols(r, JSON_COLS);
}

router.get('/', (_req: Request, res: Response) => {
  const rows = db.prepare('SELECT * FROM saved_recipes ORDER BY created_at DESC').all();
  res.json(rows.map(parseRow));
});

router.get('/:id', (req: Request, res: Response) => {
  const row = db.prepare('SELECT * FROM saved_recipes WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(parseRow(row));
});

router.post('/', (req: Request, res: Response) => {
  const id = Buffer.from(Math.random().toString()).toString('hex').slice(0, 16);
  const data = stringifyJsonCols(req.body, JSON_COLS);
  const { title, description, meal_type, diet_tags, ingredients, instructions,
    prep_time_minutes, cook_time_minutes, servings, calories_per_serving,
    protein_g, carbs_g, fat_g, is_ai_generated, cuisine, is_private,
    nutrition_highlights, tags } = data;
  if (!title || !meal_type) return res.status(400).json({ error: 'title and meal_type required' });
  db.prepare(`
    INSERT INTO saved_recipes (id, title, description, meal_type, diet_tags, ingredients, instructions,
      prep_time_minutes, cook_time_minutes, servings, calories_per_serving, protein_g, carbs_g, fat_g,
      is_ai_generated, cuisine, is_private, nutrition_highlights, tags)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `).run(id, title, description || null, meal_type,
    diet_tags || '[]', ingredients || '[]', instructions || '[]',
    prep_time_minutes || null, cook_time_minutes || null, servings || null,
    calories_per_serving || null, protein_g || null, carbs_g || null, fat_g || null,
    is_ai_generated ? 1 : 0, cuisine || null, is_private ? 1 : 0,
    nutrition_highlights || '[]', tags || '[]');
  const row = db.prepare('SELECT * FROM saved_recipes WHERE id = ?').get(id);
  res.status(201).json(parseRow(row));
});

router.put('/:id', (req: Request, res: Response) => {
  const data = stringifyJsonCols(req.body, JSON_COLS);
  db.prepare(`
    UPDATE saved_recipes SET title=?,description=?,meal_type=?,diet_tags=?,ingredients=?,instructions=?,
      prep_time_minutes=?,cook_time_minutes=?,servings=?,calories_per_serving=?,protein_g=?,carbs_g=?,fat_g=?,
      is_ai_generated=?,cuisine=?,is_private=?,nutrition_highlights=?,tags=?
    WHERE id=?
  `).run(data.title, data.description || null, data.meal_type,
    data.diet_tags || '[]', data.ingredients || '[]', data.instructions || '[]',
    data.prep_time_minutes || null, data.cook_time_minutes || null, data.servings || null,
    data.calories_per_serving || null, data.protein_g || null, data.carbs_g || null, data.fat_g || null,
    data.is_ai_generated ? 1 : 0, data.cuisine || null, data.is_private ? 1 : 0,
    data.nutrition_highlights || '[]', data.tags || '[]', req.params.id);
  const row = db.prepare('SELECT * FROM saved_recipes WHERE id = ?').get(req.params.id);
  res.json(parseRow(row));
});

router.delete('/:id', (req: Request, res: Response) => {
  db.prepare('DELETE FROM saved_recipes WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// Reviews
router.post('/:id/reviews', (req: Request, res: Response) => {
  const { rating, comment, reviewer_name } = req.body;
  if (!rating) return res.status(400).json({ error: 'rating required' });
  const reviewId = Buffer.from(Math.random().toString()).toString('hex').slice(0, 16);
  db.prepare('INSERT INTO recipe_reviews (id, recipe_id, rating, comment, reviewer_name) VALUES (?,?,?,?,?)').run(
    reviewId, req.params.id, rating, comment || null, reviewer_name || 'Anonymous'
  );
  // update cached average
  const stats: any = db.prepare('SELECT AVG(rating) as avg, COUNT(*) as cnt FROM recipe_reviews WHERE recipe_id=?').get(req.params.id);
  db.prepare('UPDATE saved_recipes SET average_rating=?, rating_count=? WHERE id=?').run(
    Math.round(stats.avg * 10) / 10, stats.cnt, req.params.id
  );
  res.status(201).json({ id: reviewId, recipe_id: req.params.id, rating, comment, reviewer_name });
});

router.get('/:id/reviews', (req: Request, res: Response) => {
  const rows = db.prepare('SELECT * FROM recipe_reviews WHERE recipe_id=? ORDER BY created_at DESC').all(req.params.id);
  res.json(rows);
});

export default router;

import { Router, Request, Response } from 'express';
import db, { parseJsonCols, stringifyJsonCols } from '../db';

const router = Router();
const JSON_COLS = ['allergies', 'intolerances', 'disliked_ingredients'];

function parseRow(r: any) { return r ? parseJsonCols(r, JSON_COLS) : r; }

router.get('/', (_req: Request, res: Response) => {
  const row = db.prepare('SELECT * FROM user_profile WHERE id = 1').get();
  res.json(parseRow(row));
});

router.put('/', (req: Request, res: Response) => {
  const data = stringifyJsonCols(req.body, JSON_COLS);
  db.prepare(`
    UPDATE user_profile SET
      diet_type=?, religious_diet=?, allergies=?, intolerances=?, disliked_ingredients=?,
      calorie_goal=?, protein_goal_g=?, carbs_goal_g=?, fat_goal_g=?,
      meals_per_day=?, country=?, currency=?, weekly_budget=?, updated_at=datetime('now')
    WHERE id=1
  `).run(
    data.diet_type || 'omnivore', data.religious_diet || 'none',
    data.allergies || '[]', data.intolerances || '[]', data.disliked_ingredients || '[]',
    data.calorie_goal || null, data.protein_goal_g || null, data.carbs_goal_g || null, data.fat_goal_g || null,
    data.meals_per_day || 3, data.country || null, data.currency || 'USD', data.weekly_budget || null
  );
  const row = db.prepare('SELECT * FROM user_profile WHERE id = 1').get();
  res.json(parseRow(row));
});

export default router;

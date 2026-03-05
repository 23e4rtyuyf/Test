import { Router, Request, Response } from 'express';
import db, { parseJsonCols } from '../db';

const router = Router();
function parseRow(r: any) { return r ? parseJsonCols(r, ['items']) : r; }

router.get('/', (_req: Request, res: Response) => {
  const rows = db.prepare('SELECT * FROM shopping_lists ORDER BY week_start_date DESC').all();
  res.json(rows.map(parseRow));
});

router.get('/:id', (req: Request, res: Response) => {
  const row = db.prepare('SELECT * FROM shopping_lists WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(parseRow(row));
});

router.post('/', (req: Request, res: Response) => {
  const { week_start_date, items = [], meal_plan_id } = req.body;
  if (!week_start_date) return res.status(400).json({ error: 'week_start_date required' });
  const id = Buffer.from(Math.random().toString()).toString('hex').slice(0, 16);
  db.prepare('INSERT INTO shopping_lists (id, week_start_date, items, meal_plan_id) VALUES (?,?,?,?)').run(
    id, week_start_date, JSON.stringify(items), meal_plan_id || null
  );
  const row = db.prepare('SELECT * FROM shopping_lists WHERE id = ?').get(id);
  res.status(201).json(parseRow(row));
});

router.put('/:id', (req: Request, res: Response) => {
  const { week_start_date, items, meal_plan_id } = req.body;
  db.prepare(`UPDATE shopping_lists SET week_start_date=?,items=?,meal_plan_id=?,updated_at=datetime('now') WHERE id=?`).run(
    week_start_date, JSON.stringify(items || []), meal_plan_id || null, req.params.id
  );
  const row = db.prepare('SELECT * FROM shopping_lists WHERE id = ?').get(req.params.id);
  res.json(parseRow(row));
});

router.delete('/:id', (req: Request, res: Response) => {
  db.prepare('DELETE FROM shopping_lists WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;

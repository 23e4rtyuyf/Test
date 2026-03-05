import { Router, Request, Response } from 'express';
import db, { parseJsonCols, stringifyJsonCols } from '../db';

const router = Router();

function parseRow(r: any) { return r ? parseJsonCols(r, ['days']) : r; }

router.get('/', (_req: Request, res: Response) => {
  const rows = db.prepare('SELECT * FROM meal_plans ORDER BY week_start_date DESC').all();
  res.json(rows.map(parseRow));
});

router.get('/:id', (req: Request, res: Response) => {
  const row = db.prepare('SELECT * FROM meal_plans WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(parseRow(row));
});

router.get('/week/:date', (req: Request, res: Response) => {
  const row = db.prepare('SELECT * FROM meal_plans WHERE week_start_date = ?').get(req.params.date);
  res.json(row ? parseRow(row) : null);
});

router.post('/', (req: Request, res: Response) => {
  const { week_start_date, days = [], notes } = req.body;
  if (!week_start_date) return res.status(400).json({ error: 'week_start_date required' });
  const id = Buffer.from(Math.random().toString()).toString('hex').slice(0, 16);
  db.prepare('INSERT OR REPLACE INTO meal_plans (id, week_start_date, days, notes) VALUES (?,?,?,?)').run(
    id, week_start_date, JSON.stringify(days), notes || null
  );
  const row = db.prepare('SELECT * FROM meal_plans WHERE id = ?').get(id);
  res.status(201).json(parseRow(row));
});

router.put('/:id', (req: Request, res: Response) => {
  const { week_start_date, days, notes } = req.body;
  db.prepare(`UPDATE meal_plans SET week_start_date=?,days=?,notes=?,updated_at=datetime('now') WHERE id=?`).run(
    week_start_date, JSON.stringify(days || []), notes || null, req.params.id
  );
  const row = db.prepare('SELECT * FROM meal_plans WHERE id = ?').get(req.params.id);
  res.json(parseRow(row));
});

router.delete('/:id', (req: Request, res: Response) => {
  db.prepare('DELETE FROM meal_plans WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;

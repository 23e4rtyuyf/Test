import { Router, Request, Response } from 'express';
import db, { parseJsonCols, stringifyJsonCols } from '../db';

const router = Router();
const JSON_COLS: string[] = [];

router.get('/', (_req: Request, res: Response) => {
  const rows = db.prepare('SELECT * FROM pantry_items ORDER BY category, name').all();
  res.json(rows);
});

router.post('/', (req: Request, res: Response) => {
  const { name, quantity, unit, category, aisle, expiration_date, notes } = req.body;
  if (!name || quantity === undefined || !unit || !category) {
    return res.status(400).json({ error: 'name, quantity, unit, category required' });
  }
  const id = Buffer.from(Math.random().toString()).toString('hex').slice(0, 16);
  db.prepare(`
    INSERT INTO pantry_items (id, name, quantity, unit, category, aisle, expiration_date, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, name, quantity, unit, category, aisle || null, expiration_date || null, notes || null);
  const row = db.prepare('SELECT * FROM pantry_items WHERE id = ?').get(id);
  res.status(201).json(row);
});

router.put('/:id', (req: Request, res: Response) => {
  const { name, quantity, unit, category, aisle, expiration_date, notes } = req.body;
  db.prepare(`
    UPDATE pantry_items
    SET name=?, quantity=?, unit=?, category=?, aisle=?, expiration_date=?, notes=?, updated_at=datetime('now')
    WHERE id=?
  `).run(name, quantity, unit, category, aisle || null, expiration_date || null, notes || null, req.params.id);
  const row = db.prepare('SELECT * FROM pantry_items WHERE id = ?').get(req.params.id);
  res.json(row);
});

router.delete('/:id', (req: Request, res: Response) => {
  db.prepare('DELETE FROM pantry_items WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;

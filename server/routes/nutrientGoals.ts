import { Router, Request, Response } from 'express';
import db from '../db';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  const rows = db.prepare('SELECT * FROM nutrient_goals ORDER BY priority DESC, nutrient').all();
  res.json(rows.map((r: any) => ({ ...r, bioavailability_focus: Boolean(r.bioavailability_focus) })));
});

router.post('/', (req: Request, res: Response) => {
  const { nutrient, priority = 'Medium', bioavailability_focus = true, dietary_restriction = 'None', notes } = req.body;
  if (!nutrient) return res.status(400).json({ error: 'nutrient required' });
  const id = Buffer.from(Math.random().toString()).toString('hex').slice(0, 16);
  db.prepare(`
    INSERT INTO nutrient_goals (id, nutrient, priority, bioavailability_focus, dietary_restriction, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, nutrient, priority, bioavailability_focus ? 1 : 0, dietary_restriction, notes || null);
  const row: any = db.prepare('SELECT * FROM nutrient_goals WHERE id = ?').get(id);
  res.status(201).json({ ...row, bioavailability_focus: Boolean(row.bioavailability_focus) });
});

router.put('/:id', (req: Request, res: Response) => {
  const { nutrient, priority, bioavailability_focus, dietary_restriction, notes } = req.body;
  db.prepare(`
    UPDATE nutrient_goals SET nutrient=?, priority=?, bioavailability_focus=?, dietary_restriction=?, notes=? WHERE id=?
  `).run(nutrient, priority, bioavailability_focus ? 1 : 0, dietary_restriction, notes || null, req.params.id);
  const row: any = db.prepare('SELECT * FROM nutrient_goals WHERE id = ?').get(req.params.id);
  res.json({ ...row, bioavailability_focus: Boolean(row.bioavailability_focus) });
});

router.delete('/:id', (req: Request, res: Response) => {
  db.prepare('DELETE FROM nutrient_goals WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;

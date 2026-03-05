import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import pantryRouter from './routes/pantry';
import nutrientGoalsRouter from './routes/nutrientGoals';
import recipesRouter from './routes/recipes';
import mealPlanRouter from './routes/mealPlan';
import shoppingListRouter from './routes/shoppingList';
import profileRouter from './routes/profile';
import aiRouter from './routes/ai';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use('/api/pantry', pantryRouter);
app.use('/api/nutrient-goals', nutrientGoalsRouter);
app.use('/api/recipes', recipesRouter);
app.use('/api/meal-plans', mealPlanRouter);
app.use('/api/shopping-lists', shoppingListRouter);
app.use('/api/profile', profileRouter);
app.use('/api/ai', aiRouter);

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => {
  console.log(`NourishPlan server running on http://localhost:${PORT}`);
});

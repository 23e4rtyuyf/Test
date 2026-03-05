import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Pantry from './pages/Pantry';
import Recipes from './pages/Recipes';
import RecipeGenerator from './pages/RecipeGenerator';
import MealPlanner from './pages/MealPlanner';
import ShoppingList from './pages/ShoppingList';
import NutrientGoals from './pages/NutrientGoals';
import Profile from './pages/Profile';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/pantry" replace />} />
          <Route path="pantry" element={<Pantry />} />
          <Route path="recipes" element={<Recipes />} />
          <Route path="generator" element={<RecipeGenerator />} />
          <Route path="meal-planner" element={<MealPlanner />} />
          <Route path="shopping-list" element={<ShoppingList />} />
          <Route path="nutrient-goals" element={<NutrientGoals />} />
          <Route path="profile" element={<Profile />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.join(__dirname, '..', 'nourishplan.db');
const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS pantry_items (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
    name TEXT NOT NULL,
    quantity REAL NOT NULL,
    unit TEXT NOT NULL,
    category TEXT NOT NULL,
    aisle TEXT,
    expiration_date TEXT,
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS nutrient_goals (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
    nutrient TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'Medium',
    bioavailability_focus INTEGER NOT NULL DEFAULT 1,
    dietary_restriction TEXT DEFAULT 'None',
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS saved_recipes (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
    title TEXT NOT NULL,
    description TEXT,
    meal_type TEXT NOT NULL,
    diet_tags TEXT DEFAULT '[]',
    ingredients TEXT DEFAULT '[]',
    instructions TEXT DEFAULT '[]',
    prep_time_minutes REAL,
    cook_time_minutes REAL,
    servings REAL,
    calories_per_serving REAL,
    protein_g REAL,
    carbs_g REAL,
    fat_g REAL,
    is_ai_generated INTEGER DEFAULT 0,
    cuisine TEXT,
    is_private INTEGER DEFAULT 0,
    average_rating REAL,
    rating_count REAL DEFAULT 0,
    nutrition_highlights TEXT DEFAULT '[]',
    tags TEXT DEFAULT '[]',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS meal_plans (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
    week_start_date TEXT NOT NULL UNIQUE,
    days TEXT DEFAULT '[]',
    notes TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS shopping_lists (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
    week_start_date TEXT NOT NULL,
    items TEXT DEFAULT '[]',
    meal_plan_id TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS user_profile (
    id INTEGER PRIMARY KEY DEFAULT 1,
    diet_type TEXT DEFAULT 'omnivore',
    religious_diet TEXT DEFAULT 'none',
    allergies TEXT DEFAULT '[]',
    intolerances TEXT DEFAULT '[]',
    disliked_ingredients TEXT DEFAULT '[]',
    calorie_goal REAL,
    protein_goal_g REAL,
    carbs_goal_g REAL,
    fat_goal_g REAL,
    meals_per_day REAL DEFAULT 3,
    country TEXT,
    currency TEXT DEFAULT 'USD',
    weekly_budget REAL,
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS recipe_reviews (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
    recipe_id TEXT NOT NULL,
    rating REAL NOT NULL,
    comment TEXT,
    reviewer_name TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  INSERT OR IGNORE INTO user_profile (id) VALUES (1);
`);

export function parseJsonCols<T extends Record<string, unknown>>(row: T, cols: string[]): T {
  if (!row) return row;
  const out = { ...row };
  for (const col of cols) {
    if (typeof out[col] === 'string') {
      try { (out as Record<string, unknown>)[col] = JSON.parse(out[col] as string); } catch { /* keep raw */ }
    }
  }
  return out;
}

export function stringifyJsonCols<T extends Record<string, unknown>>(obj: T, cols: string[]): T {
  const out = { ...obj };
  for (const col of cols) {
    if (out[col] !== undefined && typeof out[col] !== 'string') {
      (out as Record<string, unknown>)[col] = JSON.stringify(out[col]);
    }
  }
  return out;
}

export default db;

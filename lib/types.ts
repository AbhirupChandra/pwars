// Shared TypeScript types — the single source of truth for the API contract.
// Mirrors the LOCKED contract in CLAUDE.md (POST /api/meal-plan).
// Read by all agents; AGENT-API serialises to this shape, AGENT-UI renders it.

/** A single meal (breakfast / lunch / dinner). */
export interface Meal {
  name: string;
  prepSteps: string[];
  estimatedCost: number;
}

/** The three meals that make up a day's plan. */
export interface MealPlan {
  breakfast: Meal;
  lunch: Meal;
  dinner: Meal;
}

/** One consolidated grocery line item. */
export interface GroceryItem {
  item: string;
  quantity: string;
  estimatedCost: number;
}

/** A suggested swap for an expensive or unavailable ingredient. */
export interface Substitution {
  original: string;
  substitute: string;
  reason: string;
}

/** Budget feasibility result for the whole plan. */
export interface BudgetSummary {
  totalEstimatedCost: number;
  isWithinBudget: boolean;
  /** Amount over budget in ₹, or null when within budget. */
  overBy: number | null;
  savingTips: string[];
}

/** The full payload returned inside { data, error }. */
export interface MealPlanData {
  mealPlan: MealPlan;
  groceryList: GroceryItem[];
  substitutions: Substitution[];
  budgetSummary: BudgetSummary;
}

/** Every API response wraps in { data, error } — never a naked payload. */
export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
}

export type MealPlanResponse = ApiResponse<MealPlanData>;

/** Request body for POST /api/meal-plan. */
export interface MealPlanRequest {
  dayDescription: string;
  budget: number;
  /** Optional dietary preference. */
  preferences?: DietaryPreference | "";
}

export type DietaryPreference = "veg" | "non-veg" | "vegan";

/** The three meal keys, in display order. Handy for mapping in the UI. */
export const MEAL_KEYS = ["breakfast", "lunch", "dinner"] as const;
export type MealKey = (typeof MEAL_KEYS)[number];

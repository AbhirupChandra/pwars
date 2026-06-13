// Mock meal-plan generator for UI development, before AGENT-API's /api/meal-plan
// is live. The plan is fixed (~₹250 total) but the budget verdict is computed
// from the user's actual budget — so the SAME mock demonstrates both happy
// paths: enter ≥₹250 → within budget, enter <₹250 → over budget + substitutions.

import type { MealPlanData, MealPlanRequest } from "./types";

export function buildMockMealPlan(req: MealPlanRequest): MealPlanData {
  const mealPlan: MealPlanData["mealPlan"] = {
    breakfast: {
      name: "Poha with peanuts & chai",
      prepSteps: [
        "Rinse 1 cup poha and drain.",
        "Temper mustard seeds, curry leaves, onion and peanuts in oil.",
        "Add poha, turmeric and salt; toss for 3–4 minutes.",
        "Finish with lemon and coriander. Brew chai alongside.",
      ],
      estimatedCost: 35,
    },
    lunch: {
      name: "Toor dal, jeera rice & aloo-matar sabzi",
      prepSteps: [
        "Pressure-cook toor dal with turmeric and salt.",
        "Cook rice with cumin tempering.",
        "Sauté potatoes and peas with onion-tomato masala.",
        "Temper the dal with ghee, garlic and red chilli.",
      ],
      estimatedCost: 110,
    },
    dinner: {
      name: "Light vegetable khichdi with curd",
      prepSteps: [
        "Wash rice and moong dal together.",
        "Pressure-cook with chopped veg, turmeric and salt.",
        "Add a ghee-cumin tempering before serving.",
        "Serve warm with a bowl of curd.",
      ],
      estimatedCost: 70,
    },
  };

  const groceryList: MealPlanData["groceryList"] = [
    { item: "Rice", quantity: "500 g", estimatedCost: 30 },
    { item: "Toor dal", quantity: "250 g", estimatedCost: 40 },
    { item: "Poha", quantity: "250 g", estimatedCost: 20 },
    { item: "Onions", quantity: "500 g", estimatedCost: 20 },
    { item: "Tomatoes", quantity: "500 g", estimatedCost: 25 },
    { item: "Potatoes", quantity: "500 g", estimatedCost: 20 },
    { item: "Green peas (frozen)", quantity: "200 g", estimatedCost: 40 },
    { item: "Cooking oil", quantity: "100 ml", estimatedCost: 20 },
    { item: "Curd", quantity: "200 g", estimatedCost: 20 },
    { item: "Spices, salt & chai", quantity: "1 portion", estimatedCost: 15 },
  ];

  const totalEstimatedCost = groceryList.reduce(
    (sum, g) => sum + g.estimatedCost,
    0,
  );
  const isWithinBudget = totalEstimatedCost <= req.budget;
  const overBy = isWithinBudget ? null : totalEstimatedCost - req.budget;

  return {
    mealPlan,
    groceryList,
    substitutions: [
      {
        original: "Toor dal",
        substitute: "Moong dal",
        reason: "Cheaper per kg, cooks faster, and lighter for dinner.",
      },
      {
        original: "Green peas (frozen)",
        substitute: "Seasonal local vegetable",
        reason: "Fresh seasonal veg is usually 30–40% cheaper than frozen.",
      },
    ],
    budgetSummary: {
      totalEstimatedCost,
      isWithinBudget,
      overBy,
      savingTips: [
        "Buy rice and dal in bulk to cut the per-meal cost.",
        "Use one onion-tomato base across lunch and dinner.",
        "Swap out-of-season vegetables for whatever is cheapest today.",
      ],
    },
  };
}

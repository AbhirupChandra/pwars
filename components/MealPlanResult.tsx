import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/format";
import { MEAL_KEYS, type Meal, type MealPlan } from "@/lib/types";

const MEAL_LABELS: Record<(typeof MEAL_KEYS)[number], string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
};

interface MealPlanResultProps {
  mealPlan: MealPlan;
}

/** Renders the three meal cards: name, prep steps, and a cost badge. */
export function MealPlanResult({ mealPlan }: MealPlanResultProps) {
  return (
    <section aria-labelledby="meal-plan-heading" className="space-y-4">
      <h2 id="meal-plan-heading" className="text-lg font-semibold">
        Your meal plan
      </h2>
      <div className="grid gap-4 md:grid-cols-3">
        {MEAL_KEYS.map((key) => (
          <MealCard key={key} label={MEAL_LABELS[key]} meal={mealPlan[key]} />
        ))}
      </div>
    </section>
  );
}

function MealCard({ label, meal }: { label: string; meal: Meal }) {
  return (
    <Card className="h-full">
      <CardHeader className="gap-1">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        <CardTitle className="text-base">{meal.name}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
          {meal.prepSteps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
        <Badge variant="secondary">{formatINR(meal.estimatedCost)}</Badge>
      </CardContent>
    </Card>
  );
}

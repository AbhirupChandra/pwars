import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const MEAL_LABELS = ["Breakfast", "Lunch", "Dinner"] as const;

/** Streaming placeholder shown while the meal plan is being generated. */
export function LoadingState() {
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Cooking up your personalised plan…
      </p>

      <div className="grid gap-4 md:grid-cols-3">
        {MEAL_LABELS.map((label) => (
          <Card key={label}>
            <CardHeader className="gap-2">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {label}
              </span>
              <Skeleton className="h-5 w-3/4" />
            </CardHeader>
            <CardContent className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="mt-3 h-6 w-20" />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Grocery + budget placeholders */}
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-4 w-full" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

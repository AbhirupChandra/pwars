import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/format";
import type {
  BudgetSummary as BudgetSummaryType,
  Substitution,
} from "@/lib/types";

interface BudgetSummaryProps {
  budgetSummary: BudgetSummaryType;
  substitutions: Substitution[];
  /** The user's daily budget, shown alongside the total. */
  budget: number;
}

/** Budget verdict: within/over badge, over-by amount, substitutions, saving tips. */
export function BudgetSummary({
  budgetSummary,
  substitutions,
  budget,
}: BudgetSummaryProps) {
  const { totalEstimatedCost, isWithinBudget, overBy, savingTips } =
    budgetSummary;

  return (
    <Card>
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">Budget summary</CardTitle>
          {isWithinBudget ? (
            <Badge className="bg-emerald-600 text-white">Within budget</Badge>
          ) : (
            <Badge className="bg-destructive text-white">Over budget</Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-muted-foreground">Estimated total</span>
          <span className="text-base font-semibold tabular-nums">
            {formatINR(totalEstimatedCost)}
            <span className="font-normal text-muted-foreground">
              {" "}
              of {formatINR(budget)}
            </span>
          </span>
        </div>

        {!isWithinBudget && overBy != null && overBy > 0 && (
          <p className="text-sm font-medium text-destructive">
            Over by {formatINR(overBy)} — try the swaps below to come back under
            budget.
          </p>
        )}

        {substitutions.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Suggested substitutions</h3>
            <ul className="space-y-2">
              {substitutions.map((sub, i) => (
                <li
                  key={`${sub.original}-${i}`}
                  className="rounded-md border bg-muted/40 p-3 text-sm"
                >
                  <span className="font-medium">{sub.original}</span>
                  <span className="text-muted-foreground"> → </span>
                  <span className="font-medium">{sub.substitute}</span>
                  <p className="mt-1 text-muted-foreground">{sub.reason}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {savingTips.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">Saving tips</h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              {savingTips.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

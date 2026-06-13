"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DietaryPreference, MealPlanRequest } from "@/lib/types";

const MAX_DAY_LENGTH = 500;

/** Sentinel value for the "no preference" Select option (Select needs a non-empty value). */
const NO_PREFERENCE = "any";

interface MealPlanFormProps {
  onSubmit: (values: MealPlanRequest) => void;
  isLoading: boolean;
}

interface FormErrors {
  dayDescription?: string;
  budget?: string;
}

export function MealPlanForm({ onSubmit, isLoading }: MealPlanFormProps) {
  const [dayDescription, setDayDescription] = useState("");
  const [budget, setBudget] = useState("");
  const [preference, setPreference] = useState<string>(NO_PREFERENCE);
  const [errors, setErrors] = useState<FormErrors>({});

  function validate(): FormErrors {
    const next: FormErrors = {};

    const trimmedDay = dayDescription.trim();
    if (!trimmedDay) {
      next.dayDescription = "Tell us about your day so we can plan your meals.";
    } else if (trimmedDay.length > MAX_DAY_LENGTH) {
      next.dayDescription = `Keep it under ${MAX_DAY_LENGTH} characters.`;
    }

    const budgetNum = Number(budget);
    if (budget.trim() === "") {
      next.budget = "Enter a daily budget.";
    } else if (!Number.isFinite(budgetNum) || budgetNum < 1) {
      next.budget = "Budget must be a number of at least ₹1.";
    }

    return next;
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    onSubmit({
      dayDescription: dayDescription.trim(),
      budget: Number(budget),
      preferences:
        preference === NO_PREFERENCE ? "" : (preference as DietaryPreference),
    });
  }

  const remaining = MAX_DAY_LENGTH - dayDescription.length;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Day description */}
      <div className="space-y-2">
        <div className="flex items-baseline justify-between">
          <Label htmlFor="dayDescription">Describe your day</Label>
          <span
            className="text-xs text-muted-foreground tabular-nums"
            aria-live="polite"
          >
            {remaining} left
          </span>
        </div>
        <Textarea
          id="dayDescription"
          name="dayDescription"
          value={dayDescription}
          onChange={(e) => setDayDescription(e.target.value)}
          maxLength={MAX_DAY_LENGTH}
          rows={4}
          placeholder="e.g. Busy office day, skipping breakfast, lunch outside, want a light home dinner"
          aria-invalid={Boolean(errors.dayDescription)}
          aria-describedby={
            errors.dayDescription ? "dayDescription-error" : undefined
          }
          disabled={isLoading}
        />
        {errors.dayDescription && (
          <p id="dayDescription-error" className="text-sm text-destructive">
            {errors.dayDescription}
          </p>
        )}
      </div>

      {/* Budget + dietary preference */}
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="budget">Daily budget (₹)</Label>
          <Input
            id="budget"
            name="budget"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            placeholder="300"
            aria-invalid={Boolean(errors.budget)}
            aria-describedby={errors.budget ? "budget-error" : undefined}
            disabled={isLoading}
          />
          {errors.budget && (
            <p id="budget-error" className="text-sm text-destructive">
              {errors.budget}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="preference">Dietary preference</Label>
          <Select
            value={preference}
            onValueChange={(value) => setPreference(value ?? NO_PREFERENCE)}
            disabled={isLoading}
          >
            <SelectTrigger id="preference" className="w-full">
              <SelectValue placeholder="No preference" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_PREFERENCE}>No preference</SelectItem>
              <SelectItem value="veg">Vegetarian</SelectItem>
              <SelectItem value="non-veg">Non-vegetarian</SelectItem>
              <SelectItem value="vegan">Vegan</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Button type="submit" disabled={isLoading} className="w-full sm:w-auto">
        {isLoading ? "Cooking up your plan…" : "Generate My Meal Plan"}
      </Button>
    </form>
  );
}

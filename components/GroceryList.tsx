import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatINR } from "@/lib/format";
import type { GroceryItem } from "@/lib/types";

interface GroceryListProps {
  items: GroceryItem[];
}

/** Consolidated grocery list as an accessible table with a total row. */
export function GroceryList({ items }: GroceryListProps) {
  const total = items.reduce((sum, item) => sum + item.estimatedCost, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Grocery list</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No grocery items needed for this plan.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">
                Ingredients with quantities and estimated costs
              </caption>
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Item
                  </th>
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Quantity
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    Est. Cost
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, i) => (
                  <tr key={`${item.item}-${i}`} className="border-b last:border-0">
                    <td className="py-2 pr-4">{item.item}</td>
                    <td className="py-2 pr-4 text-muted-foreground">
                      {item.quantity}
                    </td>
                    <td className="py-2 text-right tabular-nums">
                      {formatINR(item.estimatedCost)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t font-semibold">
                  <td className="py-2 pr-4" colSpan={2}>
                    Total
                  </td>
                  <td className="py-2 text-right tabular-nums">
                    {formatINR(total)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

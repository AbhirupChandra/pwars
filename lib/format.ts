/** Format a number as Indian Rupees, e.g. 1250 -> "₹1,250". */
export function formatINR(amount: number): string {
  const rounded = Math.round(amount);
  return `₹${rounded.toLocaleString("en-IN")}`;
}

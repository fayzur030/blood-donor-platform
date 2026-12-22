export function parsePositiveIntegerValue(
  value: unknown,
  field: string,
  fallback: number,
  max?: number,
): number | string {
  if (value === undefined) return fallback;

  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return `Enter a valid ${field}.`;
  }

  const parsed = Number(value);

  if (
    !Number.isSafeInteger(parsed) ||
    parsed < 1 ||
    (max !== undefined && parsed > max)
  ) {
    return max !== undefined
      ? `${field} must be between 1 and ${max}.`
      : `${field} must be a positive number.`;
  }

  return parsed;
}

export const ALLOWED_BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
] as const;

export type BloodGroup = (typeof ALLOWED_BLOOD_GROUPS)[number];

export function isAllowedBloodGroup(value: unknown): value is BloodGroup {
  return (
    typeof value === "string" &&
    (ALLOWED_BLOOD_GROUPS as readonly string[]).includes(value)
  );
}

import {
  BLOOD_GROUPS,
  type BloodGroup,
} from "../shared/bangladesh-locations.js";

export function isAllowedBloodGroup(value: unknown): value is BloodGroup {
  return (
    typeof value === "string" &&
    (BLOOD_GROUPS as readonly string[]).includes(value)
  );
}

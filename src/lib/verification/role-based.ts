/**
 * Step 4: Role-Based Account Detection
 * Checks if the email is a role-based address (admin@, info@, etc.)
 */

import { ROLE_PREFIXES } from "@/data/role-prefixes";

export interface RoleBasedResult {
  isRoleBased: boolean;
  prefix: string;
}

export function checkRoleBased(email: string): RoleBasedResult {
  const localPart = email.split("@")[0]?.toLowerCase();

  if (!localPart) {
    return { isRoleBased: false, prefix: "" };
  }

  return {
    isRoleBased: ROLE_PREFIXES.has(localPart),
    prefix: localPart,
  };
}

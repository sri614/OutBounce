/**
 * Step 2: Disposable Email Detection
 * Checks if the email domain is a known disposable/temporary email provider
 */

import { DISPOSABLE_DOMAINS } from "@/data/disposable-domains";

export interface DisposableResult {
  isDisposable: boolean;
  domain: string;
}

export function checkDisposable(email: string): DisposableResult {
  const domain = email.split("@")[1]?.toLowerCase();

  if (!domain) {
    return { isDisposable: false, domain: "" };
  }

  return {
    isDisposable: DISPOSABLE_DOMAINS.has(domain),
    domain,
  };
}

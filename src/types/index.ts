export type VerificationResult =
  | "valid"
  | "invalid"
  | "disposable"
  | "catch_all"
  | "unknown"
  | "risky";

export interface VerificationOutput {
  email: string;
  result: VerificationResult;
  confidence: number;
  subStatus: string | null;
  isFreeProvider: boolean;
  isRoleBased: boolean;
  isCatchAll: boolean;
  isDisposable: boolean;
  mxFound: boolean;
  mxRecord: string | null;
  smtpProvider: string | null;
  suggestion: string | null;
  verifiedAt: string;
}

export interface HubSpotContact {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  company?: string;
}

export interface HubSpotTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface VerificationJob {
  id: string;
  userId: string;
  totalContacts: number;
  processedContacts: number;
  status: "pending" | "processing" | "completed" | "failed";
  results: {
    valid: number;
    invalid: number;
    disposable: number;
    catchAll: number;
    unknown: number;
    risky: number;
  };
  createdAt: string;
  completedAt: string | null;
}

export interface UserSession {
  id: string;
  email: string;
  hubspotPortalId: string;
  hubspotAccessToken: string;
  hubspotRefreshToken: string;
}

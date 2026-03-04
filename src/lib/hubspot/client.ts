/**
 * HubSpot API Client
 * Handles OAuth, contact fetching, and property updates
 */

const HUBSPOT_AUTH_URL = "https://app.hubspot.com/oauth/authorize";
const HUBSPOT_TOKEN_URL = "https://api.hubapi.com/oauth/v1/token";
const HUBSPOT_API_BASE = "https://api.hubapi.com";

// Scopes needed for contact read/write
const SCOPES = [
  "crm.objects.contacts.read",
  "crm.objects.contacts.write",
  "crm.schemas.contacts.read",
  "crm.schemas.contacts.write",
  "crm.lists.read",
].join(" ");

export function getAuthUrl(): string {
  const clientId = process.env.HUBSPOT_CLIENT_ID;
  const redirectUri = process.env.HUBSPOT_REDIRECT_URI;

  const params = new URLSearchParams({
    client_id: clientId!,
    redirect_uri: redirectUri!,
    scope: SCOPES,
    response_type: "code",
  });

  return `${HUBSPOT_AUTH_URL}?${params.toString()}`;
}

export interface HubSpotTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

export async function exchangeCodeForTokens(
  code: string
): Promise<HubSpotTokenResponse> {
  const response = await fetch(HUBSPOT_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: process.env.HUBSPOT_CLIENT_ID!,
      client_secret: process.env.HUBSPOT_CLIENT_SECRET!,
      redirect_uri: process.env.HUBSPOT_REDIRECT_URI!,
      code,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`HubSpot token exchange failed: ${error}`);
  }

  return response.json();
}

export async function refreshAccessToken(
  refreshToken: string
): Promise<HubSpotTokenResponse> {
  const response = await fetch(HUBSPOT_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: process.env.HUBSPOT_CLIENT_ID!,
      client_secret: process.env.HUBSPOT_CLIENT_SECRET!,
      refresh_token: refreshToken,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`HubSpot token refresh failed: ${error}`);
  }

  return response.json();
}

export interface HubSpotContact {
  id: string;
  properties: {
    email?: string;
    firstname?: string;
    lastname?: string;
    company?: string;
    outbounce_email_status?: string;
    outbounce_confidence?: string;
    outbounce_verified_at?: string;
    outbounce_sub_status?: string;
    outbounce_is_catch_all?: string;
    outbounce_is_free_provider?: string;
  };
}

export interface ContactsResponse {
  results: HubSpotContact[];
  paging?: {
    next?: {
      after: string;
    };
  };
}

/**
 * Fetch all contacts from HubSpot (paginated)
 */
export async function fetchContacts(
  accessToken: string,
  after?: string,
  limit: number = 100
): Promise<ContactsResponse> {
  const params = new URLSearchParams({
    limit: limit.toString(),
    properties: "email,firstname,lastname,company,outbounce_email_status,outbounce_confidence,outbounce_verified_at,outbounce_sub_status,outbounce_is_catch_all,outbounce_is_free_provider",
  });

  if (after) {
    params.set("after", after);
  }

  const response = await fetch(
    `${HUBSPOT_API_BASE}/crm/v3/objects/contacts?${params.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`HubSpot contacts fetch failed: ${error}`);
  }

  return response.json();
}

/**
 * Fetch ALL contacts (handles pagination automatically)
 */
export async function fetchAllContacts(
  accessToken: string
): Promise<HubSpotContact[]> {
  const allContacts: HubSpotContact[] = [];
  let after: string | undefined;

  do {
    const response = await fetchContacts(accessToken, after);
    allContacts.push(...response.results);
    after = response.paging?.next?.after;
  } while (after);

  return allContacts;
}

// --- Lists API types and functions ---

export interface HubSpotList {
  listId: string;
  name: string;
  processingType: string; // STATIC or DYNAMIC
  objectTypeId: string;
  size: number;
  updatedAt: string;
}

interface ListsResponse {
  lists: HubSpotList[];
  total: number;
}

interface ListMembershipEntry {
  recordId: string;
  membershipTimestamp: string;
}

interface ListMembershipsResponse {
  results: ListMembershipEntry[];
  paging?: {
    next?: {
      after: string;
    };
  };
}

interface BatchReadContactsResponse {
  results: HubSpotContact[];
}

/**
 * Fetch all contact lists from HubSpot
 */
export async function fetchLists(
  accessToken: string
): Promise<{ lists: HubSpotList[]; total: number }> {
  // First try v3 lists/search endpoint
  const response = await fetch(
    `${HUBSPOT_API_BASE}/crm/v3/lists/search`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: "",
        count: 500,
        offset: 0,
        additionalProperties: ["hs_list_size"],
      }),
    }
  );

  if (!response.ok) {
    const status = response.status;
    const errorBody = await response.text();
    console.error(`HubSpot lists API returned ${status}:`, errorBody);

    if (status === 403) {
      throw new Error(
        "Missing crm.lists.read scope. Please disconnect and reconnect your HubSpot account to grant the new permission."
      );
    }

    throw new Error(
      `HubSpot lists API error (${status}): ${errorBody.substring(0, 200)}`
    );
  }

  const data = await response.json();
  console.log(`HubSpot lists search returned ${(data.lists || []).length} lists, total: ${data.total}`);

  const contactLists: HubSpotList[] = (data.lists || [])
    .filter((l: Record<string, unknown>) => l.objectTypeId === "0-1")
    .map((l: Record<string, unknown>) => {
      const additionalProps = (l.additionalProperties as Record<string, unknown>) || {};
      const size = Number(l.size) || Number(additionalProps["hs_list_size"]) || 0;
      return {
        listId: String(l.listId),
        name: String(l.name || ""),
        processingType: String(l.processingType || "MANUAL"),
        objectTypeId: String(l.objectTypeId || "0-1"),
        size,
        updatedAt: String(l.updatedAt || ""),
      };
    });

  return {
    lists: contactLists,
    total: contactLists.length,
  };
}

/**
 * Fetch all contact IDs that are members of a specific list (paginated)
 */
export async function fetchListMemberContactIds(
  accessToken: string,
  listId: string
): Promise<string[]> {
  const allIds: string[] = [];
  let after: string | undefined;

  do {
    const url = after
      ? `${HUBSPOT_API_BASE}/crm/v3/lists/${listId}/memberships/join-order?limit=250&after=${after}`
      : `${HUBSPOT_API_BASE}/crm/v3/lists/${listId}/memberships/join-order?limit=250`;

    console.log(`Fetching list memberships: ${url}`);
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      const status = response.status;
      const error = await response.text();
      console.error(`List memberships API returned ${status}:`, error);
      throw new Error(`HubSpot list memberships fetch failed (${status}): ${error.substring(0, 200)}`);
    }

    const data: ListMembershipsResponse = await response.json();
    console.log(`Memberships page: ${(data.results || []).length} entries`);

    // Each result is { recordId, membershipTimestamp }
    const ids = (data.results || []).map((entry) => String(entry.recordId));
    allIds.push(...ids);
    after = data.paging?.next?.after;
  } while (after);

  console.log(`Found ${allIds.length} contact IDs in list ${listId}`);
  return allIds;
}

const CONTACT_PROPERTIES = "email,firstname,lastname,company,outbounce_email_status,outbounce_confidence,outbounce_verified_at,outbounce_sub_status,outbounce_is_catch_all,outbounce_is_free_provider";

/**
 * Batch read contacts by IDs (chunks of 100)
 */
export async function batchReadContacts(
  accessToken: string,
  contactIds: string[]
): Promise<HubSpotContact[]> {
  const allContacts: HubSpotContact[] = [];
  const chunkSize = 100;

  for (let i = 0; i < contactIds.length; i += chunkSize) {
    const chunk = contactIds.slice(i, i + chunkSize);

    const response = await fetch(
      `${HUBSPOT_API_BASE}/crm/v3/objects/contacts/batch/read`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inputs: chunk.map((id) => ({ id })),
          properties: CONTACT_PROPERTIES.split(","),
        }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`HubSpot batch read contacts failed: ${error}`);
    }

    const data: BatchReadContactsResponse = await response.json();
    allContacts.push(...data.results);

    // Rate limit delay between batches
    if (i + chunkSize < contactIds.length) {
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
  }

  return allContacts;
}

/**
 * Fetch all contacts from a specific list
 */
export async function fetchListContacts(
  accessToken: string,
  listId: string
): Promise<HubSpotContact[]> {
  const contactIds = await fetchListMemberContactIds(accessToken, listId);
  if (contactIds.length === 0) return [];
  return batchReadContacts(accessToken, contactIds);
}

/**
 * Create custom properties in HubSpot for verification results
 */
export async function createCustomProperties(
  accessToken: string
): Promise<void> {
  const properties = [
    {
      name: "outbounce_email_status",
      label: "Email Status (OutBounce)",
      type: "enumeration",
      fieldType: "select",
      groupName: "contactinformation",
      options: [
        { label: "Valid", value: "valid", displayOrder: 0 },
        { label: "Invalid", value: "invalid", displayOrder: 1 },
        { label: "Disposable", value: "disposable", displayOrder: 2 },
        { label: "Catch-All", value: "catch_all", displayOrder: 3 },
        { label: "Unknown", value: "unknown", displayOrder: 4 },
        { label: "Risky", value: "risky", displayOrder: 5 },
      ],
    },
    {
      name: "outbounce_confidence",
      label: "Email Confidence (OutBounce)",
      type: "number",
      fieldType: "number",
      groupName: "contactinformation",
    },
    {
      name: "outbounce_verified_at",
      label: "Email Verified At (OutBounce)",
      type: "datetime",
      fieldType: "date",
      groupName: "contactinformation",
    },
    {
      name: "outbounce_to_be_validated",
      label: "To Be Validated (OutBounce)",
      type: "enumeration",
      fieldType: "booleancheckbox",
      groupName: "contactinformation",
      options: [
        { label: "Yes", value: "true", displayOrder: 0 },
        { label: "No", value: "false", displayOrder: 1 },
      ],
    },
    {
      name: "outbounce_sub_status",
      label: "Email Sub-Status (OutBounce)",
      type: "enumeration",
      fieldType: "select",
      groupName: "contactinformation",
      options: [
        { label: "Mailbox Full", value: "mailbox_full", displayOrder: 0 },
        { label: "Mailbox Not Found", value: "mailbox_not_found", displayOrder: 1 },
        { label: "Account Disabled", value: "account_disabled", displayOrder: 2 },
        { label: "Role-Based (Valid)", value: "role_based_valid", displayOrder: 3 },
        { label: "Role-Based", value: "role_based", displayOrder: 4 },
        { label: "Possible Typo", value: "possible_typo", displayOrder: 5 },
        { label: "Catch-All Domain", value: "catch_all_domain", displayOrder: 6 },
        { label: "Disposable Domain", value: "disposable_domain", displayOrder: 7 },
        { label: "Syntax Error", value: "syntax_error", displayOrder: 8 },
        { label: "No MX Record", value: "no_mx_record", displayOrder: 9 },
        { label: "MX No Resolve", value: "mx_no_resolve", displayOrder: 10 },
        { label: "Cannot Verify", value: "cannot_verify", displayOrder: 11 },
        { label: "Greylisting", value: "greylisting", displayOrder: 12 },
        { label: "Rate Limited", value: "rate_limited", displayOrder: 13 },
        { label: "Spam Blocked", value: "spam_blocked", displayOrder: 14 },
        { label: "Policy Rejection", value: "policy_rejection", displayOrder: 15 },
        { label: "Accept-All Provider", value: "accept_all_provider", displayOrder: 16 },
        { label: "Free Provider (Accept-All)", value: "free_provider_accept_all", displayOrder: 17 },
        { label: "Role-Based (Accept-All)", value: "role_based_accept_all", displayOrder: 18 },
        { label: "Possible Typo (Accept-All)", value: "possible_typo_accept_all", displayOrder: 19 },
        { label: "SMTP Connection Failed", value: "smtp_connection_failed", displayOrder: 20 },
        { label: "SMTP Not Checked", value: "smtp_not_checked", displayOrder: 21 },
        { label: "Transaction Failed", value: "transaction_failed", displayOrder: 22 },
        { label: "Role-Based (SMTP Failed)", value: "role_based_smtp_failed", displayOrder: 23 },
        { label: "Inconclusive", value: "inconclusive", displayOrder: 24 },
      ],
    },
    {
      name: "outbounce_is_catch_all",
      label: "Is Catch-All (OutBounce)",
      type: "enumeration",
      fieldType: "booleancheckbox",
      groupName: "contactinformation",
      options: [
        { label: "Yes", value: "true", displayOrder: 0 },
        { label: "No", value: "false", displayOrder: 1 },
      ],
    },
    {
      name: "outbounce_is_free_provider",
      label: "Is Free Provider (OutBounce)",
      type: "enumeration",
      fieldType: "booleancheckbox",
      groupName: "contactinformation",
      options: [
        { label: "Yes", value: "true", displayOrder: 0 },
        { label: "No", value: "false", displayOrder: 1 },
      ],
    },
  ];

  for (const property of properties) {
    try {
      const response = await fetch(
        `${HUBSPOT_API_BASE}/crm/v3/properties/contacts`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(property),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        // 409 = property already exists, that's fine
        if (error.category !== "CONFLICT") {
          console.error(`Failed to create property ${property.name}:`, error);
        }
      }
    } catch (err) {
      console.error(`Error creating property ${property.name}:`, err);
    }
  }
}

/**
 * Update a contact's verification results in HubSpot
 */
export async function updateContactVerification(
  accessToken: string,
  contactId: string,
  result: string,
  confidence: number,
  subStatus?: string | null,
  isCatchAll?: boolean,
  isFreeProvider?: boolean
): Promise<void> {
  const response = await fetch(
    `${HUBSPOT_API_BASE}/crm/v3/objects/contacts/${contactId}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        properties: {
          outbounce_email_status: result,
          outbounce_confidence: confidence.toString(),
          outbounce_verified_at: new Date().toISOString(),
          outbounce_sub_status: subStatus || "",
          outbounce_is_catch_all: isCatchAll ? "true" : "false",
          outbounce_is_free_provider: isFreeProvider ? "true" : "false",
        },
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(
      `Failed to update contact ${contactId}: ${error}`
    );
  }
}

/**
 * Batch update contacts (up to 100 at a time)
 */
export async function batchUpdateContacts(
  accessToken: string,
  updates: Array<{
    id: string;
    result: string;
    confidence: number;
    subStatus?: string | null;
    isCatchAll?: boolean;
    isFreeProvider?: boolean;
  }>
): Promise<void> {
  const batchSize = 100;

  for (let i = 0; i < updates.length; i += batchSize) {
    const batch = updates.slice(i, i + batchSize);

    const response = await fetch(
      `${HUBSPOT_API_BASE}/crm/v3/objects/contacts/batch/update`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          inputs: batch.map((update) => ({
            id: update.id,
            properties: {
              outbounce_email_status: update.result,
              outbounce_confidence: update.confidence.toString(),
              outbounce_verified_at: new Date().toISOString(),
              outbounce_sub_status: update.subStatus || "",
              outbounce_is_catch_all: update.isCatchAll ? "true" : "false",
              outbounce_is_free_provider: update.isFreeProvider ? "true" : "false",
            },
          })),
        }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Batch update failed: ${error}`);
    }
  }
}

/**
 * Get HubSpot account info
 */
export async function getAccountInfo(
  accessToken: string
): Promise<{ portalId: number; hub_domain: string }> {
  const response = await fetch(
    `${HUBSPOT_API_BASE}/account-info/v3/details`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error("Failed to get account info");
  }

  return response.json();
}

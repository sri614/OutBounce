/**
 * Step 3: DNS / MX Record Lookup
 * Uses DNS-over-HTTPS (Google) for reliable resolution in any runtime
 * Falls back to Node.js dns module
 */

export interface MxRecord {
  exchange: string;
  priority: number;
}

export interface DnsResult {
  mxFound: boolean;
  mxRecords: MxRecord[];
  primaryMx: string | null;
  hasValidA: boolean;
  error?: string;
}

/**
 * DNS-over-HTTPS lookup via Google Public DNS
 * Works reliably in Next.js, Lambda, and any runtime
 */
async function dohQuery(
  domain: string,
  type: string
): Promise<{ Answer?: Array<{ data: string; type: number; name: string }> }> {
  const url = `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=${type}`;
  const res = await fetch(url, {
    headers: { Accept: "application/dns-json" },
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    throw new Error(`DNS query failed: ${res.status}`);
  }

  return res.json();
}

export async function checkDns(email: string): Promise<DnsResult> {
  const domain = email.split("@")[1]?.toLowerCase();

  if (!domain) {
    return {
      mxFound: false,
      mxRecords: [],
      primaryMx: null,
      hasValidA: false,
      error: "Invalid domain",
    };
  }

  try {
    // Query MX records via DNS-over-HTTPS
    const mxResponse = await dohQuery(domain, "MX");

    if (mxResponse.Answer && mxResponse.Answer.length > 0) {
      // MX answers have format: "priority exchange"
      // e.g., "10 alt1.aspmx.l.google.com."
      const mxRecords: MxRecord[] = mxResponse.Answer
        .filter((a) => a.type === 15) // MX record type
        .map((a) => {
          const parts = a.data.split(" ");
          return {
            priority: parseInt(parts[0], 10),
            exchange: parts[1]?.replace(/\.$/, "") || "", // Remove trailing dot
          };
        })
        .filter((r) => r.exchange)
        .sort((a, b) => a.priority - b.priority);

      if (mxRecords.length > 0) {
        // Verify primary MX resolves to an IP
        let hasValidA = false;
        try {
          const aResponse = await dohQuery(mxRecords[0].exchange, "A");
          hasValidA = !!(aResponse.Answer && aResponse.Answer.length > 0);
        } catch {
          hasValidA = true; // Assume valid if we can't check — MX exists
        }

        return {
          mxFound: true,
          mxRecords,
          primaryMx: mxRecords[0].exchange,
          hasValidA,
        };
      }
    }

    // No MX records — check for A record (some domains accept mail without MX)
    try {
      const aResponse = await dohQuery(domain, "A");
      if (aResponse.Answer && aResponse.Answer.length > 0) {
        return {
          mxFound: false,
          mxRecords: [],
          primaryMx: null,
          hasValidA: true,
          error: "No MX records, but A record exists",
        };
      }
    } catch {
      // Domain doesn't exist at all
    }

    return {
      mxFound: false,
      mxRecords: [],
      primaryMx: null,
      hasValidA: false,
      error: "No MX records found",
    };
  } catch (err) {
    console.error(`DNS lookup error for ${domain}:`, err);

    // Fallback to Node.js dns module
    try {
      const dns = await import("dns");
      return new Promise((resolve) => {
        dns.resolveMx(domain, (err2, records) => {
          if (err2 || !records || records.length === 0) {
            resolve({
              mxFound: false,
              mxRecords: [],
              primaryMx: null,
              hasValidA: false,
              error: `DNS lookup failed: ${err2?.code || "no records"}`,
            });
            return;
          }

          const sorted = records.sort((a, b) => a.priority - b.priority);
          resolve({
            mxFound: true,
            mxRecords: sorted.map((r) => ({
              exchange: r.exchange,
              priority: r.priority,
            })),
            primaryMx: sorted[0].exchange,
            hasValidA: true, // Assume valid as fallback
          });
        });
      });
    } catch {
      return {
        mxFound: false,
        mxRecords: [],
        primaryMx: null,
        hasValidA: false,
        error: "All DNS methods failed",
      };
    }
  }
}

/**
 * Identify the SMTP provider from MX records
 */
export function identifyProvider(mxRecords: MxRecord[]): string | null {
  if (!mxRecords.length) return null;

  const primaryMx = mxRecords[0].exchange.toLowerCase();

  if (primaryMx.includes("google") || primaryMx.includes("gmail") || primaryMx.includes("googlemail") || primaryMx.includes("aspmx"))
    return "Google";
  if (primaryMx.includes("outlook") || primaryMx.includes("microsoft") || primaryMx.includes("hotmail") || primaryMx.includes("protection.outlook"))
    return "Microsoft";
  if (primaryMx.includes("yahoo") || primaryMx.includes("yahoodns"))
    return "Yahoo";
  if (primaryMx.includes("zoho"))
    return "Zoho";
  if (primaryMx.includes("protonmail") || primaryMx.includes("proton"))
    return "ProtonMail";
  if (primaryMx.includes("mimecast"))
    return "Mimecast";
  if (primaryMx.includes("barracuda"))
    return "Barracuda";
  if (primaryMx.includes("secureserver") || primaryMx.includes("godaddy"))
    return "GoDaddy";
  if (primaryMx.includes("amazonaws") || primaryMx.includes("awsdns"))
    return "Amazon";
  if (primaryMx.includes("fastmail") || primaryMx.includes("messagingengine"))
    return "Fastmail";
  if (primaryMx.includes("pphosted") || primaryMx.includes("proofpoint"))
    return "Proofpoint";

  return null;
}

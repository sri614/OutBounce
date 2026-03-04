/**
 * Step 6: SMTP Verification
 * Connects to the mail server and checks if the mailbox exists
 *
 * Features:
 * - Mailbox existence check via RCPT TO
 * - Catch-all domain detection (fake address probe)
 * - Enhanced response message parsing (mailbox full, disabled, over quota, etc.)
 * - Greylisting retry (up to 2 retries with increasing delay)
 *
 * NOTE: Requires port 25 access.
 * - Works on: local dev, EC2, VPS
 * - Blocked on: AWS Lambda, Vercel, most serverless
 */

import * as net from "net";

export interface SmtpResult {
  success: boolean;
  code: number | null;
  message: string;
  isCatchAll: boolean;
  smtpBanner: string | null;
  /** Detailed sub-status parsed from SMTP response text */
  detailedStatus: SmtpDetailedStatus | null;
  error?: string;
}

/**
 * Detailed status parsed from SMTP response MESSAGE text (not just code).
 * Many servers return code 550 but with different reasons in the text.
 */
export type SmtpDetailedStatus =
  | "mailbox_full"       // "over quota", "mailbox full", "insufficient storage"
  | "account_disabled"   // "account disabled", "account suspended", "inactive"
  | "user_unknown"       // "user unknown", "does not exist", "no such user"
  | "spam_blocked"       // "blocked", "blacklisted", "spam", "rejected"
  | "rate_limited"       // "too many connections", "rate limit", "try again later"
  | "greylisted"         // greylisting detected (temporary rejection)
  | "policy_rejection"   // "policy", "not allowed", "access denied"
  | null;

const SMTP_TIMEOUT = 15000; // 15 seconds
const GREYLIST_RETRY_DELAYS = [5000, 10000]; // 5s, then 10s

/**
 * Parse SMTP response text for detailed sub-status.
 * Servers often include human-readable reasons that are more specific than the code.
 */
function parseDetailedStatus(code: number, message: string): SmtpDetailedStatus | null {
  const lower = message.toLowerCase();

  // Mailbox full / over quota (could be 452, 552, or even 550)
  if (
    lower.includes("over quota") ||
    lower.includes("mailbox full") ||
    lower.includes("mailbox is full") ||
    lower.includes("insufficient storage") ||
    lower.includes("storage exceeded") ||
    lower.includes("quota exceeded") ||
    lower.includes("exceeded storage") ||
    lower.includes("not enough space") ||
    lower.includes("disk quota")
  ) {
    return "mailbox_full";
  }

  // Account disabled / suspended / inactive
  if (
    lower.includes("account disabled") ||
    lower.includes("account suspended") ||
    lower.includes("account has been disabled") ||
    lower.includes("account inactive") ||
    lower.includes("mailbox disabled") ||
    lower.includes("mailbox has been disabled") ||
    lower.includes("deactivated") ||
    lower.includes("account deactivated") ||
    lower.includes("temporarily disabled")
  ) {
    return "account_disabled";
  }

  // Spam / blocked / blacklisted
  if (
    lower.includes("blocked") ||
    lower.includes("blacklisted") ||
    lower.includes("spam") ||
    lower.includes("rejected for policy") ||
    lower.includes("not accepted") ||
    lower.includes("rejected by") ||
    lower.includes("denied by") ||
    lower.includes("dnsbl") ||
    lower.includes("spamhaus") ||
    lower.includes("barracuda")
  ) {
    return "spam_blocked";
  }

  // Rate limited
  if (
    lower.includes("too many connections") ||
    lower.includes("rate limit") ||
    lower.includes("too many recipients") ||
    lower.includes("throttl") ||
    lower.includes("too many sessions")
  ) {
    return "rate_limited";
  }

  // Greylisting (temporary rejection — server wants us to retry)
  if (
    lower.includes("greylisted") ||
    lower.includes("greylist") ||
    lower.includes("try again") ||
    lower.includes("please retry") ||
    lower.includes("temporarily rejected") ||
    lower.includes("temporarily deferred")
  ) {
    return "greylisted";
  }

  // Policy rejection
  if (
    lower.includes("policy") ||
    lower.includes("not allowed") ||
    lower.includes("access denied") ||
    lower.includes("relay denied") ||
    lower.includes("relay not permitted")
  ) {
    return "policy_rejection";
  }

  // User unknown / does not exist (code 550 but explicit text)
  if (
    lower.includes("user unknown") ||
    lower.includes("does not exist") ||
    lower.includes("no such user") ||
    lower.includes("recipient rejected") ||
    lower.includes("unknown recipient") ||
    lower.includes("invalid recipient") ||
    lower.includes("undeliverable") ||
    lower.includes("not found") ||
    lower.includes("unknown user") ||
    lower.includes("mailbox not found") ||
    lower.includes("address rejected") ||
    lower.includes("no mailbox")
  ) {
    return "user_unknown";
  }

  // For 4xx codes without specific text, likely greylisting
  if (code >= 400 && code < 500) {
    return "greylisted";
  }

  return null;
}

function readResponse(socket: net.Socket): Promise<{ code: number; message: string }> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      reject(new Error("SMTP response timeout"));
    }, SMTP_TIMEOUT);

    let buffer = "";

    const onData = (data: Buffer) => {
      buffer += data.toString();
      const lines = buffer.split("\r\n").filter(Boolean);
      const lastLine = lines[lines.length - 1];
      if (lastLine && /^\d{3}\s/.test(lastLine)) {
        clearTimeout(timeout);
        socket.removeListener("data", onData);
        socket.removeListener("error", onError);
        const code = parseInt(lastLine.substring(0, 3), 10);
        resolve({ code, message: buffer.trim() });
      }
    };

    const onError = (err: Error) => {
      clearTimeout(timeout);
      socket.removeListener("data", onData);
      reject(err);
    };

    socket.on("data", onData);
    socket.once("error", onError);
  });
}

function sendCommand(
  socket: net.Socket,
  command: string
): Promise<{ code: number; message: string }> {
  socket.write(command + "\r\n");
  return readResponse(socket);
}

/**
 * Perform a single SMTP check against an MX host.
 * Returns the raw SMTP result with enhanced message parsing.
 */
function singleSmtpCheck(
  email: string,
  mxHost: string
): Promise<SmtpResult> {
  const domain = email.split("@")[1];

  return new Promise((resolve) => {
    const socket = new net.Socket();
    let banner: string | null = null;
    let resolved = false;

    const finish = (result: SmtpResult) => {
      if (resolved) return;
      resolved = true;
      try { socket.destroy(); } catch {}
      resolve(result);
    };

    socket.setTimeout(SMTP_TIMEOUT);

    socket.on("timeout", () => {
      finish({
        success: false,
        code: null,
        message: "Connection timeout",
        isCatchAll: false,
        smtpBanner: banner,
        detailedStatus: null,
        error: "timeout",
      });
    });

    socket.on("error", (err) => {
      finish({
        success: false,
        code: null,
        message: err.message,
        isCatchAll: false,
        smtpBanner: banner,
        detailedStatus: null,
        error: err.message,
      });
    });

    socket.connect(25, mxHost, async () => {
      try {
        // Wait for banner (220)
        const bannerResp = await readResponse(socket);
        banner = bannerResp.message;

        if (bannerResp.code !== 220) {
          const detailedStatus = parseDetailedStatus(bannerResp.code, bannerResp.message);
          finish({
            success: false,
            code: bannerResp.code,
            message: bannerResp.message,
            isCatchAll: false,
            smtpBanner: banner,
            detailedStatus,
          });
          return;
        }

        // EHLO
        let ehloOk = false;
        try {
          const ehloResp = await sendCommand(socket, "EHLO verify.outbounce.com");
          ehloOk = ehloResp.code === 250;
        } catch {}

        if (!ehloOk) {
          const heloResp = await sendCommand(socket, "HELO verify.outbounce.com");
          if (heloResp.code !== 250) {
            finish({
              success: false,
              code: heloResp.code,
              message: "HELO rejected",
              isCatchAll: false,
              smtpBanner: banner,
              detailedStatus: null,
            });
            return;
          }
        }

        // MAIL FROM
        const mailFromResp = await sendCommand(socket, "MAIL FROM:<verify@outbounce.com>");
        if (mailFromResp.code !== 250) {
          const detailedStatus = parseDetailedStatus(mailFromResp.code, mailFromResp.message);
          finish({
            success: false,
            code: mailFromResp.code,
            message: "MAIL FROM rejected: " + mailFromResp.message,
            isCatchAll: false,
            smtpBanner: banner,
            detailedStatus,
          });
          return;
        }

        // Catch-all detection: try a random non-existent address
        let isCatchAll = false;
        try {
          const fakeAddr = `outbounce-verify-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@${domain}`;
          const catchAllResp = await sendCommand(socket, `RCPT TO:<${fakeAddr}>`);
          isCatchAll = catchAllResp.code === 250 || catchAllResp.code === 251;
        } catch {
          // If catch-all check fails, continue
        }

        // RCPT TO (actual email)
        const rcptResp = await sendCommand(socket, `RCPT TO:<${email}>`);

        // QUIT gracefully
        try {
          socket.write("QUIT\r\n");
        } catch {}

        // Parse detailed status from response MESSAGE text
        const code = rcptResp.code;
        const detailedStatus = parseDetailedStatus(code, rcptResp.message);
        let success = false;

        // 2xx = success
        if (code >= 200 && code < 300) {
          success = true;
        }

        finish({
          success,
          code,
          message: rcptResp.message,
          isCatchAll,
          smtpBanner: banner,
          detailedStatus,
        });
      } catch (err) {
        finish({
          success: false,
          code: null,
          message: err instanceof Error ? err.message : "SMTP error",
          isCatchAll: false,
          smtpBanner: banner,
          detailedStatus: null,
          error: "smtp_exception",
        });
      }
    });
  });
}

/**
 * Check SMTP with greylisting retry.
 * If the first attempt gets a 450/451 (greylisting), retry up to 2 more times
 * with increasing delays (5s, 10s).
 */
export async function checkSmtp(
  email: string,
  mxHost: string
): Promise<SmtpResult> {
  const result = await singleSmtpCheck(email, mxHost);

  // If greylisting detected (450/451), retry with delays
  if (
    result.code !== null &&
    (result.code === 450 || result.code === 451) &&
    (result.detailedStatus === "greylisted" || result.detailedStatus === "rate_limited")
  ) {
    for (const delay of GREYLIST_RETRY_DELAYS) {
      console.log(`Greylisting detected for ${email}, retrying in ${delay}ms...`);
      await new Promise((resolve) => setTimeout(resolve, delay));

      const retryResult = await singleSmtpCheck(email, mxHost);

      // If we get a definitive answer (not 450/451), return it
      if (retryResult.code !== null && retryResult.code !== 450 && retryResult.code !== 451) {
        return retryResult;
      }

      // If still greylisted, try next delay
    }

    // All retries failed — return original result
    return result;
  }

  return result;
}

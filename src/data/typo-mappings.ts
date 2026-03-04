// Common email domain typos and their corrections
export const TYPO_MAPPINGS: Record<string, string> = {
  // Gmail typos
  "gmial.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmil.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.om": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.coom": "gmail.com",
  "gmail.comm": "gmail.com",
  "gmailcom": "gmail.com",
  "gmaul.com": "gmail.com",
  "gmaio.com": "gmail.com",
  "gmaikl.com": "gmail.com",
  "gmali.com": "gmail.com",
  "gemail.com": "gmail.com",

  // Yahoo typos
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yhaoo.com": "yahoo.com",
  "yhoo.com": "yahoo.com",
  "yahoo.co": "yahoo.com",
  "yahoo.cm": "yahoo.com",
  "yahoo.om": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "yaoo.com": "yahoo.com",

  // Hotmail typos
  "hotmal.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hotmial.com": "hotmail.com",
  "hotamil.com": "hotmail.com",
  "hotmil.com": "hotmail.com",
  "hotmall.com": "hotmail.com",
  "hotmaill.com": "hotmail.com",
  "hotmail.co": "hotmail.com",
  "hotmail.cm": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "homail.com": "hotmail.com",
  "htmail.com": "hotmail.com",

  // Outlook typos
  "outlok.com": "outlook.com",
  "outloo.com": "outlook.com",
  "outllook.com": "outlook.com",
  "outlookk.com": "outlook.com",
  "outlook.co": "outlook.com",
  "outlook.cm": "outlook.com",
  "outlook.con": "outlook.com",
  "outloook.com": "outlook.com",
  "ooutlook.com": "outlook.com",
  "outlookcom": "outlook.com",

  // iCloud typos
  "iclod.com": "icloud.com",
  "icloud.co": "icloud.com",
  "icoud.com": "icloud.com",
  "iclould.com": "icloud.com",

  // Protonmail typos
  "protonmal.com": "protonmail.com",
  "protonmai.com": "protonmail.com",
  "protonmial.com": "protonmail.com",
  "protonmail.co": "protonmail.com",

  // AOL typos
  "aol.co": "aol.com",
  "aol.cm": "aol.com",
  "aol.con": "aol.com",

  // Live typos
  "live.co": "live.com",
  "live.cm": "live.com",
  "live.con": "live.com",

  // MSN typos
  "msn.co": "msn.com",
  "msn.cm": "msn.com",

  // Common TLD typos
  "mail.com": "mail.com",
  "email.com": "email.com",
};

// Levenshtein distance for fuzzy matching
export function levenshteinDistance(a: string, b: string): number {
  const matrix: number[][] = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1, // insertion
          matrix[i - 1][j] + 1 // deletion
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

// Well-known domains for fuzzy matching
export const WELL_KNOWN_DOMAINS = [
  "gmail.com",
  "yahoo.com",
  "hotmail.com",
  "outlook.com",
  "aol.com",
  "icloud.com",
  "protonmail.com",
  "proton.me",
  "live.com",
  "msn.com",
  "mail.com",
  "zoho.com",
  "yandex.com",
  "gmx.com",
  "fastmail.com",
  "tutanota.com",
];

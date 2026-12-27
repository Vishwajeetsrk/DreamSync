export interface ModerationResult {
  allowed: boolean;
  category?: 'profanity' | 'phone' | 'email' | 'pii' | 'legal' | 'credentials';
  reason?: string;
}

// Word-boundary matched profanity / harassment list (EN + common Hinglish)
const PROFANITY_REGEX =
  /\b(fuck\w*|shit\w*|bitch\w*|asshole\w*|bastard\w*|motherfuck\w*|dick\w*|pussy\w*|slut\w*|whore\w*|cunt\w*|idiot\w*|moron\w*|retard\w*|chutiya\w*|bhenchod\w*|bhosd\w*|madarchod\w*|harami\w*|kamina\w*|kutta\w*|randi\w*|gandu\w*|mc\b|bc\b|lodu\w*|laude\w*|gaand\w*|suicide\s*kar|kill\s*yourself)\b/i;

// Email addresses
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;

// UPI IDs (e.g. name@okhdfcbank, user@ybl, 9876543210@paytm)
const UPI_REGEX = /\b[\w.\-]{2,}@(okaxis|okhdfcbank|okicici|oksbi|ybl|ibl|axl|paytm|upi|apl|fbl|kotak|sbi|hdfcbank)\b/i;

// Indian / international phone numbers (handles spaces, dashes, dots, +91)
const PHONE_REGEX = /(?:\+?91[\s.\-]?)?[6-9]\d{4}[\s.\-]?\d{5}\b|\b(?:\+?\d{1,3}[\s.\-]?)?\(?\d{3}\)?[\s.\-]\d{3}[\s.\-]\d{4}\b/;

// Aadhaar (12 digits grouped 4-4-4 or continuous), PAN, IFSC
const AADHAAR_REGEX = /\b\d{4}[\s\-]\d{4}[\s\-]\d{4}\b|\b[2-9]\d{11}\b/;
const PAN_REGEX = /\b[A-Z]{5}\d{4}[A-Z]\b/i;
const IFSC_REGEX = /\b[A-Z]{4}0[A-Z0-9]{6}\b/i;
const BANK_KEYWORD_REGEX = /\b(account\s*(no|number|#)|bank\s*acc\w*|card\s*(no|number)|cvv|routing\s*number)\b/i;

// Credentials / secrets / OTPs
const CREDENTIAL_REGEX =
  /\b(my\s*password\s*is|password\s*[:=]|otp\s*[:=\s]*\d{4,8}|api[_\-\s]?key\s*[:=]|sk-[a-zA-Z0-9]{12,}|AIza[0-9A-Za-z\-_]{20,}|gsk_[a-zA-Z0-9]{12,})\b/i;

// Legal / confidential document sharing & sensitive legal matters
const LEGAL_REGEX =
  /\b(fir\s*(no|number|copy|#)|legal\s*notice|court\s*(case|order|summons|hearing)|affidavit|nda\s*(breach|copy|agreement)|case\s*(no|number)\s*[:=#]?\s*\w+|passport\s*(no|number|#)|driving\s*licen[cs]e\s*(no|number)|subpoena|defamation\s*notice|confidential\s*(contract|document|file)|home\s*address\s*[:=]|flat\s*(no|#)\s*\d+)\b/i;

// Collapse sneaky spacing/obfuscation in digit runs (e.g. "9 8 7 6 5 4 3 2 1 0")
function hasObfuscatedPhone(text: string): boolean {
  const digitsOnly = text.replace(/[^\d]/g, '');
  // If user pastes 10–13 digits with spaces between them and no obvious non-phone context
  if (digitsOnly.length >= 10 && digitsOnly.length <= 13) {
    if (/(?:\+?91)?[6-9]\d{9}/.test(digitsOnly)) {
      return true;
    }
  }
  return false;
}

export function moderateCommunityMessage(rawText: string): ModerationResult {
  const text = rawText.trim();
  if (!text) {
    return { allowed: false, reason: 'Message cannot be empty.' };
  }

  if (PROFANITY_REGEX.test(text)) {
    return {
      allowed: false,
      category: 'profanity',
      reason: 'Please keep Community Chat respectful. Bad words, insults, or abusive language are not allowed.',
    };
  }

  if (CREDENTIAL_REGEX.test(text)) {
    return {
      allowed: false,
      category: 'credentials',
      reason: 'For your safety, never share passwords, OTPs, or API keys in Community Chat.',
    };
  }

  if (EMAIL_REGEX.test(text) || UPI_REGEX.test(text)) {
    return {
      allowed: false,
      category: 'email',
      reason: 'Personal email addresses and UPI IDs are not allowed in Community Chat.',
    };
  }

  if (PHONE_REGEX.test(text) || hasObfuscatedPhone(text)) {
    return {
      allowed: false,
      category: 'phone',
      reason: 'Mobile and phone numbers are not allowed in Community Chat to protect member privacy.',
    };
  }

  if (AADHAAR_REGEX.test(text) || PAN_REGEX.test(text) || IFSC_REGEX.test(text) || BANK_KEYWORD_REGEX.test(text)) {
    return {
      allowed: false,
      category: 'pii',
      reason: 'Personal IDs (Aadhaar, PAN, IFSC, bank/card details) are strictly blocked in Community Chat.',
    };
  }

  if (LEGAL_REGEX.test(text)) {
    return {
      allowed: false,
      category: 'legal',
      reason: 'Please do not share legal notices, court/FIR details, confidential documents, or home addresses in public chat.',
    };
  }

  return { allowed: true };
}

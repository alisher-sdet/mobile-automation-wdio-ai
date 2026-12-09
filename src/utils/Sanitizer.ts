export class Sanitizer {
  private static readonly SENSITIVE_COMMANDS = new Set([
    'setValue',
    'addValue',
    'keys',
    'elementSendKeys',
  ]);

  private static readonly PATTERNS: Array<{ regex: RegExp; replacement: string }> = [
    // Bearer & JWT tokens
    {
      regex: /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
      replacement: 'Bearer [REDACTED_TOKEN]',
    },
    {
      regex: /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,
      replacement: '[REDACTED_JWT]',
    },
    // Key-value secrets in logs/JSON (password, otp, pin, cvv, token, secret, api_key)
    {
      regex: /(["']?(?:password|passwd|secret|api[_-]?key|access[_-]?token|refresh[_-]?token|otp|pin|cvv|cvc)["']?\s*[:=]\s*["']?)([^"'\s,}\]]+)/gi,
      replacement: '$1[REDACTED_SECRET]',
    },
    // Bank card numbers (16 digits with optional spaces or dashes, incl. Uzcard 8600 / Humo 9860 / Visa / MC)
    {
      regex: /\b(?:\d{4}[\s-]?){3}\d{4}\b/g,
      replacement: '[REDACTED_CARD]',
    },
    // Uzbekistan & international phone numbers (+998 XX XXX XX XX)
    {
      regex: /\+998[\s-]?\(?\d{2}\)?[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}\b/g,
      replacement: '[REDACTED_PHONE]',
    },
    // 14-digit PINFL inside XML attributes (text="..." or value="...")
    {
      regex: /((?:text|value|label)=["'])\d{14}(["'])/gi,
      replacement: '$1[REDACTED_PINFL]$2',
    },
  ];

  public static sanitizeCommandArgs(commandName: string, args: unknown[]): unknown[] {
    if (this.SENSITIVE_COMMANDS.has(commandName)) {
      return ['[REDACTED_INPUT]'];
    }
    return args.map((arg) =>
      typeof arg === 'string' ? this.sanitizeText(arg) : arg,
    );
  }

  public static sanitizeText(input: string): string {
    if (!input) {
      return input;
    }
    let sanitized = input;
    for (const { regex, replacement } of this.PATTERNS) {
      sanitized = sanitized.replace(regex, replacement);
    }
    return sanitized;
  }
}

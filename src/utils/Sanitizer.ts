const SENSITIVE_PATTERNS: Array<{ regex: RegExp; replacement: string }> = [
	{
		regex: /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
		replacement: "Bearer [REDACTED_TOKEN]",
	},
	{
		regex: /\b(?:\d[ -]*?){13,19}\b/g,
		replacement: "[REDACTED_CARD]",
	},
	{
		regex:
			/("(?:password|passwd|pwd|secret|token|apiKey|pin)"\s*:\s*)"[^"]*"/gi,
		replacement: '$1"[REDACTED]"',
	},
];

export class Sanitizer {
	public static sanitizeText(input: string): string {
		return SENSITIVE_PATTERNS.reduce(
			(acc, { regex, replacement }) => acc.replace(regex, replacement),
			input,
		);
	}

	public static sanitizeCommandArgs(
		commandName: string,
		args: unknown[],
	): string {
		if (["setValue", "addValue", "keys"].includes(commandName)) {
			return "[REDACTED_INPUT]";
		}
		return this.sanitizeText(JSON.stringify(args ?? []));
	}
}

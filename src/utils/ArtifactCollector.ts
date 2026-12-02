import fs from "node:fs";
import path from "node:path";
import { Sanitizer } from "./Sanitizer.ts";

interface CommandEntry {
	timestamp: string;
	command: string;
	args: string;
}

export class ArtifactCollector {
	private static readonly FAILURES_DIR = path.resolve(
		process.cwd(),
		"artifacts/failures",
	);
	private static readonly MAX_HISTORY = 25;
	private static commandHistory: CommandEntry[] = [];

	public static resetHistory(): void {
		this.commandHistory = [];
	}

	public static recordCommand(commandName: string, args: unknown[]): void {
		if (
			["getPageSource", "takeScreenshot", "saveScreenshot"].includes(
				commandName,
			)
		) {
			return;
		}

		this.commandHistory.push({
			timestamp: new Date().toISOString(),
			command: commandName,
			args: Sanitizer.sanitizeCommandArgs(commandName, args),
		});

		if (this.commandHistory.length > this.MAX_HISTORY) {
			this.commandHistory.shift();
		}
	}

	public static sanitizeFileName(testTitle: string): string {
		return testTitle
			.toLowerCase()
			.replace(/^should\s+/i, "")
			.replace(/[^a-z0-9а-яё_-]+/gi, "_")
			.replace(/^_+|_+$/g, "")
			.slice(0, 45);
	}

	public static async captureFailure(
		suiteTitle: string,
		testTitle: string,
		error: unknown,
	): Promise<void> {
		fs.mkdirSync(this.FAILURES_DIR, { recursive: true });

		const baseName = this.sanitizeFileName(testTitle);
		const logPath = path.join(this.FAILURES_DIR, `${baseName}.log`);
		const xmlPath = path.join(this.FAILURES_DIR, `${baseName}.xml`);
		const pngPath = path.join(this.FAILURES_DIR, `${baseName}.png`);

		const errObj = error instanceof Error ? error : new Error(String(error));
		const traceLines = this.commandHistory.map(
			(item) => `  [${item.timestamp}] ${item.command}(${item.args})`,
		);

		const rawLogContent = [
			`Suite: ${suiteTitle}`,
			`Test:  ${testTitle}`,
			`Timestamp: ${new Date().toISOString()}`,
			`Error Message: ${errObj.message}`,
			``,
			`=== Recent WebdriverIO Command Trace (Last ${traceLines.length}) ===`,
			...(traceLines.length ? traceLines : ["  <no commands recorded>"]),
			``,
			`=== Stack Trace ===`,
			errObj.stack || String(error),
		].join("\n");

		fs.writeFileSync(logPath, Sanitizer.sanitizeText(rawLogContent), "utf-8");

		try {
			const pageSource = await browser.getPageSource();
			fs.writeFileSync(xmlPath, Sanitizer.sanitizeText(pageSource), "utf-8");
		} catch (sourceErr) {
			fs.writeFileSync(
				xmlPath,
				`<!-- Failed to capture pageSource: ${String(sourceErr)} -->`,
				"utf-8",
			);
		}

		try {
			await browser.saveScreenshot(pngPath);
		} catch {
			// Игнорируем ошибку скриншота, если сессия Appium закрыта
		}
	}
}

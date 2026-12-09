import fs from "node:fs";
import path from "node:path";
import allure from "@wdio/allure-reporter";
import { ArtifactCollector } from "../src/utils/ArtifactCollector.ts";

export const sharedConfig: Omit<WebdriverIO.Config, "capabilities"> = {
	runner: "local",
	tsConfigPath: "./tsconfig.json",
	port: 4723,

	framework: "mocha",
	mochaOpts: {
		ui: "bdd",
		timeout: 60000,
	},

	reporters: [
		"spec",
		[
			"allure",
			{
				outputDir: "allure-results",
				disableWebdriverStepsReporting: true,
				disableWebdriverScreenshotsReporting: true,
			},
		],
	],

	services: [
		[
			"appium",
			{
				command: "appium",
				args: {
					address: "127.0.0.1",
					port: 4723,
					relaxedSecurity: true,
				},
				logPath: "./artifacts/server/",
			},
		],
	],

	maxInstances: 1,
	logLevel: "warn",
	bail: 0,
	waitforTimeout: 10000,
	connectionRetryTimeout: 120000,
	connectionRetryCount: 2,

	beforeTest() {
		ArtifactCollector.resetHistory();
	},

	beforeCommand(commandName, args) {
		ArtifactCollector.recordCommand(commandName, args);
	},

	async afterTest(test, _context, { error, passed }) {
		if (!passed) {
			await ArtifactCollector.captureFailure(test.parent, test.title, error);

			const failuresDir = path.resolve(process.cwd(), "artifacts/failures");
			if (fs.existsSync(failuresDir)) {
				const files = fs.readdirSync(failuresDir);
				const pngFile = files.find((f) => f.endsWith(".png"));
				const xmlFile = files.find((f) => f.endsWith(".xml"));
				const logFile = files.find((f) => f.endsWith(".log"));

				if (pngFile) {
					allure.addAttachment(
						"Failure Screenshot",
						fs.readFileSync(path.join(failuresDir, pngFile)),
						"image/png",
					);
				}
				if (xmlFile) {
					allure.addAttachment(
						"Sanitized Page Source (XML)",
						fs.readFileSync(path.join(failuresDir, xmlFile), "utf-8"),
						"application/xml",
					);
				}
				if (logFile) {
					allure.addAttachment(
						"Sanitized Command Trace (LOG)",
						fs.readFileSync(path.join(failuresDir, logFile), "utf-8"),
						"text/plain",
					);
				}
			}
		}
	},
};

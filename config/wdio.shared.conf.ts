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

	reporters: ["spec"],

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
		}
	},
};

import path from "node:path";
import { sharedConfig } from "./wdio.shared.conf.ts";

export const config: WebdriverIO.Config = {
	...sharedConfig,

	specs: ["../tests/specs/**/*.spec.ts"],
	exclude: [],

	capabilities: [
		{
			platformName: "iOS",
			"appium:automationName": "XCUITest",
			"appium:deviceName": process.env.IOS_DEVICE_NAME || "iPhone 16",
			"appium:platformVersion": process.env.IOS_PLATFORM_VERSION || "18.6",
			"appium:app": process.env.APP_PATH
				? path.resolve(process.env.APP_PATH)
				: path.resolve(process.cwd(), "apps/ios/wdio-demo.app"),
			"appium:noReset": false,
			"appium:newCommandTimeout": 120,
			"appium:wdaLaunchTimeout": 120000,
		},
	],
};

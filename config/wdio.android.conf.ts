import path from "node:path";
import { sharedConfig } from "./wdio.shared.conf.ts";

export const config: WebdriverIO.Config = {
	...sharedConfig,

	specs: ["../tests/specs/**/*.spec.ts"],
	exclude: [],

	capabilities: [
		{
			platformName: "Android",
			"appium:automationName": "UiAutomator2",
			"appium:deviceName": process.env.ANDROID_DEVICE_NAME || "Pixel_8",
			"appium:platformVersion": process.env.ANDROID_PLATFORM_VERSION || "14",
			"appium:app": process.env.APP_PATH
				? path.resolve(process.env.APP_PATH)
				: path.resolve(process.cwd(), "apps/android/wdio-demo.apk"),
			"appium:appWaitActivity": "com.wdiodemoapp.MainActivity",
			"appium:autoGrantPermissions": true,
			"appium:noReset": false,
			"appium:newCommandTimeout": 120,
		},
	],
};

import TabBar from "../../src/screens/TabBar.ts";
import LoginScreen from "../../src/screens/LoginScreen.ts";

describe("Authentication Flow (WebdriverIO Demo App)", () => {
	beforeEach(async () => {
		await TabBar.waitForIsShown();
		await TabBar.openLogin();
		await LoginScreen.waitForIsShown();
	});
	afterEach(async () => {
		const appId = driver.isAndroid ? "com.wdiodemoapp" : "org.wdiodemoapp";
		await driver.terminateApp(appId);
		await driver.activateApp(appId);
	});

	it("should successfully log in with valid credentials", async () => {
		await LoginScreen.login("senior.sdet@bank.local", "SuperSecret123!");

		const title = await LoginScreen.getAlertTitle();
		const message = await LoginScreen.getAlertMessage();

		await expect(title).toEqual("Success");
		await expect(message).toEqual("You are logged in!");

		await LoginScreen.closeAlert();
	});

	it("should capture sanitized log and XML dump on selector failure", async () => {
		await LoginScreen.login("qa.lead@bank.local", "MySensitivePass999");

		const brokenElement = await $("~button-BIOMETRIC-LOGIN-NON-EXISTENT");
		await brokenElement.waitForDisplayed({ timeout: 3000 });
	});
});

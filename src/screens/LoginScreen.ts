import BaseScreen from "./BaseScreen.ts";

class LoginScreen extends BaseScreen {
	protected readonly screenSelector = "~Login-screen";

	private readonly emailInputSelector = "~input-email";
	private readonly passwordInputSelector = "~input-password";
	private readonly loginButtonSelector = "~button-LOGIN";

	private get alertTitleSelector(): string {
		return driver.isAndroid
			? "id=com.wdiodemoapp:id/alert_title"
			: '-ios predicate string:type == "XCUIElementTypeStaticText" AND name == "Success"';
	}
	private get alertOkButtonSelector(): string {
		return driver.isAndroid ? "id=android:id/button1" : "~OK";
	}
	private get alertMessageSelector(): string {
		return driver.isAndroid
			? "id=android:id/message"
			: '-ios predicate string:type == "XCUIElementTypeStaticText" AND name == "You are logged in!"';
	}

	public async login(email: string, password: string): Promise<void> {
		await this.setText(this.emailInputSelector, email);
		await this.setText(this.passwordInputSelector, password);
		await this.tap(this.loginButtonSelector);
	}

	public async getAlertTitle(): Promise<string> {
		return this.getText(this.alertTitleSelector);
	}

	public async getAlertMessage(): Promise<string> {
		return this.getText(this.alertMessageSelector);
	}

	public async closeAlert(): Promise<void> {
		await this.tap(this.alertOkButtonSelector);
		if (driver.isIOS) {
			const headers = await $$(
				'-ios predicate string:type == "XCUIElementTypeStaticText" AND name == "Login / Sign up Form"',
			);
			if ((await headers.length) > 0) {
				await headers[0].click();
			}
		}
	}
}

export default new LoginScreen();

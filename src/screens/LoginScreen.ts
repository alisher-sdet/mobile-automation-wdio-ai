import BaseScreen from "./BaseScreen.ts";

class LoginScreen extends BaseScreen {
	protected readonly screenSelector = "~Login-screen";

	private readonly emailInputSelector = "~input-email";
	private readonly passwordInputSelector = "~input-password";
	private readonly loginButtonSelector = "~button-LOGIN";

	private readonly alertTitleSelector = "id=com.wdiodemoapp:id/alert_title";
	private readonly alertMessageSelector = "id=android:id/message";
	private readonly alertOkButtonSelector = "id=android:id/button1";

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
	}
}

export default new LoginScreen();

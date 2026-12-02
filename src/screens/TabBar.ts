import BaseScreen from './BaseScreen.ts';

class TabBar extends BaseScreen {
  protected readonly screenSelector = '~Home';

  private readonly loginTabSelector = '~Login';
  private readonly formsTabSelector = '~Forms';

  public async openLogin(): Promise<void> {
    await this.tap(this.loginTabSelector);
  }

  public async openForms(): Promise<void> {
    await this.tap(this.formsTabSelector);
  }
}

export default new TabBar();

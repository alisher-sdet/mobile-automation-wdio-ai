export default abstract class BaseScreen {
  protected abstract readonly screenSelector: string;

  public async waitForIsShown(isShown = true, timeout = 15000): Promise<boolean> {
    const element = await $(this.screenSelector);
    return element.waitForDisplayed({
      timeout,
      reverse: !isShown,
    });
  }

  protected async tap(selector: string, timeout = 10000): Promise<void> {
    const element = await $(selector);
    await element.waitForDisplayed({ timeout });
    await element.click();
  }

  protected async setText(selector: string, value: string, timeout = 10000): Promise<void> {
    const element = await $(selector);
    await element.waitForDisplayed({ timeout });
    await element.clearValue();
    await element.setValue(value);
  }

  protected async getText(selector: string, timeout = 10000): Promise<string> {
    const element = await $(selector);
    await element.waitForDisplayed({ timeout });
    return element.getText();
  }
}

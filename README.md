# Mobile E2E Automation Framework with Local AI Failure Triage

Фреймворк мобильной E2E-автоматизации на базе **TypeScript + WebdriverIO v10 + Appium 4** с автоматической локальной AI-диагностикой падений тестов (**Ollama `qwen2.5-coder:latest`**) для гибридного банковского CI/CD контура (**Zero Cloud Egress**).

## Архитектура решения

```mermaid
flowchart LR
    A[GitLab Repo\nPrivate] -->|Webhook / Poll| B[Self-Hosted GitLab Runner\nmacOS Apple Silicon / shell]
    B --> C[Appium 4 + UiAutomator2\nAndroid Emulator]
    C -->|Test Failed| D[ArtifactCollector + Sanitizer\nDLP Masking]
    D --> E[artifacts/failures/\n*.log + *.xml + *.png]
    E -->|when: on_failure| F[Python CLI AI Analyzer]
    F -->|Local Inference Only| G[Ollama\nqwen2.5-coder:latest]
    G --> H[ai-triage-report.txt\nGitLab Job Artifacts]
```

## Ключевые инженерные особенности

1. **Hybrid Air-Gapped CI/CD (Банковский контур):**
   * Исходный код хранится в приватном GitLab, но выполнение тестов и AI-анализ происходят исключительно на выделенном локальном Mac-раннере (`shell` executor).
   * В джобе `ai_failure_triage` принудительно блокируется обращение к внешним LLM API (`GEMINI_API_KEY=""`), гарантируя отсутствие утечки логов и XML-структуры экранов за периметр.
2. **DLP-маскировка на уровне перехвата команд (`Sanitizer.ts`):**
   * Аргументы ввода (`setValue`, `addValue`, `keys`) автоматически маскируются на `[REDACTED_INPUT]` ещё до записи в трассировку команд WebdriverIO.
   * Регулярные выражения очищают Bearer/JWT-токены, номера банковских карт и секреты в стектрейсах и дампах `getPageSource()`.
3. **Умный сборщик контекста падения (`ArtifactCollector.ts`):**
   * Ведёт кольцевой буфер последних 25 команд WebdriverIO с таймстемпами.
   * При падении теста сохраняет строгую пару `<test_name>.log` + `<test_name>.xml` (`driver.getPageSource()`) + `<test_name>.png` для последующего анализа LLM.
4. **Чистый Screen Object Model (`TypeScript Strict Mode`):**
   * Инкапсуляция явных ожиданий (`waitForDisplayed`) в `BaseScreen.ts`, отказ от `driver.pause()`.

## Структура проекта

```text
mobile-e2e-gitlab-ai/
├── apps/                       # Бинарники тестируемых приложений (.gitignore)
│   └── android/wdio-demo.apk   # WebdriverIO Native Demo App
├── artifacts/                  # Артефакты прогонов (.gitignore)
│   ├── failures/               # Парные *.log + *.xml + *.png упавших тестов
│   └── server/                 # Логи Appium-сервера и эмулятора
├── config/
│   ├── wdio.shared.conf.ts     # Базовый конфиг WDIO v10, хуки сбора артефактов
│   └── wdio.android.conf.ts    # Android capabilities (UiAutomator2)
├── src/
│   ├── screens/                # Screen Object Model (BaseScreen, TabBar, LoginScreen)
│   └── utils/                  # ArtifactCollector, Sanitizer
├── tests/specs/                # E2E-сценарии (Mocha)
└── .gitlab-ci.yml              # Пайплайн: mobile_e2e_android -> ai_failure_triage
```

## Локальный запуск

```bash
# 1. Установка зависимостей (Node.js v24.23.0+)
nvm use
npm ci

# 2. Проверка типов TypeScript
npm run typecheck

# 3. Запуск Android E2E-тестов (требуется запущенный эмулятор Pixel_8 и apps/android/wdio-demo.apk)
npm run test:android

# 4. Локальный AI-анализ упавших тестов (без выхода в облако)
GEMINI_API_KEY="" LLM_MODEL="qwen2.5-coder:latest" \
  python3 ~/Documents/02_Education/sandbox/ai-test-failure-analyzer/cli.py --dir artifacts/failures/
```

## Развёртывание в GitLab + Self-Hosted Runner (macOS)

1. Создайте приватный проект `mobile-e2e-gitlab-ai` в GitLab и выполните `git push`.
2. В настройках проекта GitLab перейдите в **Settings -> CI/CD -> Runners -> New project runner**, укажите тег `mac-mobile-runner` и скопируйте токен регистрации.
3. На целевом Mac установите и зарегистрируйте раннер:
   ```bash
   brew install gitlab-runner
   gitlab-runner register --url https://gitlab.com --token <YOUR_RUNNER_TOKEN> --executor shell
   brew services start gitlab-runner
   ```

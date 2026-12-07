# Cross-Platform Mobile E2E Framework with Local AI Failure Triage

Фреймворк кросс-платформенной мобильной E2E-автоматизации (**Android + iOS**) на базе **TypeScript + WebdriverIO v10 + Appium 4** с автоматической локальной AI-диагностикой падений тестов (**Ollama `qwen2.5-coder:latest`**) для гибридного банковского CI/CD контура (**Zero Cloud Egress**).

Поддерживает запуск как через **GitHub Actions Self-Hosted Runner** (`.github/workflows/mobile-e2e-ai.yml` с выбором платформы `android` / `ios` / `both`), так и в закрытом контуре **GitLab Self-Managed** (`.gitlab-ci.yml`).

## Архитектура решения

```mermaid
flowchart TD
    A["GitHub / GitLab<br/>Private Repo"] -->|Push / PR / Dispatch| B["Self-Hosted Runner<br/>macOS Apple Silicon"]
    B --> C1["Appium 4 + UiAutomator2<br/>Android Emulator"]
    B --> C2["Appium 4 + XCUITest<br/>iOS Simulator"]
    C1 & C2 -->|Test Failed| D["ArtifactCollector + Sanitizer<br/>DLP Masking"]
    D --> E["artifacts/failures/<br/>*.log + *.xml + *.png"]
    E -->|if: failure| F["Python CLI<br/>AI Failure Analyzer"]
    F -->|Zero Cloud Egress| G["Local Ollama<br/>qwen2.5-coder:latest"]
    G --> H["ai-triage-report.txt<br/>+ CI Job Summary"]
```

## Ключевые инженерные особенности

1. **Cross-Platform Screen Object Model (`Android` & `iOS`):**
   * Единые тестовые сценарии (`tests/specs/`) и Screen Objects (`LoginScreen.ts`, `TabBar.ts`) работают на обеих мобильных платформах без дублирования кода.
   * Платформозависимые системные элементы (нативные алерты Android/iOS, управление клавиатурой и изоляция сессий `terminateApp`/`activateApp`) инкапсулированы внутри Screen-слоя через `driver.isAndroid` / `driver.isIOS`.
2. **Hybrid Air-Gapped CI/CD (Банковский контур):**
   * Исходный код хранится в приватном репозитории, но выполнение тестов и AI-анализ происходят исключительно на выделенном локальном Mac-раннере.
   * На шаге AI-анализа принудительно блокируется обращение к внешним облачным LLM API (`GEMINI_API_KEY=""`), гарантируя отсутствие утечки логов и XML-структуры экранов за периметр.
   * Реализован автоматический жизненный цикл ресурсов: симуляторы и сервер Ollama поднимаются по требованию и принудительно останавливаются после прогона (`if: always()`).
3. **DLP-маскировка на уровне перехвата команд (`Sanitizer.ts`):**
   * Аргументы ввода (`setValue`, `addValue`, `keys`) автоматически маскируются на `[REDACTED_INPUT]` ещё до записи в трассировку команд WebdriverIO.
   * Регулярные выражения очищают Bearer/JWT-токены, номера банковских карт и секреты в стектрейсах и дампах `getPageSource()`.
4. **Умный сборщик контекста падения (`ArtifactCollector.ts`):**
   * Ведёт кольцевой буфер последних 25 команд WebdriverIO с таймстемпами.
   * При падении теста сохраняет строгую пару `<test_name>.log` + `<test_name>.xml` (`driver.getPageSource()`) + `<test_name>.png` для последующего анализа LLM.

## Структура проекта

```text
mobile-automation-wdio-ai/
├── .github/workflows/          # GitHub Actions pipeline (Android + iOS Self-Hosted macOS Runner)
├── .gitlab-ci.yml              # GitLab CI/CD pipeline (On-Premise Shell Runner)
├── apps/                       # Бинарники тестируемых приложений (.gitignore)
│   ├── android/wdio-demo.apk   # WebdriverIO Native Demo App (Android)
│   └── ios/wdio-demo.app       # WebdriverIO Native Demo App (iOS Simulator)
├── artifacts/                  # Артефакты прогонов (.gitignore)
│   ├── failures/               # Парные *.log + *.xml + *.png упавших тестов
│   └── server/                 # Логи Appium-сервера, симуляторов и Ollama
├── config/
│   ├── wdio.shared.conf.ts     # Базовый конфиг WDIO v10, хуки сбора артефактов
│   ├── wdio.android.conf.ts    # Android capabilities (UiAutomator2)
│   └── wdio.ios.conf.ts        # iOS capabilities (XCUITest)
├── src/
│   ├── screens/                # Cross-platform Screen Object Model (BaseScreen, TabBar, LoginScreen)
│   └── utils/                  # ArtifactCollector, Sanitizer
└── tests/specs/                # E2E-сценарии (Mocha)
```

## Локальный запуск

```bash
# 1. Установка зависимостей (Node.js v24.23.0+)
nvm use
npm ci

# 2. Проверка типов TypeScript (Strict Mode)
npm run typecheck

# 3. Запуск Android E2E-тестов (требуется эмулятор Pixel_8 и apps/android/wdio-demo.apk)
npm run test:android

# 4. Запуск iOS E2E-тестов (требуется Xcode Simulator iPhone 16 и apps/ios/wdio-demo.app)
npm run test:ios

# 5. Локальный AI-анализ упавших тестов (без выхода в облако)
GEMINI_API_KEY="" LLM_BASE_URL="http://localhost:11434/v1" LLM_MODEL="qwen2.5-coder:latest"   python3 "$AI_ANALYZER_DIR/cli.py" --dir artifacts/failures/
```

## Пример отчёта AI-диагностики в CI

```text
=== AI ОТЧЁТ О ПАДЕНИИ ТЕСТА ===
Тест:         capture_sanitized_log_and_xml_dump_on_selecto
Модель/режим: Ollama Local (qwen2.5-coder:latest)
Категория:    LOCATOR_CHANGED (уверенность: 95%)
Flaky-тест:   Нет
Причина:      Элемент с указанным локатором (~button-BIOMETRIC-LOGIN-NON-EXISTENT) не отображается на экране в течение 3000 мс.
Что делать:   Проверьте актуальность локатора элемента или убедитесь, что элемент существует на экране.
```

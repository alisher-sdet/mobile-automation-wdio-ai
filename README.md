# Cross-Platform Mobile E2E Framework with Local AI Failure Triage

Фреймворк кросс-платформенной мобильной E2E-автоматизации (**Android + iOS**) на базе **TypeScript + WebdriverIO v10 + Appium 4** с автоматической локальной AI-диагностикой падений тестов (**Ollama `qwen2.5-coder:latest`**) и **Zero-Leak Telegram-алертингом** для гибридного банковского CI/CD контура (**Zero Cloud Egress**).

Поддерживает запуск как через **GitHub Actions Self-Hosted Runner** (`.github/workflows/mobile-e2e-ai.yml` с выбором платформы `android` / `ios` / `both`), так и в закрытом контуре **GitLab Self-Managed** (`.gitlab-ci.yml`).

## Архитектура решения

```mermaid
flowchart TD
    A["GitHub / GitLab<br/>Repository"] -->|Manual Dispatch / CI| B["Self-Hosted Runner<br/>macOS Apple Silicon"]
    B --> C1["Appium 4 + UiAutomator2<br/>Android Emulator"]
    B --> C2["Appium 4 + XCUITest<br/>iOS Simulator"]
    C1 & C2 -->|Test Failed| D["ArtifactCollector + Sanitizer<br/>DLP Masking (Stage 1)"]
    D --> E["artifacts/failures/<br/>*.log + *.xml + *.png"]
    E -->|if: failure| F["Python CLI<br/>AI Failure Analyzer"]
    F -->|Zero Cloud Egress| G["Local Ollama<br/>qwen2.5-coder:latest"]
    G --> H["CI Job Summary &<br/>Encrypted Artifacts"]
    G -->|Sanitized Verdict Only| I["Telegram Bot API<br/>Zero-Leak Alerting (Stage 2)"]
```

## Ключевые инженерные особенности

1. **Cross-Platform Screen Object Model (`Android` & `iOS`):**
   * Единые тестовые сценарии (`tests/specs/`) и Screen Objects (`LoginScreen.ts`, `TabBar.ts`) работают на обеих мобильных платформах без дублирования кода.
   * Платформозависимые системные элементы (нативные алерты Android/iOS, управление клавиатурой и изоляция сессий `terminateApp`/`activateApp`) инкапсулированы внутри Screen-слоя через `driver.isAndroid` / `driver.isIOS`.
2. **Hybrid Air-Gapped CI/CD & Resource Lifecycle (Банковский контур):**
   * Выполнение тестов и AI-анализ происходят исключительно на выделенном локальном Mac-раннере (`workflow_dispatch` с контролем доступа).
   * На шаге AI-анализа принудительно блокируется обращение к внешним облачным LLM API (`GEMINI_API_KEY=""`), гарантируя отсутствие утечки логов и XML-структуры экранов за периметр.
   * Реализован автоматический жизненный цикл ресурсов: симуляторы и сервер Ollama поднимаются по требованию и принудительно останавливаются после прогона (`if: always()`).
3. **Двухэтапная DLP-защита (Defense-in-Depth):**
   * **Этап 1 — перехват на уровне драйвера (`Sanitizer.ts`):** аргументы ввода (`setValue`, `addValue`, `keys`) автоматически маскируются на `[REDACTED_INPUT]` до записи в трассировку команд WebdriverIO; регулярные выражения очищают Bearer/JWT-токены, номера банковских карт и секреты в стектрейсах и дампах `getPageSource()`.
   * **Этап 2 — фильтрация периметра при алертинге:** во внешние каналы (Telegram) передаётся только очищенный структурированный вердикт AI-анализатора без сырых логов, скриншотов и XML-дампов.
4. **Zero-Leak Telegram Alerting:**
   * После прогона каждой платформы (Android / iOS) CI-пайплайн отправляет в командный Telegram-канал статус, прямую ссылку на GitHub Actions Run и готовый диагноз от локальной Ollama (токены изолированы в `GitHub Secrets`, при их отсутствии шаг корректно пропускается).

## Структура проекта

```text
mobile-automation-wdio-ai/
├── .github/workflows/          # GitHub Actions pipeline (Android + iOS + Ollama + Telegram)
├── .gitlab-ci.yml              # GitLab CI/CD pipeline (On-Premise Shell Runner)
├── apps/                       # Бинарники тестируемых приложений (.gitignore)
│   ├── android/wdio-demo.apk   # WebdriverIO Native Demo App (Android)
│   └── ios/wdio-demo.app       # WebdriverIO Native Demo App (iOS Simulator)
├── artifacts/                  # Артефакты прогонов (.gitignore)
│   ├── failures/               # Парные *.log + *.xml + *.png упавших тестов
│   └── server/                 # Логи Appium-сервера, симуляторов и Ollama
├── docs/
│   └── RUNBOOK.md              # Эксплуатационная шпаргалка по запуску, симуляторам, Ollama и Runner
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

> Подробная пошаговая инструкция по управлению симуляторами Android/iOS, локальной моделью Ollama и сервисом Self-Hosted Runner вынесена в [docs/RUNBOOK.md](docs/RUNBOOK.md).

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

## Пример отчёта AI-диагностики (CI Summary & Telegram)

```text
📱 Mobile E2E CI (Android): ❌ FAILED
🔗 https://github.com

=== AI ОТЧЁТ О ПАДЕНИИ ТЕСТА ===
Тест:         capture_sanitized_log_and_xml_dump_on_selecto
Модель/режим: Ollama Local (qwen2.5-coder:latest)
Категория:    LOCATOR_CHANGED (уверенность: 95%)
Flaky-тест:   Нет
Причина:      Элемент с указанным локатором (~button-BIOMETRIC-LOGIN-NON-EXISTENT) не отображается на экране после 3000 мс.
Что делать:   Обновите локатор в тестах на актуальный или проверьте, не изменился ли элемент в интерфейсе приложения.
```

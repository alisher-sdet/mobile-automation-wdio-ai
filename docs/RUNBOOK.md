# Эксплуатационная шпаргалка (Runbook) — `mobile-automation-wdio-ai`

Краткое руководство по локальному запуску, управлению симуляторами, локальной AI-диагностике (Ollama) и работе с Self-Hosted Runner на macOS.

---

## 1. Подготовка окружения и проверка кода

```bash
# Переключиться на нужную версию Node.js (.nvmrc)
nvm use

# Установить зависимости строго по lock-файлу
npm ci

# Проверить типы TypeScript (Strict Mode)
npm run typecheck

# Очистить артефакты предыдущих прогонов
npm run clean:artifacts
```

---

## 2. Запуск E2E-тестов локально

### Android (`UiAutomator2` + Android Emulator `Pixel_8`)
```bash
# 1. Проверить, запущен ли эмулятор
adb devices

# 2. Если список пуст — запустить эмулятор Pixel_8 в фоновом (headless) режиме
nohup emulator -avd Pixel_8 -no-window -no-audio -no-boot-anim >/dev/null 2>&1 &
adb wait-for-device

# 3. Запустить Android-тесты
npm run clean:artifacts && npm run test:android

# 4. Выключить Android-эмулятор после работы (освободить ~5 ГБ RAM)
adb emu kill
```

### iOS (`XCUITest` + Xcode Simulator `iPhone 16`)
```bash
# 1. Посмотреть доступные iOS-симуляторы
xcrun simctl list devices available | grep iPhone

# 2. Запустить iOS-тесты (симулятор загрузится автоматически)
npm run clean:artifacts && npm run test:ios

# 3. Выключить все iOS-симуляторы после работы (освободить ~3 ГБ RAM)
xcrun simctl shutdown all
```

---

## 3. Локальный AI-анализ падений (Ollama Zero-Egress)

Все запросы идут исключительно на локальный сервер `http://localhost:11434/v1` без выхода во внешние облака (`GEMINI_API_KEY=""`).

```bash
# 1. Запустить локальный сервер Ollama (если ещё не запущен)
nohup ollama serve >/dev/null 2>&1 &
sleep 2

# 2. Запустить AI-разбор собранных артефактов падений (.log + .xml)
GEMINI_API_KEY="" \
LLM_BASE_URL="http://localhost:11434/v1" \
LLM_MODEL="qwen2.5-coder:latest" \
~/Documents/02_Education/sandbox/ai-test-failure-analyzer/.venv/bin/python \
~/Documents/02_Education/sandbox/ai-test-failure-analyzer/cli.py --dir artifacts/failures/

# 3. Принудительно выгрузить LLM-модель из памяти Mac (~5 ГБ RAM)
ollama stop qwen2.5-coder:latest
```

---

## 4. Управление GitHub Self-Hosted Runner (macOS)

Раннер установлен как фоновая служба macOS в `~/Services/actions-runner`.

```bash
# Проверить статус службы
~/Services/actions-runner/svc.sh status

# Остановить раннер (когда не планируете гонять CI)
~/Services/actions-runner/svc.sh stop

# Запустить раннер обратно
~/Services/actions-runner/svc.sh start

# Переустановить службу при сбое launchctl (ошибка Input/output error)
cd ~/Services/actions-runner && ./svc.sh uninstall && ./svc.sh install && ./svc.sh start
```

### Запуск CI/CD в GitHub Actions
1. Откройте репозиторий на GitHub → вкладка **Actions** → **Mobile E2E & Local AI Failure Triage**.
2. Нажмите **Run workflow**, выберите платформу (`both`, `android` или `ios`) и запустите.
3. Чтобы Mac не засыпал во время длительных прогонов:
   ```bash
   caffeinate -i -t 600 &
   ```

---

## 5. Полезные команды диагностики и безопасности

```bash
# Посмотреть все уникальные атрибуты элементов в сохранённом XML-дампе экрана
grep -oE '(name|label|value|resource-id)="[^"]*"' artifacts/failures/*.xml | sort -u

# Проверить отсутствие захардкоженных секретов или утечек в логах падений
grep -rnE "(Bearer |eyJ|SuperSecret|MySensitivePass|[0-9]{16})" artifacts/failures/

# Сделать коммит только документации без запуска CI
git commit -m "docs: update runbook [skip ci]"
```

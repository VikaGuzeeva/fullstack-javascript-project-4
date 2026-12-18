# Загрузчик страниц (JS)

[![hexlet-check](https://github.com/VikaGuzeeva/fullstack-javascript-project-4/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/VikaGuzeeva/fullstack-javascript-project-4/actions/workflows/hexlet-check.yml)

Page-loader — утилита командной строки, которая скачивает страницу по указанному адресу и сохраняет её на диск. Вместе со страницей скачиваются её локальные ресурсы (изображения, css, js-скрипты): они складываются в отдельную папку, а ссылки в HTML заменяются на локальные пути. Ресурсы с других доменов не скачиваются.

## Стек

- JavaScript
- Node.js
- Axios
- Vitest

## Установка

```bash
# склонировать репозиторий
git clone git@github.com:VikaGuzeeva/fullstack-javascript-project-4.git
cd fullstack-javascript-project-4

# установить зависимости
make install

# связать утилиту глобально
npm link
```

## Пример работы

[Демонстрация работы утилиты](https://asciinema.org/a/PByd1waPgIzSkJz8) — базовая запись: скачивание страницы

[Демонстрация скачивания страницы с ресурсами](https://asciinema.org/a/sKzHOhuiELSP8R80) — текущая версия: страница + папка `_files` с изображениями

[Демонстрация скачивания страницы с ресурсами](https://asciinema.org/a/OcCvgjOAt3Q3g37K) — страница + папка `_files` с css, js и изображениями, ссылки в HTML переписаны на локальные

[Демонстрация логирования](https://asciinema.org/a/BvOT7V6BbHvBDT3z) — запуск с DEBUG=page-loader,axios: ключевые события утилиты и сетевые запросы

[Демонстрация логирования](https://asciinema.org/a/sMDFvM6OlsauUlsI) — запуск с DEBUG=page-loader,axios: ключевые события утилиты и сетевые запросы

## Отладка

Утилита пишет логи через библиотеку [debug](https://www.npmjs.com/package/debug) в неймспейсе `page-loader`.

```bash
# лог только приложения
DEBUG=page-loader page-loader --output /var/tmp https://ru.hexlet.io/courses

# приложение + сетевые запросы axios
DEBUG=page-loader,axios page-loader --output /var/tmp https://ru.hexlet.io/courses

# логи при запуске тестов (матчинг запросов в nock)
DEBUG=nock.* npx vitest run
```

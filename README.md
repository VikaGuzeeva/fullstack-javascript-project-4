# Загрузчик страниц (JS)

[![hexlet-check](https://github.com/VikaGuzeeva/fullstack-javascript-project-4/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/VikaGuzeeva/fullstack-javascript-project-4/actions/workflows/hexlet-check.yml)


На базовом уровне научитесь работать с асинхронным кодом в JavaScript, писать тесты на Mock / Stub, работать с ошибками и исключениями, DOM, promises, async / await, работать с HTTP.

Учебный проект Хекслета: https://ru.hexlet.io/programs/fullstack-javascript
Как это должно работать: https://asciinema.org/a/dVKok25V5xW2SkjMF4LE8fZOw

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

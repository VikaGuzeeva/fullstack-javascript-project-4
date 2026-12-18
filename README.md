# Загрузчик страниц (JS)

[![hexlet-check](https://github.com/VikaGuzeeva/fullstack-javascript-project-4/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/VikaGuzeeva/fullstack-javascript-project-4/actions/workflows/hexlet-check.yml)

Page-loader — утилита командной строки, которая скачивает страницу по указанному адресу и сохраняет её на диск. Вместе со страницей скачиваются её локальные ресурсы (изображения, css, js-скрипты): они складываются в отдельную папку, а ссылки в HTML заменяются на локальные пути. Ресурсы с других доменов не скачиваются.

## Стек

- JavaScript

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

По умолчанию файл сохраняется в текущую директорию. Команда выводит полный путь к сохранённому файлу.

```bash
page-loader --output /tmp https://ru.hexlet.io/courses
# /tmp/ru-hexlet-io-courses.html
```

[Демонстрация работы утилиты](https://asciinema.org/a/TPYMEA95vaXaJipj) — базовая запись: скачивание страницы

[Демонстрация скачивания страницы с ресурсами](https://asciinema.org/a/OcCvgjOAt3Q3g37K) — страница + папка `_files` с css, js и изображениями, ссылки в HTML переписаны на локальные


## Отладка

Логи включаются переменной DEBUG:

```bash
DEBUG=page-loader page-loader https://example.com          # события приложения
DEBUG=page-loader,axios page-loader https://example.com    # плюс HTTP-запросы
```

[Демонстрация логирования](https://asciinema.org/a/BvOT7V6BbHvBDT3z)


## Ошибки

При ошибке утилита печатает сообщение в STDERR и завершается с кодом 1:

```bash
page-loader --output /нет/такой/папки https://example.com
# Output directory does not exist: /нет/такой/папки
echo $?   # 1
```
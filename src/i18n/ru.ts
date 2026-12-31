import { createLocale } from "./define-locale";
import type { SystemMessages } from "./en";
import { plural } from "./plural";

const system: SystemMessages = {
  dialog: { close: "Закрыть окно" },
  drawer: { close: "Закрыть детали" },
  workspace: { close: (title) => `Закрыть: ${title}` },
  inspector: {
    expand: "Расширить панель",
    shrink: "Уменьшить панель",
    close: "Закрыть панель",
  },
  sidebar: {
    label: "Навигация",
    title: "Разделы",
    expand: "Развернуть меню",
    collapse: "Свернуть меню",
  },
  theme: {
    label: "Тёмная тема",
    toLight: "Светлая тема",
    toDark: "Тёмная тема",
  },
  alert: {
    info: "Информация",
    success: "Готово",
    warning: "Внимание",
    danger: "Ошибка",
    close: "Закрыть сообщение",
  },
  widgets: {
    move: (title) => `Переместить: ${title}`,
    resize: (title) => `Изменить размер: ${title}`,
    help: "Потяните или используйте стрелки.",
    position: (column, row, width, height) =>
      `Колонка ${column}, строка ${row}, размер ${width} на ${height}`,
  },
  actions: { more: "Ещё действия" },
  report: {
    total: (value) => `Всего: ${value}`,
    noData: "За этот период ничего",
  },
  storage: {
    used: "Занято",
    free: "Свободно",
    parts: "Чем занято",
    disks: "Диски",
    other: "Остальное",
    ofTotal: (total) => `из ${total}`,
    freeOf: (free, total) => `свободно ${free} из ${total}`,
  },
  accent: { label: "Цвет акцента" },
  menu: { busy: (label) => `${label}: выполняется` },
  password: { show: "Показать пароль", hide: "Скрыть пароль" },
  code: { label: "Шестизначный код" },
  search: { clear: "Очистить поиск" },
  table: { empty: "Ничего не найдено" },
  selection: {
    count: (count) => `Выбрано: ${count}`,
    clear: "Снять выделение",
  },
  pagination: {
    label: "Страницы",
    range: (first, last, total) => `${first}–${last} из ${total}`,
    size: "Строк на странице",
    perPage: (size) => `по ${size}`,
    page: (page) => `Страница ${page}`,
    previous: "Предыдущая страница",
    next: "Следующая страница",
  },
  tree: { select: (name) => `Выбрать ${name}` },
  card: { collapse: "Свернуть карточку" },
  chart: { total: "всего", other: "Другое" },
  calendar: {
    actions: (count) =>
      plural("ru", count, {
        one: "действие",
        few: "действия",
        many: "действий",
        other: "действия",
      }),
    days: () => "дн.",
    best: "лучшая серия",
    current: "текущая",
    less: "меньше",
    more: "больше",
  },
  image: {
    failed: "Не удалось открыть изображение",
    palettes: {
      gold: "Золото",
      graphite: "Графит",
      ice: "Лёд",
      mint: "Мята",
      sunset: "Закат",
    },
    patterns: { bayer: "Байер 4×4", checker: "Шахматный", lines: "Полосы" },
  },
  nodes: {
    canvas: "Холст",
    add: "Добавить узел",
    find: "Найти узел",
    empty: "Ничего не нашлось",
    undo: "Отменить",
    redo: "Вернуть",
    zoomIn: "Приблизить",
    zoomOut: "Отдалить",
    fit: "Показать всё",
    map: "Мини-карта",
    remove: (title) => `Удалить узел: ${title}`,
    port: "Порт",
    wire: "Связь",
    removeWire: "Удалить связь",
    nodeHelp: "Enter выбирает узел, стрелки двигают его, Delete удаляет.",
    wireHelp: "Enter выбирает связь, Delete удаляет.",
    moved: (x, y) => `Узел перемещён: ${x}, ${y}`,
  },
};

export const ru = createLocale("ru", system, {});

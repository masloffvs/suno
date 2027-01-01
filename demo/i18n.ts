import { useEffect, useState } from "react";
import { defineLocale, en as baseEn, ru as baseRu } from "../src";

const ru = defineLocale({
  code: "ru",
  base: baseRu,
  messages: {
    switchTo: "Switch to English",
    pages: {
      all: "Компоненты",
      form: "Редактор",
      table: "Все кампании",
      tree: "Структура",
      charts: "Графики",
      traffic: "Карта кликов",
      ranking: "Рейтинг кампаний",
      feedback: "Формы и алерты",
      widgets: "Виджеты",
      lists: "Списки и действия",
      settings: "Настройки",
      market: "Маркетплейс",
      schema: "Новая таблица",
      drivers: "Драйверы",
      database: "База данных",
      filters: "Фильтр таблицы",
      schedule: "Расписание и запуски",
      access: "Доступ",
      health: "Состояние сервисов",
      palette: "Палитра команд",
      proxy: "Прокси",
      reverse: "Обратный прокси",
      firewall: "Файрвол",
      connection: "Подключение",
      logs: "Логи",
      query: "Запросы",
      toast: "Уведомления",
      empty: "Пустые состояния",
      daterange: "Период",
      shader: "Шейдер",
      glass: "Стекло",
      nodes: "Узлы",
      auth: "Авторизация",
    },
    groups: {
      campaigns: "Кампании",
      analytics: "Аналитика",
      tools: "Инструменты",
      account: "Аккаунт",
    },
    inspector: {
      report: "Об отчёте",
      feedback: "О примерах",
      widgets: "О сетке",
      lists: "Как устроено",
      settings: "О настройках",
      market: "О каталоге",
      schema: "О разметке",
      drivers: "О драйверах",
      database: "О проводнике по базе",
      filters: "О фильтре",
      schedule: "О расписании",
      access: "О доступе",
      health: "О состоянии сервисов",
      palette: "Палитра команд",
      proxy: "О прокси",
      reverse: "Об обратном прокси",
      firewall: "О файрволе",
      connection: "О подключении",
      logs: "О логах",
      query: "О запросах",
      toast: "Об уведомлениях",
      empty: "О пустых экранах",
      daterange: "О периоде",
      shader: "Настройки растра",
      glass: "Настройки стекла",
      nodes: "Управление",
      preview: "Предпросмотр",
    },
  },
});
declare module "../src" {
  interface Register {
    locale: typeof ru;
  }
}

const en = defineLocale({
  code: "en",
  base: baseEn,
  messages: {
    switchTo: "Переключить на русский",
    pages: {
      all: "Components",
      form: "Editor",
      table: "All campaigns",
      tree: "Structure",
      charts: "Charts",
      traffic: "Click map",
      ranking: "Campaign ranking",
      feedback: "Forms and alerts",
      widgets: "Widgets",
      lists: "Lists and actions",
      settings: "Settings",
      market: "Marketplace",
      schema: "New table",
      drivers: "Drivers",
      database: "Database",
      filters: "Table filter",
      schedule: "Schedule and runs",
      access: "Access",
      health: "Service health",
      palette: "Command palette",
      proxy: "Proxies",
      reverse: "Reverse proxy",
      firewall: "Firewall",
      connection: "Connection",
      logs: "Logs",
      query: "Queries",
      toast: "Notifications",
      empty: "Empty states",
      daterange: "Date range",
      shader: "Shader",
      glass: "Glass",
      nodes: "Nodes",
      auth: "Sign in",
    },
    groups: {
      campaigns: "Campaigns",
      analytics: "Analytics",
      tools: "Tools",
      account: "Account",
    },
    inspector: {
      report: "About the report",
      feedback: "About the examples",
      widgets: "About the grid",
      lists: "How it works",
      settings: "About settings",
      market: "About the catalog",
      schema: "About the schema",
      drivers: "About drivers",
      database: "About the explorer",
      filters: "About the filter",
      schedule: "About schedules",
      access: "About access",
      health: "About service health",
      palette: "Command palette",
      proxy: "About proxies",
      reverse: "About the reverse proxy",
      firewall: "About the firewall",
      connection: "About connections",
      logs: "About logs",
      query: "About queries",
      toast: "About notices",
      empty: "About empty screens",
      daterange: "About the range",
      shader: "Dither settings",
      glass: "Glass settings",
      nodes: "Controls",
      preview: "Preview",
    },
  },
});

const key = "suno.locale";
export function useLanguage() {
  const [code, setCode] = useState(() => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  });
  const locale = code === "en" ? en : ru;
  useEffect(() => {
    document.documentElement.lang = locale.code;
  }, [locale]);
  function toggle() {
    const next = locale === en ? "ru" : "en";
    setCode(next);
    try {
      localStorage.setItem(key, next);
    } catch {
      /* Session only */
    }
  }
  return { locale, toggle };
}

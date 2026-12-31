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

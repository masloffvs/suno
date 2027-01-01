import { ConnectionFormDemo } from "./ConnectionFormDemo";
import { LogViewerDemo } from "./LogViewerDemo";
import { QueryEditorDemo } from "./QueryEditorDemo";
import { ToastDemo } from "./ToastDemo";
import { EmptyStateDemo } from "./EmptyStateDemo";
import { DateRangePickerDemo } from "./DateRangePickerDemo";
import { DatabaseExplorerDemo } from "./DatabaseExplorerDemo";
import { FilterBuilderDemo } from "./FilterBuilderDemo";
import { ScheduleDemo } from "./ScheduleDemo";
import { AccessDemo } from "./AccessDemo";
import { HealthStatusDemo } from "./HealthStatusDemo";
import { CommandPaletteDemo } from "./CommandPaletteDemo";
import { ProxyDemo } from "./ProxyDemo";
import { FirewallDemo } from "./FirewallDemo";
import { ReverseProxyDemo } from "./ReverseProxyDemo";

/** The demo pages that are only an example and a short note about it. */
export const kitPages = {
  firewall: {
    Demo: FirewallDemo,
    about: {
      ru: "Здесь ничего не фильтруется: правила применяет ваш сервер, и он же должен сам вернуть старые, если подтверждение не пришло. Перетащите правило или выключите SSH из офиса и посмотрите, что скажет страница.",
      en: "Nothing is filtered here: your server applies the rules, and it must restore the old ones by itself when no confirmation comes. Drag a rule, or switch off the office SSH rule and see what the page says.",
    },
  },
  proxy: {
    Demo: ProxyDemo,
    about: {
      ru: "Прокси и проверка здесь выдуманные: настоящую делает бэкенд, из браузера подключиться через произвольный прокси нельзя. Пароли в таблице не показываются, но копируются.",
      en: "The proxies and the check are made up: your backend does the real one, a browser cannot connect through an arbitrary proxy. Passwords are not drawn in the table but are copied.",
    },
  },
  reverse: {
    Demo: ReverseProxyDemo,
    about: {
      ru: "Маршруты, серверы, лимиты и сертификаты. Компоненты ничего не настраивают сами: изменения приходят вам, а в nginx или Traefik их пишет бэкенд.",
      en: "Routes, backends, limits and certificates. The components configure nothing by themselves: the changes come to you and your backend writes them to nginx or Traefik.",
    },
  },
  connection: {
    Demo: ConnectionFormDemo,
    about: {
      ru: "Поля зависят от драйвера, порт подставляется сам; вместо полей можно вставить строку подключения. Проверка здесь поддельная, настоящую делает бэкенд через onTest.",
      en: "The fields depend on the driver and the port is filled in; a connection string works instead. The test here is faked: your backend does the real one through onTest.",
    },
  },
  logs: {
    Demo: LogViewerDemo,
    about: {
      ru: "Лента следит за новыми записями, пока не прокрутишь вверх или не откроешь строку. Из 10 000 строк рисуются только видимые.",
      en: "The feed follows new entries until you scroll up or open a row. Of 10,000 lines only the visible ones are drawn.",
    },
  },
  query: {
    Demo: QueryEditorDemo,
    about: {
      ru: "Ctrl+Enter выполняет запрос, запрос из истории возвращается в поле. Данные выдуманы: демо понимает SELECT из orders, customers и products.",
      en: "Ctrl+Enter runs the query and a past one can be put back. The data is invented: the demo understands SELECT from orders, customers and products.",
    },
  },
  toast: {
    Demo: ToastDemo,
    about: {
      ru: "Пока курсор или фокус на уведомлении, время не идёт. F8 переводит фокус на новое, Escape закрывает.",
      en: "Time stops while the pointer or focus is on a notice. F8 moves focus to the newest, Escape closes it.",
    },
  },
  empty: {
    Demo: EmptyStateDemo,
    about: {
      ru: "Пустой экран объясняет, почему тут пусто, и предлагает следующий шаг.",
      en: "An empty screen says why it is empty and offers the next step.",
    },
  },
  daterange: {
    Demo: DateRangePickerDemo,
    about: {
      ru: "Быстрый период хранится как «последние 15 минут» и переводится в даты при каждом чтении. Свой период задаётся местным временем.",
      en: "A quick range is stored as “last 15 minutes” and turned into dates each time it is read. A custom one is entered in local time.",
    },
  },
  database: {
    Demo: DatabaseExplorerDemo,
    about: {
      ru: "Выдуманный магазин. coupons пустая, audit_log не загружается с первого раза, а monthly_sales — представление, поэтому его схема не редактируется.",
      en: "An invented shop. coupons is empty, audit_log fails the first time, and monthly_sales is a view, so its columns cannot be edited.",
    },
  },
  filters: {
    Demo: FilterBuilderDemo,
    about: {
      ru: "Поиск по таблице без SQL: операторы и поля зависят от типа колонки. Незаполненные условия не применяются; серверу готовые отдаёт readyConditions.",
      en: "Searching a table without SQL: operators and fields follow the column type. Unfinished conditions are ignored; readyConditions hands the finished ones to a server.",
    },
  },
  schedule: {
    Demo: ScheduleDemo,
    about: {
      ru: "Расписание проговаривается словами и показывает ближайшие запуски: по местному времени или по UTC. Запуски здесь поддельные; повтор и «Запустить сейчас» делает ваш бэкенд.",
      en: "The schedule is told in words with its next runs, in local time or in UTC. The runs here are faked: your backend does the real retry and “Run now”.",
    },
  },
  access: {
    Demo: AccessDemo,
    about: {
      ru: "Новый ключ показывается один раз, а последнего владельца нельзя удалить или понизить. Ключи и люди выдуманы; приглашение на адрес @fail.example покажет отказ сервера.",
      en: "A new key is shown once, and the last owner cannot be removed or demoted. The keys and people are invented; inviting an @fail.example address shows a server refusal.",
    },
  },
  health: {
    Demo: HealthStatusDemo,
    about: {
      ru: "Наведите на столбик или перейдите к полосе клавишей Tab и листайте стрелками. Проверка здесь поддельная: после неё всё снова работает.",
      en: "Point at a bar, or Tab to a strip and walk it with the arrows. The check is faked here: after it everything is up again.",
    },
  },
  palette: {
    Demo: CommandPaletteDemo,
    about: {
      ru: "Ctrl+K открывает поиск по всему: по началу слов, буквам по порядку и даже в другой раскладке. Недавние команды стоят сверху.",
      en: "Ctrl+K searches everything: by word starts, letters in order and even in the other keyboard layout. Recent commands stay on top.",
    },
  },
};

export const isKitPage = (page: string): page is keyof typeof kitPages =>
  page in kitPages;

import { useState } from "react";
import {
  ChartLine,
  Copy,
  Database,
  Download,
  FilePlus2,
  Pencil,
  ScrollText,
  Settings,
  UserPlus,
  Users,
} from "lucide-react";
import {
  Alert,
  Button,
  CommandPalette,
  CommandPaletteButton,
  Modal,
  Panel,
  useLocale,
  type Command,
} from "../src";

const ru = {
  title: "Палитра команд",
  help: "Нажмите Ctrl+K (⌘K на Mac) или кнопку. Попробуйте «нб», «экпорт», «download» или «jnxtn» (это «отчет» в английской раскладке).",
  modal: "Открыть диалог",
  modalTitle: "Другое окно",
  modalText: "Пока оно открыто, Ctrl+K палитру не открывает.",
  done: (name: string) => `Выполнено: ${name}`,
  demo: "Это демо: команды выдуманы и ничего не меняют.",
  renameTitle: "Переименовать проект",
  renameText: "Так команда открывает своё окно после закрытия палитры.",
  create: "Создать",
  go: "Перейти",
  people: "Команда",
  newReport: "Новый отчёт",
  newDatabase: "Новая база данных",
  rename: "Переименовать проект…",
  export: "Экспорт заказов в CSV",
  link: "Скопировать ссылку на страницу",
  reports: "Отчёты по продажам",
  logs: "Журнал событий",
  settings: "Настройки проекта",
  invite: "Пригласить участника",
  members: "Участники и роли",
  keys: {
    newReport: ["сводка", "create report"],
    newDatabase: ["подключение", "create database"],
    rename: "название rename",
    export: ["выгрузка", "скачать", "download"],
    link: "адрес url share",
    reports: ["выручка", "графики", "analytics"],
    logs: ["логи", "ошибки", "logs"],
    settings: "параметры preferences",
    invite: "добавить доступ invite",
    members: "права пользователи members",
  },
};

const en: typeof ru = {
  title: "Command palette",
  help: "Press Ctrl+K (⌘K on a Mac) or the button. Try “nr”, “exprt”, “download” or “csv”.",
  modal: "Open a dialog",
  modalTitle: "Another window",
  modalText: "While it is open, Ctrl+K does not open the palette.",
  done: (name) => `Done: ${name}`,
  demo: "This is a demo: the commands are invented and change nothing.",
  renameTitle: "Rename the project",
  renameText: "A command opens its own window once the palette has closed.",
  create: "Create",
  go: "Go to",
  people: "Team",
  newReport: "New report",
  newDatabase: "New database",
  rename: "Rename project…",
  export: "Export orders to CSV",
  link: "Copy a link to this page",
  reports: "Sales reports",
  logs: "Event log",
  settings: "Project settings",
  invite: "Invite a member",
  members: "Members and roles",
  keys: {
    newReport: ["summary", "create"],
    newDatabase: ["connection", "create"],
    rename: "title name",
    export: ["download", "save"],
    link: "address url share",
    reports: ["revenue", "charts", "analytics"],
    logs: ["errors", "history"],
    settings: "preferences options",
    invite: "add access",
    members: "permissions users people",
  },
};

export function CommandPaletteDemo() {
  const t = useLocale().code.startsWith("ru") ? ru : en;
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState<string[]>(["export", "logs"]);
  const [ran, setRan] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"other" | "rename" | null>(null);

  const command = (
    id: Exclude<keyof typeof ru.keys, "rename">,
    group: string,
    icon: Command["icon"],
    hint?: string,
  ): Command => ({
    id,
    title: t[id],
    group,
    keywords: t.keys[id],
    icon,
    hint,
    run: () => setRan(id),
  });
  const commands: Command[] = [
    command("newReport", t.create, <FilePlus2 />),
    command("newDatabase", t.create, <Database />),
    {
      id: "rename",
      title: t.rename,
      group: t.create,
      keywords: t.keys.rename,
      icon: <Pencil />,
      run: () => setDialog("rename"),
    },
    command("export", t.create, <Download />, "CSV"),
    command("link", t.create, <Copy />),
    command("reports", t.go, <ChartLine />),
    command("logs", t.go, <ScrollText />),
    command("settings", t.go, <Settings />),
    command("invite", t.people, <UserPlus />),
    command("members", t.people, <Users />),
  ];
  const done = commands.find((item) => item.id === ran);

  return (
    <div className="grid max-w-2xl gap-3">
      <Panel title={t.title}>
        <div className="space-y-3 px-4 pb-3">
          <p className="text-xs text-muted">{t.help}</p>
          <div className="flex flex-wrap gap-1.5">
            <CommandPaletteButton onClick={() => setOpen(true)} />
            <Button tone="secondary" onClick={() => setDialog("other")}>
              {t.modal}
            </Button>
          </div>
        </div>
      </Panel>
      {done && (
        <Alert
          tone="success"
          title={t.done(done.title)}
          onClose={() => setRan(null)}
        >
          {t.demo}
        </Alert>
      )}
      <CommandPalette
        commands={commands}
        open={open}
        onOpenChange={setOpen}
        recent={recent}
        onRecentChange={setRecent}
      />
      <Modal
        open={dialog !== null}
        title={dialog === "rename" ? t.renameTitle : t.modalTitle}
        onClose={() => setDialog(null)}
      >
        <p className="px-3 pb-3 text-xs text-muted">
          {dialog === "rename" ? t.renameText : t.modalText}
        </p>
      </Modal>
    </div>
  );
}

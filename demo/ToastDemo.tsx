import { useEffect, useRef, useState } from "react";
import { FileText, Trash2 } from "lucide-react";
import {
  Button,
  Drawer,
  IconButton,
  Modal,
  Panel,
  ToastProvider,
  useLocale,
  useToast,
} from "../src";

const ru = {
  kinds: "Виды уведомлений",
  info: "Сообщение",
  success: "Успех",
  error: "Ошибка",
  action: "С действием",
  saving: "Долгая операция",
  failing: "Операция с ошибкой",
  long: "Длинный текст",
  burst: "Пять сразу",
  clear: "Закрыть все",
  infoTitle: "Отчёт обновляется раз в час",
  successTitle: "Кампания запущена",
  successText: "Первые показы начнутся через несколько минут.",
  errorTitle: "Не удалось сохранить изменения",
  errorText: "Сервер не ответил. Изменения остались в редакторе.",
  retry: "Повторить",
  sent: "Ссылка отправлена",
  open: "Открыть",
  opened: "Здесь открылась бы ссылка",
  uploading: "Загружаем отчёт…",
  uploaded: "Отчёт загружен",
  publishing: "Публикуем кампанию…",
  refused: "Публикация не удалась",
  refusedText: "Не заполнен бюджет.",
  longTitle: "Экспорт «Сводка по всем кампаниям за прошлый квартал» готов",
  longText:
    "Файл report-2026-q4-all-campaigns-final-version.xlsx лежит в разделе «Загрузки» и будет доступен семь дней.",
  numbered: (n: number) => `Уведомление ${n}`,
  files: "Отмена удаления",
  remove: (name: string) => `Удалить ${name}`,
  removed: (name: string) => `Файл «${name}» удалён`,
  undo: "Отменить",
  restored: (name: string) => `Файл «${name}» возвращён`,
  empty: "Все файлы удалены.",
  names: ["Бриф.docx", "Смета.xlsx", "Макет.fig"],
  overlays: "Поверх окон",
  overlaysText:
    "Уведомления видны и нажимаются, когда открыт диалог или боковая панель.",
  modal: "Открыть диалог",
  drawer: "Открыть панель",
  modalTitle: "Диалог",
  drawerTitle: "Боковая панель",
};

const en: typeof ru = {
  kinds: "Kinds of notices",
  info: "Note",
  success: "Success",
  error: "Error",
  action: "With an action",
  saving: "Long operation",
  failing: "Failing operation",
  long: "Long text",
  burst: "Five at once",
  clear: "Close all",
  infoTitle: "The report refreshes every hour",
  successTitle: "Campaign launched",
  successText: "The first views will start in a few minutes.",
  errorTitle: "Could not save the changes",
  errorText: "The server did not answer. Your changes are still in the editor.",
  retry: "Try again",
  sent: "Link sent",
  open: "Open",
  opened: "The link would open here",
  uploading: "Uploading the report…",
  uploaded: "Report uploaded",
  publishing: "Publishing the campaign…",
  refused: "Publishing failed",
  refusedText: "The budget is empty.",
  longTitle: "The export “Summary of all campaigns of last quarter” is ready",
  longText:
    "The file report-2026-q4-all-campaigns-final-version.xlsx is in Downloads and stays there for seven days.",
  numbered: (n: number) => `Notice ${n}`,
  files: "Undo a removal",
  remove: (name: string) => `Delete ${name}`,
  removed: (name: string) => `“${name}” deleted`,
  undo: "Undo",
  restored: (name: string) => `“${name}” is back`,
  empty: "All files are deleted.",
  names: ["Brief.docx", "Estimate.xlsx", "Mockup.fig"],
  overlays: "Above overlays",
  overlaysText:
    "Notices stay visible and clickable while a dialog or a drawer is open.",
  modal: "Open a dialog",
  drawer: "Open a drawer",
  modalTitle: "Dialog",
  drawerTitle: "Drawer",
};

const useText = () => (useLocale().code.startsWith("ru") ? ru : en);

/** Stands in for the backend: answers after a while. */
function useLater() {
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const set = timers.current;
    return () => set.forEach(clearTimeout);
  }, []);
  return (run: () => void) => void timers.current.add(setTimeout(run, 2500));
}

function Kinds() {
  const t = useText();
  const toast = useToast();
  const later = useLater();
  const fail = () =>
    toast.error(t.errorTitle, {
      description: t.errorText,
      action: { label: t.retry, onClick: () => save() },
    });
  function save() {
    const id = toast.pending(t.uploading);
    later(() => toast.success(t.uploaded, { id }));
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      <Button tone="secondary" onClick={() => toast.info(t.infoTitle)}>
        {t.info}
      </Button>
      <Button
        tone="secondary"
        onClick={() =>
          toast.success(t.successTitle, { description: t.successText })
        }
      >
        {t.success}
      </Button>
      <Button tone="secondary" onClick={fail}>
        {t.error}
      </Button>
      <Button
        tone="secondary"
        onClick={() =>
          toast.info(t.sent, {
            action: { label: t.open, onClick: () => toast.info(t.opened) },
          })
        }
      >
        {t.action}
      </Button>
      <Button tone="secondary" onClick={save}>
        {t.saving}
      </Button>
      <Button
        tone="secondary"
        onClick={() => {
          const id = toast.pending(t.publishing);
          later(() =>
            toast.error(t.refused, { id, description: t.refusedText }),
          );
        }}
      >
        {t.failing}
      </Button>
      <Button
        tone="secondary"
        onClick={() =>
          toast.success(t.longTitle, { description: t.longText })
        }
      >
        {t.long}
      </Button>
      <Button
        tone="secondary"
        onClick={() => {
          for (let n = 1; n <= 5; n++) toast.info(t.numbered(n));
        }}
      >
        {t.burst}
      </Button>
      <Button tone="secondary" onClick={() => toast.dismiss()}>
        {t.clear}
      </Button>
    </div>
  );
}

function Files() {
  const t = useText();
  const toast = useToast();
  // Indices, so the names follow the language.
  const [gone, setGone] = useState<number[]>([]);
  function remove(index: number) {
    const name = t.names[index];
    setGone((list) => [...list, index]);
    toast.success(t.removed(name), {
      action: {
        label: t.undo,
        onClick: () => {
          setGone((list) => list.filter((item) => item !== index));
          toast.info(t.restored(name));
        },
      },
    });
  }
  if (gone.length === t.names.length)
    return <p className="text-xs text-muted">{t.empty}</p>;
  return (
    <ul className="space-y-1">
      {t.names.map(
        (name, index) =>
          !gone.includes(index) && (
            <li
              key={index}
              className="flex items-center gap-2 rounded-[10px] bg-paper px-2.5 py-1.5 text-xs"
            >
              <FileText size={14} aria-hidden="true" className="text-leaf" />
              <span className="mr-auto min-w-0 truncate">{name}</span>
              <IconButton label={t.remove(name)} onClick={() => remove(index)}>
                <Trash2 size={14} />
              </IconButton>
            </li>
          ),
      )}
    </ul>
  );
}

function Overlays() {
  const t = useText();
  const [open, setOpen] = useState<"modal" | "drawer" | null>(null);
  const close = () => setOpen(null);
  return (
    <>
      <p className="mb-2 text-xs text-muted">{t.overlaysText}</p>
      <div className="flex flex-wrap gap-1.5">
        <Button onClick={() => setOpen("modal")}>{t.modal}</Button>
        <Button tone="secondary" onClick={() => setOpen("drawer")}>
          {t.drawer}
        </Button>
      </div>
      <Modal open={open === "modal"} title={t.modalTitle} onClose={close}>
        <div className="px-3 pb-2">
          <Kinds />
        </div>
      </Modal>
      <Drawer
        id="toast-demo-drawer"
        open={open === "drawer"}
        title={t.drawerTitle}
        onClose={close}
      >
        <Kinds />
      </Drawer>
    </>
  );
}

function Page() {
  const t = useText();
  return (
    <div className="grid max-w-2xl gap-3">
      <Panel title={t.kinds}>
        <div className="px-4 pb-3">
          <Kinds />
        </div>
      </Panel>
      <Panel title={t.files}>
        <div className="px-4 pb-3">
          <Files />
        </div>
      </Panel>
      <Panel title={t.overlays}>
        <div className="px-4 pb-3">
          <Overlays />
        </div>
      </Panel>
    </div>
  );
}

export function ToastDemo() {
  return (
    <ToastProvider>
      <Page />
    </ToastProvider>
  );
}

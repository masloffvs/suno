import { Alert, Button, type AlertTone } from "../src";

export const alerts: { tone: AlertTone; title: string; text: string }[] = [
  {
    tone: "info",
    title: "Отчёт обновляется раз в час",
    text: "Последние клики могут появиться с задержкой.",
  },
  {
    tone: "success",
    title: "Кампания запущена",
    text: "Первые показы начнутся через несколько минут.",
  },
  {
    tone: "warning",
    title: "Бюджет почти закончился",
    text: "Осталось 8%. Без пополнения показы остановятся сегодня вечером.",
  },
  {
    tone: "danger",
    title: "Не удалось сохранить изменения",
    text: "Сервер не ответил. Изменения остались в редакторе.",
  },
];

export function AlertsDemo({
  closed,
  setClosed,
}: {
  closed: readonly AlertTone[];
  setClosed: (next: AlertTone[]) => void;
}) {
  const close = (tone: AlertTone) => setClosed([...closed, tone]);
  return (
    <div className="grid max-w-xl gap-2">
      {alerts
        .filter(({ tone }) => !closed.includes(tone))
        .map(({ tone, title, text }) => (
          <Alert
            key={tone}
            tone={tone}
            title={title}
            onClose={() => close(tone)}
            actions={
              tone === "danger" && (
                <Button tone="secondary" onClick={() => close(tone)}>
                  Повторить
                </Button>
              )
            }
          >
            {text}
          </Alert>
        ))}
      <Alert>Короткое сообщение без заголовка и кнопки закрытия.</Alert>
      {closed.length > 0 && (
        <div>
          <Button tone="secondary" onClick={() => setClosed([])}>
            Вернуть закрытые
          </Button>
        </div>
      )}
    </div>
  );
}

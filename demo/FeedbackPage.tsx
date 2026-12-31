import { useState } from "react";
import { MessageSquareWarning, Table2, TextCursorInput } from "lucide-react";
import { Tabs, type AlertTone } from "../src";
import { AlertsDemo, alerts } from "./AlertsDemo";
import { FieldsDemo } from "./FieldsDemo";
import { SortDemo } from "./SortDemo";
import type { Row } from "./rows";

export function FeedbackPage({ rows }: { rows: Row[] }) {
  const [tab, setTab] = useState<"fields" | "alerts" | "table" | "history">(
    "fields",
  );
  const [closed, setClosed] = useState<AlertTone[]>([]);
  return (
    <Tabs
      label="Примеры компонентов"
      value={tab}
      onChange={setTab}
      // The form keeps what was typed while another tab is open.
      keepMounted
      items={[
        {
          id: "fields",
          label: "Поля с ошибками",
          icon: <TextCursorInput size={14} />,
          content: <FieldsDemo />,
        },
        {
          id: "alerts",
          label: "Алерты",
          icon: <MessageSquareWarning size={14} />,
          badge: alerts.length - closed.length,
          content: <AlertsDemo closed={closed} setClosed={setClosed} />,
        },
        {
          id: "table",
          label: "Таблица с сортировкой",
          icon: <Table2 size={14} />,
          content: <SortDemo rows={rows} />,
        },
        { id: "history", label: "История", disabled: true, content: null },
      ]}
    />
  );
}

import { useState } from "react";
import { Bell, KeyRound, Settings2, TriangleAlert } from "lucide-react";
import {
  Button,
  ConfirmDialog,
  Input,
  SaveBar,
  SecretField,
  Segments,
  Select,
  SettingRow,
  SettingsGroup,
  SettingsLayout,
  Switch,
} from "../src";

type Section = "general" | "notify" | "keys" | "danger";
const initial = { name: "Склад", host: "warehouse.local", days: "90" };
const newKey = () => "sk_demo_" + crypto.randomUUID().replaceAll("-", "");

export function SettingsDemo() {
  const [section, setSection] = useState<Section>("general");
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [units, setUnits] = useState("ГБ");
  const [notify, setNotify] = useState({ full: true, offline: true, week: false });
  const [token, setToken] = useState(newKey);
  const [asking, setAsking] = useState<"key" | "delete" | null>(null);
  const [deleted, setDeleted] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const daysError = !/^[1-9]\d*$/.test(draft.days);
  const toggle = (id: keyof typeof notify, label: string) => (
    <Switch
      label={label}
      checked={notify[id]}
      onChange={(value) => setNotify({ ...notify, [id]: value })}
    />
  );

  return (
    <>
      <SettingsLayout<Section>
        label="Разделы настроек"
        value={section}
        onChange={setSection}
        sections={[
          {
            id: "general",
            label: "Общие",
            icon: <Settings2 size={14} />,
            marked: dirty,
            content: (
              <>
                <SettingsGroup title="Проект">
                  <SettingRow label="Название" wide>
                    {(control) => (
                      <Input
                        {...control}
                        value={draft.name}
                        onChange={(e) =>
                          setDraft({ ...draft, name: e.target.value })
                        }
                      />
                    )}
                  </SettingRow>
                  <SettingRow
                    label="Адрес сервера"
                    description="По нему подключаются устройства."
                    wide
                  >
                    {(control) => (
                      <Input
                        {...control}
                        value={draft.host}
                        onChange={(e) =>
                          setDraft({ ...draft, host: e.target.value })
                        }
                      />
                    )}
                  </SettingRow>
                  <SettingRow
                    label="Срок хранения, дней"
                    description="Старые записи удаляются сами."
                    wide
                  >
                    {(control) => (
                      <Input
                        {...control}
                        inputMode="numeric"
                        aria-invalid={daysError}
                        value={draft.days}
                        onChange={(e) =>
                          setDraft({ ...draft, days: e.target.value })
                        }
                      />
                    )}
                  </SettingRow>
                </SettingsGroup>
                <SettingsGroup
                  title="Отображение"
                  description="Применяется сразу."
                >
                  <SettingRow label="Единицы объёма">
                    <Segments
                      label="Единицы объёма"
                      values={["МБ", "ГБ", "ТБ"]}
                      value={units}
                      onChange={setUnits}
                    />
                  </SettingRow>
                  <SettingRow label="Часовой пояс">
                    {(control) => (
                      <Select {...control} defaultValue="msk">
                        <option value="msk">Москва, UTC+3</option>
                        <option value="utc">UTC</option>
                      </Select>
                    )}
                  </SettingRow>
                </SettingsGroup>
                <SaveBar
                  dirty={dirty}
                  error={daysError ? "Срок хранения: целое число дней" : ""}
                  onSave={() => {
                    if (!daysError) setSaved(draft);
                  }}
                  onReset={() => setDraft(saved)}
                />
              </>
            ),
          },
          {
            id: "notify",
            label: "Уведомления",
            icon: <Bell size={14} />,
            content: (
              <SettingsGroup
                title="Уведомления"
                footer="Переключатели сохраняются сразу."
              >
                <SettingRow
                  label="Диск почти заполнен"
                  description="Когда занято больше 90%."
                >
                  {toggle("full", "Диск почти заполнен")}
                </SettingRow>
                <SettingRow label="Устройство пропало из сети">
                  {toggle("offline", "Устройство пропало из сети")}
                </SettingRow>
                <SettingRow label="Сводка за неделю">
                  {toggle("week", "Сводка за неделю")}
                </SettingRow>
              </SettingsGroup>
            ),
          },
          {
            id: "keys",
            label: "Ключи",
            icon: <KeyRound size={14} />,
            content: (
              <SettingsGroup title="Ключ доступа">
                <SettingRow
                  label="Серверный ключ"
                  description="Не передавайте его в браузер."
                  wide
                >
                  <SecretField label="Серверный ключ" value={token} />
                </SettingRow>
                <SettingRow
                  label="Выпустить новый"
                  description="Старый сразу перестанет работать."
                >
                  <Button tone="secondary" onClick={() => setAsking("key")}>
                    Выпустить
                  </Button>
                </SettingRow>
              </SettingsGroup>
            ),
          },
          {
            id: "danger",
            label: "Опасная зона",
            icon: <TriangleAlert size={14} />,
            content: (
              <SettingsGroup title="Опасная зона" tone="danger">
                <SettingRow
                  label="Удалить проект"
                  description={
                    deleted
                      ? "Удалён (это демо, ничего не пропало)."
                      : "Вместе со всеми таблицами и файлами."
                  }
                >
                  <Button
                    tone="danger"
                    disabled={deleted}
                    onClick={() => setAsking("delete")}
                  >
                    Удалить
                  </Button>
                </SettingRow>
              </SettingsGroup>
            ),
          },
        ]}
      />
      <ConfirmDialog
        open={asking === "key"}
        title="Выпустить новый ключ?"
        confirm="Выпустить"
        onConfirm={() => setToken(newKey())}
        onClose={() => setAsking(null)}
      >
        Всё, что использует старый ключ, перестанет подключаться.
      </ConfirmDialog>
      <ConfirmDialog
        open={asking === "delete"}
        title="Удалить проект?"
        confirm="Удалить навсегда"
        phrase={saved.name}
        onConfirm={() => setDeleted(true)}
        onClose={() => setAsking(null)}
      >
        Таблицы и файлы нельзя будет восстановить.
      </ConfirmDialog>
    </>
  );
}

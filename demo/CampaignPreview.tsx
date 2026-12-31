import { Button, type DitherSettings } from "../src";
import { Badge } from "../src";
import { ImagePreview } from "./ImagePreview";
import type { Row } from "./rows";

export function CampaignPreview({
  value,
  settings,
  onEdit,
}: {
  value: Row;
  settings: DitherSettings;
  onEdit: () => void;
}) {
  return (
    <>
      <div aria-live="polite" className="px-3 py-2">
        <div className="flex items-center gap-2 text-xs text-muted">
          <Badge active={value.active}>
            {value.active ? "Активна" : "На паузе"}
          </Badge>
          {value.goal}
        </div>
        <p className="mt-1 wrap-anywhere text-lg font-medium tracking-tight">
          {value.name.trim() || "Без названия"}
        </p>
      </div>
      <div className="mx-2 mb-1 h-44 overflow-hidden rounded-2xl">
        <ImagePreview settings={settings} />
      </div>
      <div className="px-3 py-1">
        <Button tone="secondary" className="w-full" onClick={onEdit}>
          Настроить шейдер
        </Button>
      </div>
      <dl className="grid grid-cols-2 gap-3 p-4 text-xs tabular-nums">
        <dt className="text-muted">ID кампании</dt>
        <dd className="text-right">#{value.id}</dd>
        <dt className="text-muted">Клики</dt>
        <dd className="text-right">{value.clicks.toLocaleString("ru-RU")}</dd>
      </dl>
    </>
  );
}

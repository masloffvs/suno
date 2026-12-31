import { Segments, useLocale } from "../src";
import { portTypes } from "./node-values";

const keys = [
  ["Двойной клик", "добавить узел"],
  ["Провод в пустоту", "подходящие узлы"],
  ["Shift + рамка", "выделить несколько"],
  ["Ctrl + D", "дублировать"],
  ["Delete", "удалить"],
  ["Ctrl + Z / Y", "отменить / вернуть"],
];
const sizes = [6, 600, 3000, 10000];
export function NodeHelp({
  count,
  setCount,
}: {
  count: number;
  setCount: (count: number) => void;
}) {
  const { number } = useLocale();
  return (
    <div className="space-y-4 px-4 pb-3 text-xs">
      <div>
        <p className="mb-1.5 text-muted">Сколько узлов на холсте</p>
        <Segments
          label="Сколько узлов на холсте"
          values={sizes.map((size) => number(size))}
          value={number(count)}
          onChange={(name) =>
            setCount(sizes.find((size) => number(size) === name)!)
          }
        />
      </div>
      <dl className="space-y-1.5">
        {keys.map(([key, action]) => (
          <div key={key} className="flex justify-between gap-3">
            <dt className="font-medium">{key}</dt>
            <dd className="text-right text-muted">{action}</dd>
          </div>
        ))}
      </dl>
      <div>
        <p className="mb-1.5 text-muted">Соединяются порты одного цвета</p>
        <ul className="space-y-1.5">
          {Object.values(portTypes).map(({ label, color }) => (
            <li key={label} className="flex items-center gap-2">
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: color }}
              />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

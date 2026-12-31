import { useRef, useState, type FormEvent } from "react";
import {
  Alert,
  Button,
  Field,
  Input,
  Panel,
  PasswordInput,
  Select,
} from "../src";

const empty = { name: "", email: "", password: "", goal: "", budget: "" };
type Values = typeof empty;

/** In the order of the fields: the first failed one gets the focus. */
function validate(values: Values) {
  const errors: Partial<Values> = {};
  if (!values.name.trim()) errors.name = "Введи название";
  if (!values.email.trim()) errors.email = "Введи почту";
  else if (!/^\S+@\S+\.\S+$/.test(values.email.trim()))
    errors.email = "Похоже на опечатку. Пример: name@site.ru";
  if (!values.goal) errors.goal = "Выбери цель";
  const budget = Number(values.budget);
  if (values.budget && !(budget >= 500))
    errors.budget = "Минимальный бюджет — 500 ₽";
  if (values.password.length < 8)
    errors.password = `Нужно минимум 8 символов, сейчас ${values.password.length}`;
  return errors;
}

export function FieldsDemo() {
  const [values, setValues] = useState(empty);
  /** Errors stay hidden until the first attempt to send the form. */
  const [tried, setTried] = useState(false);
  const [saved, setSaved] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const errors = tried ? validate(values) : {};
  const count = Object.keys(errors).length;

  function set(patch: Partial<Values>) {
    setValues({ ...values, ...patch });
    setSaved(false);
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    const failed = Object.keys(validate(values));
    setTried(failed.length > 0);
    setSaved(!failed.length);
    if (failed.length)
      form.current?.querySelector<HTMLElement>(`[name=${failed[0]}]`)?.focus();
  }
  return (
    <Panel title="Новая кампания">
      <form
        ref={form}
        noValidate
        onSubmit={submit}
        className="grid max-w-xl gap-3 px-4 pt-1 pb-3 sm:grid-cols-2"
      >
        <Field label="Название" required error={errors.name}>
          {(control) => (
            <Input
              {...control}
              name="name"
              value={values.name}
              onChange={(event) => set({ name: event.target.value })}
            />
          )}
        </Field>
        <Field
          label="Почта"
          required
          hint="Сюда придёт отчёт"
          error={errors.email}
        >
          {(control) => (
            <Input
              {...control}
              name="email"
              type="email"
              autoComplete="off"
              value={values.email}
              onChange={(event) => set({ email: event.target.value })}
            />
          )}
        </Field>
        <Field label="Цель" required error={errors.goal}>
          {(control) => (
            <Select
              {...control}
              name="goal"
              value={values.goal}
              onChange={(event) => set({ goal: event.target.value })}
            >
              <option value="">Не выбрана</option>
              <option>Трафик</option>
              <option>Охват</option>
              <option>Продажи</option>
            </Select>
          )}
        </Field>
        <Field
          label="Бюджет, ₽"
          hint="Можно не указывать"
          error={errors.budget}
        >
          {(control) => (
            <Input
              {...control}
              name="budget"
              inputMode="numeric"
              value={values.budget}
              onChange={(event) =>
                set({ budget: event.target.value.replace(/\D/g, "") })
              }
            />
          )}
        </Field>
        <Field
          label="Пароль к отчёту"
          required
          hint="Минимум 8 символов"
          error={errors.password}
        >
          {(control) => (
            <PasswordInput
              {...control}
              name="password"
              autoComplete="new-password"
              value={values.password}
              onChange={(event) => set({ password: event.target.value })}
            />
          )}
        </Field>
        <div className="space-y-3 sm:col-span-2">
          {saved && (
            <Alert
              tone="success"
              title="Форма заполнена верно"
              onClose={() => setSaved(false)}
            >
              Это демо, данные никуда не отправлены.
            </Alert>
          )}
          <div className="flex items-center gap-3">
            <Button type="submit">Создать</Button>
            <Button
              tone="secondary"
              onClick={() => {
                setValues(empty);
                setTried(false);
                setSaved(false);
              }}
            >
              Очистить
            </Button>
            {count > 0 && (
              <span className="text-xs text-muted">
                Осталось исправить: {count}
              </span>
            )}
          </div>
        </div>
      </form>
    </Panel>
  );
}

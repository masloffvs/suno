import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { Input, Button, PasswordInput, CodeInput, ThemeToggle } from "../src";
import { Mark } from "./Mark";
import { AuthArtwork } from "./AuthArtwork";

const sample = {
  email: "demo@suno.example",
  password: "SunoDemo",
  code: "482619",
};
type Props = {
  dark: boolean;
  toggle: () => void;
  back: () => void;
  enter: () => void;
};
export function AuthPage({ dark, toggle, back, enter }: Props) {
  const [step, setStep] = useState<"login" | "code" | "success">("login");
  const [email, setEmail] = useState(sample.email);
  const [password, setPassword] = useState(sample.password);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const reduced = useReducedMotion();
  function reset() {
    setEmail(sample.email);
    setPassword(sample.password);
    setCode("");
    setError("");
    setStep("login");
  }
  function submit() {
    if (step === "login") {
      if (
        email.trim().toLowerCase() !== sample.email ||
        password !== sample.password
      ) {
        setError("Используй тестовую пару ниже.");
        return;
      }
      setPassword("");
      setStep("code");
    } else if (step === "code") {
      if (code !== sample.code) {
        setError("Код не совпадает. Попробуй ещё раз.");
        return;
      }
      setCode("");
      setStep("success");
    } else enter();
    setError("");
  }
  return (
    <main className="grid min-h-dvh bg-black p-1 md:grid-cols-[1fr_1.05fr] md:gap-1">
      <section className="card-surface flex flex-col bg-panel p-4 sm:p-6">
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={back}
            className="flex items-center gap-2 text-xs text-muted hover:text-ink"
          >
            <ArrowLeft size={15} />К демке
          </button>
          <ThemeToggle dark={dark} onToggle={toggle} />
        </header>
        <div className="grid flex-1 place-items-center py-10">
          <div className="w-full max-w-[320px]">
            <div className="mb-6 flex items-center gap-1.5 text-xl font-semibold tracking-tight">
              <span className="text-leaf">
                <Mark />
              </span>
              Suno
            </div>
            <motion.form
              key={step}
              initial={
                reduced ? false : { opacity: 0, y: 6, filter: "blur(4px)" }
              }
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
              autoComplete="off"
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
            >
              <div aria-live="polite">
                {step === "success" && (
                  <ShieldCheck className="mb-3 text-leaf" size={32} />
                )}
                <h1 className="text-2xl font-medium tracking-tight">
                  {step === "login"
                    ? "Вход в Suno"
                    : step === "code"
                      ? "Подтверди вход"
                      : "Вход выполнен"}
                </h1>
                <p className="mt-1 text-xs text-muted">
                  {step === "login"
                    ? "Демо · Используй только тестовые данные."
                    : step === "code"
                      ? "Шаг 2 из 2 · Введи тестовый код ниже."
                      : sample.email}
                </p>
              </div>
              {step === "login" && (
                <>
                  <label className="grid gap-1.5 text-xs">
                    Почта
                    <Input
                      type="email"
                      required
                      autoComplete="off"
                      className="h-9!"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setError("");
                      }}
                    />
                  </label>
                  <div className="grid gap-1.5 text-xs">
                    <label htmlFor="demo-password">Пароль</label>
                    <PasswordInput
                      id="demo-password"
                      autoComplete="new-password"
                      required
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError("");
                      }}
                    />
                  </div>
                </>
              )}
              {step === "code" && (
                <CodeInput
                  value={code}
                  invalid={!!error}
                  onChange={(next) => {
                    setCode(next);
                    setError("");
                  }}
                />
              )}
              {error && (
                <p role="alert" className="text-xs text-red-500">
                  {error}
                </p>
              )}
              <Button
                type="submit"
                className="h-9! w-full"
                disabled={step === "code" && code.length !== 6}
              >
                {step === "login"
                  ? "Продолжить"
                  : step === "code"
                    ? "Подтвердить"
                    : "Открыть кампании"}
                <ArrowRight size={15} />
              </Button>
              {step === "login" ? (
                <button
                  type="button"
                  onClick={reset}
                  className="flex w-full flex-wrap justify-between gap-1 rounded-xl bg-paper p-3 text-xs text-muted hover:text-ink"
                  title="Подставить тестовые данные"
                >
                  <span>{sample.email}</span>
                  <code>{sample.password}</code>
                </button>
              ) : (
                <>
                  {step === "code" && (
                    <div className="flex items-center justify-between rounded-xl bg-paper p-3 text-xs">
                      <span>Тестовый код</span>
                      <code className="text-sm tracking-widest">
                        {sample.code}
                      </code>
                    </div>
                  )}
                  <button
                    type="button"
                    className="text-xs text-muted hover:text-ink"
                    onClick={reset}
                  >
                    {step === "code" ? "Назад ко входу" : "Пройти заново"}
                  </button>
                </>
              )}
            </motion.form>
          </div>
        </div>
        <footer className="text-center text-[11px] text-muted">
          Проверка проходит в браузере. Письма не отправляются.
        </footer>
      </section>
      <AuthArtwork />
    </main>
  );
}

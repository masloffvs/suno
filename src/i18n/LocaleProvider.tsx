import { createContext, useContext, type ReactNode } from "react";
import type { Locale } from "./define-locale";
import { ru } from "./ru";

/**
 * Tells TypeScript which strings the application has:
 *
 *   declare module "suno-ui" {
 *     interface Register { locale: typeof en }
 *   }
 */
export interface Register {}
export type AppMessages = Register extends {
  locale: { messages: infer Messages extends object };
}
  ? Messages
  : {};

const LocaleContext = createContext<Locale<any>>(ru);

/** Sets the language of everything inside. Without it the kit speaks Russian. */
export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale<AppMessages>;
  children: ReactNode;
}) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export function useLocale(): Locale<AppMessages> {
  return useContext(LocaleContext);
}

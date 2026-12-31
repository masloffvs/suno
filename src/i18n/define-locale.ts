import type { SystemMessages } from "./en";

type Fn = (...args: any[]) => unknown;
export type DeepPartial<T> = T extends Fn
  ? T
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;
type Merge<A, B> = B extends Fn
  ? B
  : A extends Fn
    ? B
    : A extends object
      ? B extends object
        ? Omit<A, keyof B> & {
            [K in keyof B]: K extends keyof A ? Merge<A[K], B[K]> : B[K];
          }
        : B
      : B;

export type Locale<Messages extends object = {}> = {
  /** BCP 47 tag, such as "en" or "pt-BR". Numbers and dates follow it. */
  code: string;
  /** Strings of the kit itself. */
  system: SystemMessages;
  /** Strings of the application. */
  messages: Messages;
  number: (value: number, options?: Intl.NumberFormatOptions) => string;
  date: (value: Date | number, options?: Intl.DateTimeFormatOptions) => string;
};

const isGroup = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" &&
  value !== null &&
  Object.getPrototypeOf(value) === Object.prototype &&
  // A React element is a message, not a group of them.
  !("$$typeof" in value);

/** Copies `base` with `patch` on top; neither is changed. */
function merge(base: unknown, patch: unknown): unknown {
  if (patch === undefined) return base;
  if (!isGroup(base) || !isGroup(patch)) return patch;
  const result = { ...base };
  for (const key of Object.keys(patch))
    result[key] = merge(base[key], patch[key]);
  return result;
}

/** Intl formatters are slow to create, so each one is made once. */
function cached<Options, Format>(create: (options?: Options) => Format) {
  const made = new Map<string, Format>();
  return (options?: Options) => {
    const key = JSON.stringify(options) ?? "";
    if (!made.has(key)) made.set(key, create(options));
    return made.get(key)!;
  };
}

export function createLocale<Messages extends object>(
  code: string,
  system: SystemMessages,
  messages: Messages,
): Locale<Messages> {
  const numbers = cached(
    (options?: Intl.NumberFormatOptions) =>
      new Intl.NumberFormat(code, options),
  );
  const dates = cached(
    (options?: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat(code, options),
  );
  return {
    code,
    system,
    messages,
    number: (value, options) => numbers(options).format(value),
    date: (value, options) => dates(options).format(value),
  };
}

/**
 * Makes a locale out of another one. Whatever is left out comes from `base`,
 * and `base` itself stays as it was.
 */
export function defineLocale<
  Base extends object,
  Messages extends object = {},
>({
  code,
  base,
  system,
  messages,
}: {
  code: string;
  base: Locale<Base>;
  /** Changes to the strings of the kit. */
  system?: DeepPartial<SystemMessages>;
  /** Strings of the application, in any shape. */
  messages?: Messages;
}): Locale<Merge<Base, Messages>> {
  return createLocale(
    code,
    merge(base.system, system) as SystemMessages,
    merge(base.messages, messages) as Merge<Base, Messages> & object,
  ) as Locale<Merge<Base, Messages>>;
}

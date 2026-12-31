import { useRef, useState } from "react";
import {
  ApiKeys,
  Members,
  useLocale,
  type ApiKey,
  type Member,
} from "../src";

const texts = {
  ru: {
    keyNames: ["Сервер отчётов", "Мобильное приложение", "Старый скрипт"],
    people: ["Анна Примерова", "Борис Тестов", "Вера Образцова"],
    refused: "Демо-сервер отказал: адреса на fail.example не принимаются.",
  },
  en: {
    keyNames: ["Reports server", "Mobile app", "Old script"],
    people: ["Anna Example", "Boris Sample", "Vera Placeholder"],
    refused: "The demo server refused: fail.example addresses are not accepted.",
  },
};

const DAY = 86_400_000;
const wait = () => new Promise<void>((done) => setTimeout(done, 800));

/** A name is an index into the texts until someone types their own. */
type DemoKey = Omit<ApiKey, "name"> & { name: string | number };
type DemoMember = Omit<Member, "name"> & { name?: number };

const startKeys = (): DemoKey[] => {
  const now = Date.now();
  return [
    {
      id: "k1",
      name: 0,
      prefix: "sk_demo_0001",
      createdAt: now - 210 * DAY,
      lastUsedAt: now - DAY,
    },
    {
      id: "k2",
      name: 1,
      prefix: "sk_demo_0002",
      createdAt: now - 64 * DAY,
      lastUsedAt: now - 9 * DAY,
    },
    { id: "k3", name: 2, prefix: "sk_demo_0003", createdAt: now - 400 * DAY },
  ];
};

const startMembers: DemoMember[] = [
  { id: "m1", name: 0, email: "anna@example.com", role: "owner" },
  { id: "m2", name: 1, email: "boris@example.com", role: "admin" },
  { id: "m3", name: 2, email: "vera@example.com", role: "member" },
  {
    id: "m4",
    email: "newcomer@example.com",
    role: "viewer",
    pending: true,
  },
];

export function AccessDemo() {
  const t = texts[useLocale().code === "ru" ? "ru" : "en"];
  const [keys, setKeys] = useState(startKeys);
  const [members, setMembers] = useState(startMembers);
  const next = useRef(4);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-3">
      <ApiKeys
        keys={keys.map((key) => ({
          ...key,
          name:
            typeof key.name === "number" ? t.keyNames[key.name]! : key.name,
        }))}
        onCreate={async (name) => {
          await wait();
          const number = next.current++;
          const prefix = `sk_demo_${String(number).padStart(4, "0")}`;
          setKeys((old) => [
            { id: `k${number}`, name, prefix, createdAt: Date.now() },
            ...old,
          ]);
          // Not a key to anything: a real one comes from your server.
          return `${prefix}_THIS_IS_NOT_A_REAL_KEY`;
        }}
        onRevoke={async (id) => {
          await wait();
          setKeys((old) => old.filter((key) => key.id !== id));
        }}
      />
      <Members
        members={members.map((member) => ({
          ...member,
          name:
            member.name === undefined ? undefined : t.people[member.name],
        }))}
        onInvite={async (email, role) => {
          await wait();
          if (email.endsWith("@fail.example")) throw new Error(t.refused);
          const id = `m${next.current++}`;
          setMembers((old) => [...old, { id, email, role, pending: true }]);
        }}
        onRoleChange={async (id, role) => {
          await wait();
          setMembers((old) =>
            old.map((member) =>
              member.id === id ? { ...member, role } : member,
            ),
          );
        }}
        onRemove={async (id) => {
          await wait();
          setMembers((old) => old.filter((member) => member.id !== id));
        }}
      />
    </div>
  );
}

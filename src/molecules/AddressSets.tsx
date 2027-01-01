import { useId, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { Button } from "../atoms/Button";
import { IconButton } from "../atoms/IconButton";
import { Input } from "../atoms/Input";
import { useLocale } from "../i18n";
import { parseAddress, type AddressSet, type FirewallRule } from "./firewall";

function SetCard({
  set,
  uses,
  taken,
  onChange,
  onRemove,
}: {
  set: AddressSet;
  uses: number;
  taken: boolean;
  onChange: (set: AddressSet) => void;
  onRemove: () => void;
}) {
  const { system, number } = useLocale();
  const text = system.firewall;
  const [draft, setDraft] = useState("");
  const [wrong, setWrong] = useState(false);
  const name = set.name || text.unnamed;
  function add() {
    const values = draft.split(/[\s,;]+/).filter(Boolean);
    if (!values.length) return;
    const bad = values.filter((value) => !parseAddress(value));
    onChange({
      ...set,
      addresses: [
        ...new Set([
          ...set.addresses,
          ...values.filter((value) => parseAddress(value)),
        ]),
      ],
    });
    // What could not be read stays to be corrected.
    setDraft(bad.join(" "));
    setWrong(bad.length > 0);
  }
  return (
    <li className="space-y-2 rounded-xl bg-paper/60 p-2.5">
      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="text-muted">
          @
        </span>
        <Input
          aria-label={text.setName}
          aria-invalid={taken || !set.name}
          value={set.name}
          // Rules point at a name, so one in use stays as it is.
          readOnly={uses > 0}
          spellCheck={false}
          className="min-w-0 flex-1 font-mono aria-invalid:text-danger"
          onChange={(event) =>
            onChange({
              ...set,
              name: event.target.value.replace(/[^\p{L}\p{N}_-]/gu, ""),
            })
          }
        />
        <span className="whitespace-nowrap text-muted">
          {text.usedBy(number(uses))}
        </span>
        <IconButton
          label={uses ? text.setInUse : text.removeSet(name)}
          disabled={uses > 0}
          onClick={onRemove}
        >
          <Trash2 size={14} />
        </IconButton>
      </div>
      {taken && <p className="text-danger">{text.nameTaken}</p>}
      {set.addresses.length > 0 && (
        <ul className="flex flex-wrap gap-1">
          {set.addresses.map((address) => (
            <li
              key={address}
              className="flex items-center gap-1 rounded-full bg-line py-0.5 pr-0.5 pl-2 font-mono"
            >
              {address}
              <IconButton
                label={text.removeAddress(address)}
                onClick={() =>
                  onChange({
                    ...set,
                    addresses: set.addresses.filter((item) => item !== address),
                  })
                }
              >
                <X size={12} />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          add();
        }}
      >
        <Input
          aria-label={text.addTo(name)}
          aria-invalid={wrong}
          value={draft}
          placeholder="10.0.0.0/8, 2001:db8::/32"
          spellCheck={false}
          className="min-w-0 flex-1 font-mono aria-invalid:text-danger"
          onChange={(event) => {
            setDraft(event.target.value);
            setWrong(false);
          }}
        />
        <Button type="submit" tone="secondary">
          {text.add}
        </Button>
      </form>
      {wrong && (
        <p role="alert" className="text-danger">
          {text.addressProblems.address}
        </p>
      )}
    </li>
  );
}

/** Named lists of addresses for rules to point at. */
export function AddressSets({
  value,
  onChange,
  rules = [],
}: {
  value: readonly AddressSet[];
  onChange: (value: AddressSet[]) => void;
  /** To tell which sets are in use. */
  rules?: readonly FirewallRule[];
}) {
  const id = useId();
  const { system } = useLocale();
  const text = system.firewall;
  const uses = (name: string) =>
    rules.filter((rule) =>
      [rule.source, rule.destination].includes("@" + name),
    ).length;
  return (
    <section
      aria-labelledby={id}
      className="card-surface min-w-0 space-y-3 overflow-hidden bg-panel p-4 text-xs"
    >
      <h2 id={id} className="text-[13px] font-semibold">
        {text.sets}
      </h2>
      {!value.length && <p className="text-muted">{text.noSets}</p>}
      <ul className="space-y-2">
        {value.map((set, i) => (
          <SetCard
            key={set.id}
            set={set}
            uses={set.name ? uses(set.name) : 0}
            taken={
              !!set.name &&
              value.slice(0, i).some((other) => other.name === set.name)
            }
            onChange={(next) =>
              onChange(value.map((item) => (item.id === set.id ? next : item)))
            }
            onRemove={() =>
              onChange(value.filter((item) => item.id !== set.id))
            }
          />
        ))}
      </ul>
      <Button
        tone="secondary"
        onClick={() =>
          onChange([
            ...value,
            { id: crypto.randomUUID(), name: "", addresses: [] },
          ])
        }
      >
        <Plus size={13} />
        {text.addSet}
      </Button>
    </section>
  );
}

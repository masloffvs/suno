import { useLocale } from "../i18n";
import { driverLogos } from "./driver-logos";

const link = "font-medium text-leaf hover:underline";

/** Whose the logos are: put it where the app tells about itself. */
export function DriverCredits() {
  const { system } = useLocale();
  const text = system.drivers.credits;
  return (
    <section className="space-y-2 text-xs text-muted">
      <h3 className="font-semibold text-ink">{text.title}</h3>
      <p>{text.trademarks}</p>
      <ul className="space-y-1">
        {Object.entries(driverLogos).map(([id, logo]) => (
          <li key={id}>
            <span className="text-ink">
              {logo.title}
              {id === "victoriametrics" && ", VictoriaLogs"}
            </span>
            : {logo.owner} ·{" "}
            <a
              href={logo.terms ?? logo.source}
              target="_blank"
              rel="noreferrer"
              className={link}
            >
              {logo.terms ? text.terms : text.source}
            </a>
          </li>
        ))}
      </ul>
      <p>
        {text.icons}{" "}
        <a
          href="https://simpleicons.org"
          target="_blank"
          rel="noreferrer"
          className={link}
        >
          Simple Icons
        </a>{" "}
        (CC0-1.0; Apache Kafka: Apache-2.0).
      </p>
      <p>{text.own}</p>
    </section>
  );
}

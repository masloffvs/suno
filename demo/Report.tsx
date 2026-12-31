import { lazy, Suspense, useState, Component, type ReactNode } from "react";
import { LoadingPage, Button } from "../src";
import type { Row } from "./rows";
const loaders = {
  traffic: () => import("./Traffic"),
  ranking: () => import("./Ranking"),
  charts: () => import("./Charts"),
};
type ReportId = keyof typeof loaders;
class Boundary extends Component<{ children: ReactNode; retry: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div role="alert" className="flex items-center gap-3 text-xs">
        Не удалось загрузить отчёт
        <Button onClick={this.props.retry}>Повторить</Button>
      </div>
    ) : (
      this.props.children
    );
  }
}
function report(id: ReportId) {
  return lazy(async () => {
    // Simulate data latency in the UI kit. Production code splitting still loads the real module.
    const [page] = await Promise.all([
      loaders[id](),
      new Promise((resolve) => setTimeout(resolve, 1300)),
    ]);
    return page;
  });
}
export function Report({ id, rows }: { id: ReportId; rows: Row[] }) {
  const [attempt, set] = useState(() => ({ page: report(id), key: 0 }));
  const Page = attempt.page;
  return (
    <Boundary
      key={attempt.key}
      retry={() => set({ page: report(id), key: attempt.key + 1 })}
    >
      <Suspense
        fallback={
          <LoadingPage
            stage={
              {
                traffic: "Подготовка карты кликов…",
                ranking: "Подготовка рейтинга…",
                charts: "Подготовка графиков…",
              }[id]
            }
          />
        }
      >
        <Page rows={rows} />
      </Suspense>
    </Boundary>
  );
}

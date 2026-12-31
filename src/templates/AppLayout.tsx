import { WorkspaceStack, type WorkspaceLayer } from "./WorkspaceStack";
import { useState, useId, type ReactNode } from "react";
import { PanelRightOpen, Maximize2, Minimize2, X } from "lucide-react";
import { IconButton } from "../atoms/IconButton";
import { useLocale } from "../i18n";

type Props = {
  layers?: WorkspaceLayer[];
  navigation: ReactNode;
  title: ReactNode;
  actions?: ReactNode;
  inspector: ReactNode;
  inspectorTitle: string;
  /** Starts with the right panel closed; its button in the header opens it. */
  defaultInspectorClosed?: boolean;
  children: ReactNode;
};
export function AppLayout({
  layers = [],
  navigation,
  title,
  actions,
  inspector,
  inspectorTitle,
  defaultInspectorClosed = false,
  children,
}: Props) {
  const [closed, setClosed] = useState(defaultInspectorClosed);
  const { system } = useLocale();
  const [expanded, setExpanded] = useState(false);
  const [mobile, setMobile] = useState(false);
  const id = useId();
  function close() {
    setClosed(true);
    setMobile(false);
    setExpanded(false);
  }
  return (
    <div
      className="flex h-dvh gap-1 overflow-hidden bg-black py-1 pr-1 text-ink"
      onKeyDown={(e) => {
        if (e.key === "Escape" && !e.defaultPrevented) {
          if (layers.length) return;
          else if (expanded) setExpanded(false);
          else if (mobile) close();
        }
      }}
    >
      <div
        className="flex"
        onClickCapture={(e) => {
          if (
            (e.target as Element).closest(
              "nav button[aria-current],nav button[title]:not([aria-expanded])",
            )
          )
            setMobile(false);
        }}
      >
        {navigation}
      </div>
      <WorkspaceStack layers={layers}>
        <main
          className={`card-surface min-w-0 flex-1 flex-col overflow-y-auto bg-workspace @container flex`}
        >
          <header className="sticky top-0 z-10 flex min-h-11 flex-wrap items-center justify-between gap-1 bg-workspace px-3 py-2">
            <h1 className="flex items-center gap-2 text-sm font-medium">
              {title}
            </h1>
            <div className="ml-auto flex items-center gap-2">
              {actions}
              <div className={closed ? "" : "lg:hidden"}>
                <IconButton
                  label={inspectorTitle}
                  aria-controls={id}
                  onClick={() => {
                    setClosed(false);
                    setMobile(
                      window.matchMedia("(max-width: 63.999rem)").matches,
                    );
                  }}
                >
                  <PanelRightOpen size={16} />
                </IconButton>
              </div>
            </div>
          </header>
          <div className="relative grow space-y-3 px-2 pb-3 @md:px-4">
            {children}
          </div>
        </main>
        <aside
          id={id}
          aria-label={inspectorTitle}
          className="suno-inspector card-surface min-w-0 shrink-0 overflow-x-hidden overflow-y-auto bg-panel"
          data-expanded={expanded}
          data-closed={closed}
          data-mobile={mobile}
          inert={closed}
        >
          <div className="suno-inspector-body">
            <div className="sticky top-0 z-10 flex h-11 items-center gap-1 bg-panel px-3">
              <h2 className="mr-auto text-sm font-medium">{inspectorTitle}</h2>
              <div className="hidden lg:flex">
                <IconButton
                  label={
                    expanded ? system.inspector.shrink : system.inspector.expand
                  }
                  onClick={() => setExpanded(!expanded)}
                >
                  {expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                </IconButton>
              </div>
              <IconButton label={system.inspector.close} onClick={close}>
                <X size={16} />
              </IconButton>
            </div>
            {inspector}
          </div>
        </aside>
      </WorkspaceStack>
    </div>
  );
}

import { LoaderCircle } from "lucide-react";

export function LoadingPage({ stage }: { stage: string }) {
  return (
    <div
      role="status"
      className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center text-xs text-muted"
    >
      <LoaderCircle
        aria-hidden="true"
        size={24}
        className="motion-safe:animate-spin text-leaf"
      />
      {stage}
    </div>
  );
}

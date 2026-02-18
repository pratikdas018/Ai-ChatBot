// Reusable loading indicator shown during async chat and auth operations.
import { cn } from "@/utils/cn";

interface LoaderProps {
  label?: string;
  className?: string;
}

export default function Loader({ label = "Loading", className }: LoaderProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-3 rounded-full border border-slate-700/70 bg-slate-900/70 px-4 py-2 text-sm text-slate-200 backdrop-blur",
        className,
      )}
    >
      <span className="inline-flex gap-1">
        <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-300 [animation-delay:-0.3s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-300 [animation-delay:-0.15s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-cyan-300" />
      </span>
      <span className="mono text-xs tracking-wide text-slate-300">{label}</span>
    </div>
  );
}

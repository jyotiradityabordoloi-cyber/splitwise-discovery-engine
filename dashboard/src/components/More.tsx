import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

/** One row that opens to show the full details. */
export function More({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <details className="group/more border-b border-line">
      <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 py-4 [&::-webkit-details-marker]:hidden">
        <span><span className="block text-[18px] font-bold leading-snug">{title}</span><span className="block text-[15px] text-muted">{note}</span></span>
        <ChevronDown size={20} className="ml-auto shrink-0 transition-transform group-open/more:rotate-180" aria-hidden />
      </summary>
      <div className="pb-8 pt-2">{children}</div>
    </details>
  );
}

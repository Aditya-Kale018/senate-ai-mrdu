import React, { useState } from "react";
import { ChevronDown, ChevronUp, BookOpen } from "lucide-react";

export default function SourcesDrawer({ citations }) {
  const [open, setOpen] = useState(false);

  if (!Array.isArray(citations) || citations.length === 0) {
    return null;
  }

  return (
    <div className="mt-4 border-t border-senate-border pt-3">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-senate-secondary hover:text-senate-dark transition-colors"
      >
        <BookOpen className="w-3.5 h-3.5" />
        <span>Sources ({citations.length})</span>
        {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {open && (
        <ul className="mt-2 space-y-2">
          {citations.map((c, idx) => (
            <li
              key={`${c.chunk_id || "src"}-${idx}`}
              className="rounded-lg border border-senate-border bg-white/60 p-2.5 text-xs"
            >
              <div className="font-semibold text-senate-dark">
                [{c.chunk_id}] {c.source_title}
              </div>
              {c.quote_or_summary && (
                <p className="mt-1 text-senate-text leading-relaxed">{c.quote_or_summary}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

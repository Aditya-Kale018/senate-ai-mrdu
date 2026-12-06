import { X } from "lucide-react";
import { splitMarkdownBlocks } from "@/utils/aiContent";

export default function AnalysisModal({ open, title = "Full Analysis", content, onClose }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 py-6">
      <button type="button" aria-label="Close full analysis" className="absolute inset-0 bg-senate-dark/50" onClick={onClose} />
      <div className="relative w-full max-w-3xl max-h-[86vh] bg-senate-card border-[1.5px] border-senate-border rounded-card shadow-solid-lg overflow-hidden">
        <div className="flex items-center justify-between gap-4 p-5 border-b-[1.5px] border-senate-border bg-senate-card">
          <div>
            <div className="font-mono-caps">AI Content</div>
            <h2 className="text-2xl font-bold tracking-tight mt-1">{title}</h2>
          </div>
          <button type="button" onClick={onClose} className="btn-outline btn-sm !px-3" aria-label="Close">
            <X className="w-4 h-4" strokeWidth={2.5} />
          </button>
        </div>
        <div className="p-6 overflow-y-auto max-h-[calc(86vh-98px)] ai-markdown">
          <MarkdownContent content={content} />
        </div>
      </div>
    </div>
  );
}

function MarkdownContent({ content }) {
  const blocks = splitMarkdownBlocks(content);
  if (!blocks.length) return <p>No analysis available.</p>;

  return blocks.map((block, index) => {
    if (/^#{1,3}\s/.test(block)) {
      return <h3 key={index}>{block.replace(/^#{1,3}\s/, "")}</h3>;
    }
    if (/^[-*]\s/m.test(block)) {
      return (
        <ul key={index}>
          {block.split(/\n/).filter(Boolean).map((item, i) => (
            <li key={i}>{item.replace(/^[-*]\s/, "")}</li>
          ))}
        </ul>
      );
    }
    if (/^\d+\.\s/m.test(block)) {
      return (
        <ol key={index}>
          {block.split(/\n/).filter(Boolean).map((item, i) => (
            <li key={i}>{item.replace(/^\d+\.\s/, "")}</li>
          ))}
        </ol>
      );
    }
    return <p key={index}>{block}</p>;
  });
}

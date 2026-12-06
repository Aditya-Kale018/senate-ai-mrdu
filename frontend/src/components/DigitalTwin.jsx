import { useMemo, useCallback } from "react";
import ReactFlow, { Background, Controls, Handle, Position, MarkerType } from "reactflow";
import "reactflow/dist/style.css";
import { Briefcase, Coins, Users, Megaphone, Scale, Rocket } from "lucide-react";

const iconMap = {
  startup: Rocket, ceo: Briefcase, finance: Coins, hiring: Users, gtm: Megaphone, legal: Scale,
};

function TwinNode({ data }) {
  const Icon = iconMap[data.kind] || Briefcase;
  const isCore = data.kind === "startup" || data.kind === "ceo";
  const badgeColor = data.state === "thinking" ? "bg-senate-primary animate-pulse" : data.state === "done" ? "bg-senate-primary" : data.state === "failed" ? "bg-senate-danger" : "bg-white";
  return (
    <div
      data-testid={`twin-node-${data.kind}`}
      className={`relative px-5 py-4 border-[1.5px] border-senate-border shadow-solid ${isCore ? "bg-senate-dark text-white" : "bg-senate-card text-senate-text"} min-w-[190px]`}
      style={{ borderRadius: 16 }}
    >
      <Handle type="target" position={Position.Top} className="!bg-senate-border !w-2 !h-2 !border-none" />
      <div className="absolute -top-3 -right-3 w-6 h-6 border-[1.5px] border-senate-border rounded-full flex items-center justify-center shadow-solid-sm">
        <span className={`w-2 h-2 rounded-full ${badgeColor}`} />
      </div>
      <div className="flex items-center gap-3">
        <div className={`w-9 h-9 border-[1.5px] border-senate-border flex items-center justify-center ${isCore ? "bg-senate-primary" : "bg-senate-bg"}`} style={{ borderRadius: 8 }}>
          <Icon className={`w-4 h-4 ${isCore ? "text-senate-dark" : "text-senate-text"}`} strokeWidth={2} />
        </div>
        <div>
          <div className={`text-[9px] font-bold uppercase tracking-widest ${isCore ? "text-white/60" : "text-senate-secondary"}`}>{data.kind}</div>
          <div className="text-[14px] font-bold leading-tight">{data.label}</div>
        </div>
      </div>
      {typeof data.score === "number" && (
        <div className={`mt-3 flex items-center justify-between border-t-[1.5px] pt-2 ${isCore ? "border-white/20" : "border-senate-border/20"}`}>
          <span className="text-[9px] font-bold uppercase tracking-widest opacity-70">Score</span>
          <span className="text-[16px] font-bold tabular-nums">{data.score}</span>
        </div>
      )}
      <Handle type="source" position={Position.Bottom} className="!bg-senate-border !w-2 !h-2 !border-none" />
      <Handle type="source" position={Position.Right} id="r" className="!bg-senate-border !w-2 !h-2 !border-none" />
      <Handle type="target" position={Position.Left} id="l" className="!bg-senate-border !w-2 !h-2 !border-none" />
    </div>
  );
}

const nodeTypes = { twin: TwinNode };

export default function DigitalTwin({ founder, outputs, status }) {
  const nodes = useMemo(() => [
    { id: "startup", type: "twin", position: { x: 380, y: 20 }, data: { kind: "startup", label: founder?.startup_name || "Startup", state: "done" } },
    { id: "ceo", type: "twin", position: { x: 380, y: 180 }, data: { kind: "ceo", label: "CEO Agent", state: status?.ceo } },
    { id: "finance", type: "twin", position: { x: 40, y: 360 }, data: { kind: "finance", label: "Finance", score: outputs?.finance?.score, state: status?.finance } },
    { id: "hiring", type: "twin", position: { x: 265, y: 360 }, data: { kind: "hiring", label: "Hiring", score: outputs?.hiring?.score, state: status?.hiring } },
    { id: "gtm", type: "twin", position: { x: 490, y: 360 }, data: { kind: "gtm", label: "GTM", score: outputs?.gtm?.score, state: status?.gtm } },
    { id: "legal", type: "twin", position: { x: 715, y: 360 }, data: { kind: "legal", label: "Legal", score: outputs?.legal?.score, state: status?.legal } },
  ], [founder, outputs, status]);

  const edges = useMemo(() => {
    const dashed = { style: { stroke: "#242424", strokeWidth: 1.5, strokeDasharray: "4 4" } };
    const solid = { style: { stroke: "#242424", strokeWidth: 1.5 }, animated: true, markerEnd: { type: MarkerType.ArrowClosed, color: "#242424" } };
    return [
      { id: "e1", source: "startup", target: "ceo", ...solid },
      { id: "e2", source: "ceo", target: "finance", ...solid },
      { id: "e3", source: "ceo", target: "hiring", ...solid },
      { id: "e4", source: "ceo", target: "gtm", ...solid },
      { id: "e5", source: "ceo", target: "legal", ...solid },
      { id: "e6", source: "finance", sourceHandle: "r", target: "hiring", targetHandle: "l", ...dashed },
      { id: "e7", source: "hiring", sourceHandle: "r", target: "gtm", targetHandle: "l", ...dashed },
      { id: "e8", source: "gtm", sourceHandle: "r", target: "legal", targetHandle: "l", ...dashed },
    ];
  }, []);

  const onInit = useCallback((rf) => rf.fitView({ padding: 0.15 }), []);

  return (
    <div className="w-full h-[560px] rounded-card border-[1.5px] border-senate-border shadow-solid overflow-hidden bg-senate-card grid-pattern" data-testid="digital-twin">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onInit={onInit}
        fitView
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#24242422" gap={32} size={1} />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}

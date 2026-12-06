import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from "recharts";

export default function HealthRadar({ finance, hiring, market, legal }) {
  const data = [
    { metric: "Finance", value: finance ?? 0 },
    { metric: "Hiring", value: hiring ?? 0 },
    { metric: "Market", value: market ?? 0 },
    { metric: "Legal", value: legal ?? 0 },
  ];
  return (
    <div className="w-full h-[320px]" data-testid="health-radar-chart">
      <ResponsiveContainer>
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="#242424" strokeDasharray="2 3" strokeOpacity={0.3} />
          <PolarAngleAxis
            dataKey="metric"
            tick={{ fill: "#111111", fontSize: 12, fontFamily: "Inter", fontWeight: 700, letterSpacing: "0.05em" }}
          />
          <PolarRadiusAxis
            angle={90}
            domain={[0, 100]}
            tick={{ fill: "#5C5C5C", fontSize: 10 }}
            stroke="#242424"
            strokeOpacity={0.15}
            axisLine={false}
          />
          <Radar
            dataKey="value"
            stroke="#242424"
            strokeWidth={1.5}
            fill="#B6F55A"
            fillOpacity={0.55}
            isAnimationActive
            animationDuration={900}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

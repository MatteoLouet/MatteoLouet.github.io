import { CartesianGrid, ReferenceArea, ReferenceLine, Scatter, ScatterChart, XAxis, YAxis } from "recharts";
import { ChartContainer, type ChartConfig } from "@/components/evilcharts/ui/recharts-chart";
import { ChartTooltip } from "@/components/evilcharts/ui/recharts-tooltip";
import { data, verdictOf, type TestEngine } from "@/data";
import { useStore } from "@/state";
import { Legend, Plate, Swatch } from "./Plate";
import { useTr } from "@/i18n";

const W = data.meta.window;

const makeScatterConfig = (tr: <T,>(en: T, fr: T) => T) =>
  ({
    imminent: { label: tr("Truly imminent", "Panne réellement imminente"), colors: { light: ["var(--red)"] } },
    healthy: { label: tr("Truly healthy", "Réellement sain"), colors: { light: ["var(--blue)"] } },
  }) satisfies ChartConfig;

type Point = TestEngine & { wrong: boolean; alarm: boolean };

function Dot(props: { cx?: number; cy?: number; payload?: Point }) {
  const { cx = 0, cy = 0, payload } = props;
  if (!payload) return null;
  const color = payload.y ? "var(--red)" : "var(--blue)";
  return (
    <g>
      {payload.wrong && <circle cx={cx} cy={cy} r={10} fill="none" stroke="var(--ink)" strokeWidth={0.9} />}
      <circle
        cx={cx}
        cy={cy}
        r={5}
        fill={payload.alarm ? color : "var(--paper)"}
        stroke={color}
        strokeWidth={1.5}
        fillOpacity={payload.wrong ? 1 : 0.85}
      />
      {payload.wrong && (
        <text x={cx + 13} y={cy + 4} fontSize={10} fill="var(--ink-2)" className="num">
          {payload.rul}
        </text>
      )}
    </g>
  );
}

const VERDICT_FR: Record<string, string> = { detected: "panne détectée", missed: "panne manquée", "false alarm": "fausse alarme", quiet: "sain, silencieux" };

function PointTip({ active, payload }: { active?: boolean; payload?: { payload: Point }[] }) {
  const tr = useTr();
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  const verdict = verdictOf(p, data.threshold.chosen);
  return (
    <div className="rounded-tile border border-hair bg-sheet px-2.5 py-1.5 text-xs shadow-xl">
      <div className="font-medium text-ink">{tr("Engine", "Moteur")} {p.unit}</div>
      <div className="num text-dim">
        {p.rul} {tr("flights left", "vols restants")} · score <span className="text-ink">{p.score.toFixed(3)}</span>
      </div>
      <div className={p.y ? "text-red" : "text-dim"}>{tr(verdict, VERDICT_FR[verdict] ?? verdict)}</div>
    </div>
  );
}

export function Errors() {
  const tr = useTr();
  const { threshold } = useStore();
  const points: Point[] = data.test.map((e) => {
    const verdict = verdictOf(e, threshold);
    return { ...e, alarm: e.score >= threshold, wrong: verdict === "missed" || verdict === "false alarm" };
  });
  const wrong = points.filter((p) => p.wrong);
  const far = wrong.length ? Math.max(...wrong.map((p) => Math.abs(p.rul - W))) : 0;
  const early = points.filter((p) => p.wrong && p.y === 0).map((p) => p.rul - W);
  const earlyText = early.length ? tr(`The ${early.length} false alarms came ${Math.min(...early)}–${Math.max(...early)} flights early.`, `Les ${early.length} fausses alarmes sont arrivées ${Math.min(...early)} à ${Math.max(...early)} vols trop tôt.`) : "";

  return (
    <Plate
      id="errors"
      n="09"
      kicker={tr("Errors", "Erreurs")}
      title={
        <>
          {tr(<>The mistakes are <em className="serif">near misses</em>.</>, <>Les erreurs sont <em className="serif">à un cheveu</em>.</>)}
        </>
      }
      caption={tr(`Model score vs. how many flights each engine really had left. All ${wrong.length} mistakes are within ${far} flights of the ${W}-flight line. ${earlyText}`, `Score du modèle face au nombre de vols qu’il restait réellement à chaque moteur. Les ${wrong.length} erreurs sont toutes à moins de ${far} vols de la ligne des ${W} vols. ${earlyText}`)}
    >
      <div className="mb-2 text-[12px] text-dim">{tr("model score", "score du modèle")}</div>
      <div className="h-[300px] w-full sm:h-[340px]">
        <ChartContainer config={makeScatterConfig(tr)} className="aspect-auto h-full w-full">
          <ScatterChart margin={{ top: 12, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid strokeDasharray="2 4" stroke="var(--hair)" />
            <ReferenceArea x1={0} x2={W} fill="var(--red)" fillOpacity={0.05} />
            <XAxis
              type="number"
              dataKey="rul"
              domain={[0, 150]}
              ticks={[0, W, 50, 100, 150]}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
            />
            <YAxis
              type="number"
              dataKey="score"
              domain={[0, 1]}
              ticks={[0, 0.25, 0.5, 0.75, 1]}
              tickFormatter={(v: number) => (v === 0 ? "0" : v === 1 ? "1" : String(v).replace(/^0/, ""))}
              tickLine={false}
              axisLine={false}
              width={30}
            />
            <ReferenceLine x={W} stroke="var(--red)" strokeDasharray="3 3" strokeWidth={0.8} />
            <ReferenceLine
              y={threshold}
              stroke="var(--ink)"
              strokeWidth={0.8}
              label={{ value: tr(`alarm ≥ ${threshold.toFixed(3)}`, `alarme ≥ ${threshold.toFixed(3).replace(".", ",")}`), position: "insideTopRight", fill: "var(--ink-2)", fontSize: 11 }}
            />
            <ChartTooltip cursor={false} content={<PointTip />} />
            <Scatter data={points} shape={<Dot />} isAnimationActive={false} />
          </ScatterChart>
        </ChartContainer>
      </div>
      <div className="mt-2 text-right text-[12px] text-dim">{tr("flights really left →", "vols réellement restants →")}</div>
      <div className="mt-4">
        <Legend
          items={[
            { swatch: <Swatch color="var(--red)" round />, label: tr("really about to fail", "réellement en fin de vie") },
            { swatch: <Swatch color="var(--blue)" round />, label: tr("really healthy", "réellement sain") },
            { swatch: <Swatch color="var(--ink-2)" round hollow />, label: tr("filled = alarm · ring = mistake", "plein = alarme · anneau = erreur") },
          ]}
        />
      </div>

    </Plate>
  );
}

import { StoreProvider, useStore } from "@/state";
import { useTr } from "@/i18n";
import { Aging } from "./components/Aging";
import { Alarm } from "./components/Alarm";
import { Conclusion } from "./components/Conclusion";
import { Correlation } from "./components/Correlation";
import { Dock } from "./components/Dock";
import { Errors } from "./components/Errors";
import { Hero } from "./components/Hero";
import { Lives } from "./components/Lives";
import { Models } from "./components/Models";
import { SensorMap } from "./components/SensorMap";
import { SideNav } from "./components/SideNav";
import { Simulator } from "./components/Simulator";
import { TestGrid } from "./components/TestGrid";
import { Wear } from "./components/Wear";
import { Weights } from "./components/Weights";

export default function App() {
  return (
    <StoreProvider>
      <Site />
    </StoreProvider>
  );
}

/** Choix entre la version courte et l'analyse complète. */
function Version() {
  const tr = useTr();
  const { full, setFull } = useStore();
  const item = (on: boolean) =>
    `min-h-[44px] cursor-pointer rounded-full px-4 text-[13px] transition-colors ${on ? "bg-ink text-paper!" : "text-ink-2 hover:text-ink"}`;
  return (
    <div className="mt-16 flex flex-wrap items-center gap-x-5 gap-y-3">
      <div role="group" aria-label={tr("Length of the analysis", "Longueur de l’analyse")} className="inline-flex rounded-full border border-hair bg-sheet p-1">
        <button type="button" aria-pressed={!full} onClick={() => setFull(false)} className={item(!full)}>{tr("Key steps", "L’essentiel")}</button>
        <button type="button" aria-pressed={full} onClick={() => setFull(true)} className={item(full)}>{tr("Full analysis", "Analyse complète")}</button>
      </div>
      <p className="text-[13px] text-dim">
        {full ? tr("All 12 steps of the project.", "Les 12 étapes du projet.") : tr("5 of the project’s 12 steps.", "5 des 12 étapes du projet.")}
      </p>
    </div>
  );
}

function Site() {
  const { full } = useStore();
  return (
    <>
      <SideNav />
      <main className="mx-auto w-full max-w-[880px] px-4 pb-48 sm:px-8">
        <Hero />
        <Version />
        {full && <SensorMap />}
        {full && <Lives />}
        <Wear />
        {full && <Correlation />}
        <Models />
        {full && <Weights />}
        <Alarm />
        <TestGrid />
        {full && <Errors />}
        {full && <Aging />}
        <Simulator />
        {full && <Conclusion />}
      </main>
      <Dock />
    </>
  );
}

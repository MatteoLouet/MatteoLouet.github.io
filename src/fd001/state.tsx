import { createContext, use, useEffect, useMemo, useState, type ReactNode } from "react";
import { data } from "@/data";

export type DockMode = "none" | "sensor" | "threshold";

type Section = { id: string; n: string; label: string; fr: string; dock: DockMode };

const SECTIONS: Section[] = [
  { id: "top", n: "00", label: "Turbofan", fr: "Turboréacteur", dock: "none" },
  { id: "engine", n: "01", label: "Sensors", fr: "Capteurs", dock: "sensor" },
  { id: "label", n: "02", label: "Target", fr: "Cible", dock: "none" },
  { id: "signal", n: "03", label: "Drift", fr: "Dérive", dock: "sensor" },
  { id: "overlap", n: "04", label: "Correlation", fr: "Corrélation", dock: "none" },
  { id: "models", n: "05", label: "Models", fr: "Modèles", dock: "none" },
  { id: "weights", n: "06", label: "Key sensors", fr: "Capteurs clés", dock: "none" },
  { id: "decision", n: "07", label: "Threshold", fr: "Seuil", dock: "threshold" },
  { id: "test", n: "08", label: "Test", fr: "Test", dock: "threshold" },
  { id: "errors", n: "09", label: "Errors", fr: "Erreurs", dock: "threshold" },
  { id: "aging", n: "10", label: "Over time", fr: "Dans le temps", dock: "threshold" },
  { id: "simulate", n: "11", label: "Try it", fr: "Essayer", dock: "threshold" },
  { id: "conclusion", n: "12", label: "Conclusion", fr: "Conclusion", dock: "none" },
];

/** Version courte : les étapes affichées par défaut. Le reste s'ouvre avec « Analyse complète ». */
const SHORT = ["top", "signal", "models", "decision", "test", "simulate"];

export const KEPT = data.sensors.filter((s) => s.kept).sort((a, b) => Math.abs(b.r!) - Math.abs(a.r!));

type Store = {
  threshold: number;
  setThreshold: (v: number) => void;
  sensor: string;
  setSensor: (id: string) => void;
  active: string;
  sections: Section[];
  full: boolean;
  setFull: (v: boolean) => void;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [threshold, setThreshold] = useState(data.threshold.chosen);
  const [sensor, setSensor] = useState("s11");
  const [active, setActive] = useState("top");
  const [full, setFull] = useState(false);
  const sections = useMemo(
    () => SECTIONS.filter((s) => full || SHORT.includes(s.id)).map((s, i) => ({ ...s, n: String(i).padStart(2, "0") })),
    [full],
  );

  useEffect(() => {
    const nodes = sections.map((s) => document.getElementById(s.id));
    const update = () => {
      const line = window.innerHeight * 0.55;
      let current = sections[0].id;
      nodes.forEach((node, i) => {
        if (node && node.getBoundingClientRect().top <= line) current = sections[i].id;
      });
      setActive(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [sections]);

  const value = useMemo(
    () => ({ threshold, setThreshold, sensor, setSensor, active, sections, full, setFull }),
    [threshold, sensor, active, sections, full],
  );
  return <StoreContext value={value}>{children}</StoreContext>;
}

export function useStore() {
  const store = use(StoreContext);
  if (!store) throw new Error("useStore must be used inside <StoreProvider>");
  return store;
}

import { useEffect, useRef, useState } from "react";
import FeedingScene from "./FeedingScene";
import MealsScene from "./MealsScene";
import BudgetScene from "./BudgetScene";
import { familyApps } from "./family-apps";
import "./family-rhythm.css";

import { excludedRecipe, healthRecord, initialPlan, revisedPlan, replacementRecipe, shrimpRecipe } from "./family-flow-data";

const apps = [
  { id: "health", number: "01", Component: FeedingScene },
  { id: "meals", number: "02", Component: MealsScene },
  { id: "finance", number: "03", Component: BudgetScene },
] as const;

const removedCost = initialPlan.budgetTotal - revisedPlan.budgetTotal;
const steps = [
  { duration: 1600, label: "记下忌口", text: "女儿的早晚奶点已记好，再补一条过敏记录。" },
  { duration: 1200, label: "核对配料", text: `餐食读到「${healthRecord.allergen}过敏」，开始筛选家常菜。` },
  { duration: 1050, label: "筛掉花生", text: `${excludedRecipe.name}含${healthRecord.allergen}，在候选清单里划掉。` },
  { duration: 1550, label: "排好七餐", text: `周二、周五吃${shrimpRecipe.name}，七餐合成这份菜单。` },
  { duration: 2350, label: "算好菜钱", text: `按这份菜单，四样食材预计 ${initialPlan.budgetTotal} 元，其中虾占 ${removedCost} 元。` },
  { duration: 1950, label: "新增忌口", text: "菜单和预算都已排好，家人又记下了「虾过敏」。" },
  { duration: 1500, label: "找出虾菜", text: `餐食重新核对，划掉周二、周五的${shrimpRecipe.name}。` },
  { duration: 1850, label: "更新采购", text: `这两餐改成${replacementRecipe.name}，采购清单随之划去虾的 ${removedCost} 元。` },
  { duration: 2750, label: "更新预算", text: `仍是七餐，预计菜钱从 ${initialPlan.budgetTotal} 元降到 ${revisedPlan.budgetTotal} 元。` },
] as const;
const complete = steps.length - 1;

export default function FamilyRhythm() {
  const surface = useRef<HTMLElement>(null);
  const [phase, setPhase] = useState(complete);
  const [reduced, setReduced] = useState<boolean | null>(null);
  const [visible, setVisible] = useState(false);
  const clock = useRef({ beat: -1, remaining: 0 });
  const playing = visible && reduced === false;

  useEffect(() => {
    const node = surface.current;
    if (!node) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = typeof IntersectionObserver === "undefined";
    function updateVisibility() {
      setVisible(inView && !document.hidden);
    }
    function updateMotion() {
      setReduced(preference.matches);
      setPhase(preference.matches ? complete : 0);
    }
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .08;
      updateVisibility();
    }, { threshold: .08 });
    observer?.observe(node);
    document.addEventListener("visibilitychange", updateVisibility);
    preference.addEventListener("change", updateMotion);
    updateMotion();
    updateVisibility();
    return () => {
      observer?.disconnect();
      preference.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (clock.current.beat !== phase) clock.current = { beat: phase, remaining: steps[phase].duration };
    if (!playing) return;
    const current = clock.current;
    const start = performance.now();
    const timeout = window.setTimeout(() => setPhase(value => (value + 1) % steps.length), current.remaining);
    return () => {
      window.clearTimeout(timeout);
      current.remaining = Math.max(0, current.remaining - (performance.now() - start));
    };
  }, [phase, playing]);

  const step = steps[phase];
  return (
    <figure className="care-flow" ref={surface} aria-label="健康记录、餐食与财务的跨 App 联动示例"
      data-phase={phase} data-hydrated={reduced !== null} data-motion={reduced !== false ? "static" : playing ? "running" : "paused"}>
      <div className="flow-track">
        {apps.map(({ id, number, Component }) => {
          const generated = id === "health" || phase >= (id === "meals" ? 1 : 4);
          const active = id === "health" ? [0, 1, 5, 6].includes(phase)
            : id === "meals" ? [1, 2, 3, 6, 7].includes(phase) : [4, 7, 8].includes(phase);
          return (
            <section key={id} className="flow-card" data-app={id} data-generated={generated} data-active={active} aria-labelledby={`flow-app-${id}`}>
              <div className="flow-app-head">
                <span className="flow-app-no" aria-hidden="true">{number}</span>
                <h3 id={`flow-app-${id}`}>{familyApps[id].name}</h3>
              </div>
              <div className="flow-app-body">{generated && <Component phase={phase} />}</div>
            </section>
          );
        })}
      </div>
      <figcaption className="flow-caption-strip">
        <span className="flow-caption-step">{step.label}</span>
        <span key={phase} className="flow-caption-line">{step.text}</span>
      </figcaption>
    </figure>
  );
}

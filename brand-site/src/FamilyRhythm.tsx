import { useEffect, useRef, useState } from "react";
import FeedingScene from "./FeedingScene";
import MealsScene from "./MealsScene";
import BudgetScene from "./BudgetScene";
import "./family-rhythm.css";

import { budgetTotal, excludedRecipe, healthRecord, weekMenu } from "./family-flow-data";

const apps = [
  { id: "health", name: "护护健康记录", number: "01", Component: FeedingScene },
  { id: "meals", name: "护护餐食", number: "02", Component: MealsScene },
  { id: "finance", name: "家庭财务", number: "03", Component: BudgetScene },
] as const;

const steps = [
  { duration: 3200, label: "日常记录", text: `连续 ${healthRecord.feedingDates.length} 天的早晚奶点，留在女儿的喂养档案里。` },
  { duration: 3300, label: "识别配料", text: `餐食读到她的过敏原「${healthRecord.allergen}」，在候选菜谱中找到了同一项配料。` },
  { duration: 3400, label: "筛选菜谱", text: `${excludedRecipe.name}被移出，留下家里常吃的三道菜。` },
  { duration: 3800, label: "排好一周", text: `三道家常菜轮换排成 ${weekMenu.length} 餐，整周菜单一起交给家庭财务。` },
  { duration: 3500, label: "合并用量", text: "财务把七餐里重复出现的食材加在一起，按上次买菜的价格估算。" },
  { duration: 4800, label: "预算预测", text: `按这份菜单采购，鸡肉、番茄和大米三样食材预计共 ${budgetTotal} 元。` },
] as const;
const complete = steps.length - 1;

export default function FamilyRhythm() {
  const surface = useRef<HTMLElement>(null);
  const [phase, setPhase] = useState(complete);
  const [reduced, setReduced] = useState(true);
  const [visible, setVisible] = useState(false);
  const clock = useRef({ beat: -1, remaining: 0 });
  const playing = visible && !reduced;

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
      data-phase={phase} data-motion={reduced ? "static" : playing ? "running" : "paused"}>
      <div className="flow-track">
        {apps.map(({ id, name, number, Component }) => {
          const active = id === "health" ? phase <= 2 : id === "meals" ? phase >= 1 && phase <= 4 : phase >= 4;
          return (
            <section key={id} className="flow-card" data-app={id} data-active={active} aria-labelledby={`flow-app-${id}`}>
              <div className="flow-app-head">
                <span className="flow-app-no" aria-hidden="true">{number}</span>
                <h3 id={`flow-app-${id}`}>{name}</h3>
              </div>
              <div className="flow-app-body"><Component phase={phase} /></div>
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

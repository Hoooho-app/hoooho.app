import { Fragment, useEffect, useRef, useState } from "react";
import FeedingScene from "./FeedingScene";
import MealsScene from "./MealsScene";
import BudgetScene from "./BudgetScene";
import "./family-rhythm.css";

import { budgetTotal, excludedRecipe, healthRecord, menuLines, shoppingList, weekMenu } from "./family-flow-data";

const apps = [
  { id: "health", name: "护护健康记录", number: "01", Component: FeedingScene },
  { id: "meals", name: "护护餐食", number: "02", Component: MealsScene },
  { id: "finance", name: "家庭财务", number: "03", Component: BudgetScene },
] as const;

const links = [
  { id: "health-meals", payload: healthRecord.allergen + "过敏", phase: 1, label: "AI 读取过敏原，筛选菜谱" },
  { id: "meals-finance", payload: weekMenu.length + " 餐用量", phase: 3, label: "AI 拆解菜单，合并食材用量" },
] as const;

const firstDish = menuLines[0];
const chicken = shoppingList[0];
const chickenMeals = weekMenu.filter(meal => meal.recipe.ingredients.some(item => item.name === chicken.name));
const chickenPerMeal = chickenMeals[0].recipe.ingredients.find(item => item.name === chicken.name)!.grams;

const steps = [
  { duration: 3100, title: "从女儿平时怎么吃开始", fields: [`连续 ${healthRecord.feedingDates.length} 天`, `早 ${healthRecord.morning}、晚 ${healthRecord.evening} 喝奶`, "归入平时喂养规律"] },
  { duration: 3700, title: "把过敏记录变成选菜条件", fields: [`已记录${healthRecord.allergen}过敏`, "匹配菜谱配料", `移出${excludedRecipe.name}`] },
  { duration: 3300, title: "常吃的菜，优先排进菜单", fields: [firstDish.recipe.name, `近三周吃过 ${firstDish.recipe.timesServed} 次`, `本周安排 ${firstDish.days.length} 餐`] },
  { duration: 3800, title: "把七餐菜单拆成一份采购清单", fields: [`${chickenMeals.length} 餐用到${chicken.name}`, `每餐 ${chickenPerMeal} 克`, `合计 ${chicken.grams} 克`] },
  { duration: 3300, title: "财务用参考单价折算下周菜钱", fields: [`${chicken.grams} 克${chicken.name}`, `${chicken.jin} 斤 × ${chicken.pricePerJin} 元/斤`, `${chicken.subtotal} 元`] },
  { duration: 4600, title: "从喂养记录，到下周的菜钱", fields: [`避开${healthRecord.allergen}`, `排好 ${weekMenu.length} 餐`, `三样食材预计 ${budgetTotal} 元`] },
] as const;
const complete = steps.length - 1;

export default function FamilyRhythm() {
  const surface = useRef<HTMLElement>(null);
  const [phase, setPhase] = useState(complete);
  const [reduced, setReduced] = useState(true);
  const [visible, setVisible] = useState(false);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const clock = useRef({ beat: -1, remaining: 0 });
  const playing = visible && !reduced && !keyboardFocus;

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
      data-phase={phase} data-motion={reduced ? "static" : playing ? "running" : "paused"}
      onFocusCapture={event => setKeyboardFocus(event.target.matches(":focus-visible"))}
      onBlurCapture={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setKeyboardFocus(false);
      }}>
      <div className="flow-track">
        {apps.map(({ id, name, number, Component }, index) => {
          const link = links[index];
          const active = phase === complete || Math.abs(phase - 2 * index) <= 1;
          return (
            <Fragment key={id}>
              <section className="flow-card" data-app={id} data-active={active} aria-labelledby={`flow-app-${id}`}>
                <div className="flow-app-head">
                  <span className="flow-app-no" aria-hidden="true">{number}</span>
                  <h3 id={`flow-app-${id}`}>{name}</h3>
                </div>
                <div className="flow-app-body"><Component phase={phase} /></div>
              </section>
              {link && <div className="flow-bridge" data-link={link.id} data-active={phase === link.phase}
                role="img" aria-label={link.label}>
                <span className="flow-wire" data-payload={link.payload} aria-hidden="true">
                  <span className="flow-node">AI</span><span className="flow-particle" />
                </span>
              </div>}
            </Fragment>
          );
        })}
      </div>
      <figcaption className="flow-conversion">
        <span className="flow-conversion-label">家庭管家 AI · 联动示例</span>
        <strong className="flow-conversion-title">{step.title}</strong>
        <div className="flow-conversion-equation" key={phase}>
          {step.fields.map((field, i) => <Fragment key={field}>
            {i > 0 && <i className="flow-equation-arrow" aria-hidden="true">→</i>}
            <span className="flow-operand">{field}</span>
          </Fragment>)}
        </div>
      </figcaption>
    </figure>
  );
}

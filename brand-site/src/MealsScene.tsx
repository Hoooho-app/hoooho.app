import FlowIcon, { type FlowIconName } from "./FlowIcon";
import { excludedRecipe, healthRecord, initialPlan, replacementRecipe, revisedPlan, shrimpRecipe } from "./family-flow-data";

const recipeIcons: Record<string, FlowIconName> = {
  "番茄鸡肉饭": "chicken-rice",
  "鸡肉粥": "porridge",
  [replacementRecipe.name]: "tomato-rice",
  [shrimpRecipe.name]: "shrimp-rice",
};

function MatchedIngredient({ dish, allergen, highlight = true }: { dish: string; allergen: string; highlight?: boolean }) {
  const start = dish.indexOf(allergen);
  if (start < 0) return <>{dish}</>;
  return <>{dish.slice(0, start)}<mark className="flow-keyword" data-highlight={highlight}>{allergen}</mark>{dish.slice(start + allergen.length)}</>;
}

export default function MealsScene({ phase }: { phase: number }) {
  const { allergen, secondAllergen } = healthRecord;
  const scheduled = phase >= 3;
  const revised = phase >= 7;
  const menu = revised ? revisedPlan : initialPlan;
  const mode = phase === 1 ? "extract" : phase === 2 || phase === 6 ? "exclude" : "applied";
  const peanutName = <MatchedIngredient dish={excludedRecipe.name} allergen={allergen} highlight={phase <= 2} />;

  let status = <>已避开{allergen}</>;
  if (phase === 1) status = <>匹配过敏原 <mark className="flow-keyword" data-highlight="true">{allergen}</mark></>;
  if (phase === 6) status = <>新增过敏原 <mark className="flow-keyword" data-highlight="true">{secondAllergen}</mark></>;
  if (revised) status = <>已调整周二、周五的菜</>;

  return (
    <div className="flow-sheet" data-view={revised ? "revised" : phase === 6 ? "revision" : scheduled ? "menu" : "candidates"}>
      <h4 className="flow-scene-title">下周吃什么</h4>
      <div className="flow-meal-ai" data-mode={mode}>
        <span className="flow-ai-name"><FlowIcon name="spark" />AI<span className="flow-support-only"> 配餐</span></span>
        <span className="flow-ai-status">{status}</span>
      </div>
      <ul className="flow-rows flow-peanut-candidate">
        <li className="flow-row" data-recipe={excludedRecipe.name} data-decision={phase >= 2 ? "removed" : "matched"}>
          <FlowIcon name="noodles" />
          <span className="flow-row-main"><b>{phase >= 2 ? <s>{peanutName}</s> : peanutName}</b></span>
          <span className="flow-row-value">{phase >= 2 ? "未入选" : <>含<mark className="flow-keyword" data-highlight="true">{allergen}</mark></>}</span>
        </li>
      </ul>
      <div className="flow-week" data-plan={revised ? "revised" : "initial"} data-selected={scheduled}
        role="group" aria-label={scheduled ? "已选整周七餐菜单" : "待排入菜单的家常菜"}>
        <div className="flow-week-head">
          <FlowIcon name="week" /><b>{scheduled ? "一周菜单" : "家常菜"}</b>
          <strong>{scheduled ? menu.weekMenu.length + " 餐" : menu.menuLines.length + " 道"}</strong>
        </div>
        <ul className="flow-rows">
          {initialPlan.menuLines.map(({ recipe: original, days }, index) => {
            const slot = days.join("");
            const activeRecipe = menu.menuLines[index].recipe;
            const changed = activeRecipe !== original;
            const crossed = phase >= 6 && original === shrimpRecipe;
            return (
              <li key={slot} className="flow-row" data-slot={slot} data-recipe={activeRecipe.name}
                data-decision={changed ? "replaced" : crossed ? "removed" : undefined}>
                <FlowIcon name={recipeIcons[activeRecipe.name]} />
                <span className="flow-row-main">
                  <b className="flow-original-dish">{crossed
                    ? <s><MatchedIngredient dish={original.name} allergen={secondAllergen} highlight={phase === 6} /></s>
                    : original.name}</b>
                  {changed && <span className="flow-replacement-name">{activeRecipe.name}</span>}
                </span>
                <span className={scheduled ? "flow-row-value flow-days" : "flow-row-value"}>
                  {scheduled ? days.map(day => <span key={day} className="flow-day" aria-label={"周" + day}>{day}</span>)
                    : <><span className="flow-support-only">近三周 </span>{original.timesServed} 次</>}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

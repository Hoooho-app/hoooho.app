import FlowIcon, { type FlowIconName } from "./FlowIcon";
import { excludedRecipe, healthRecord, initialPlan, replacementRecipe, revisedPlan, shrimpRecipe } from "./family-flow-data";

const recipeIcons: Record<string, FlowIconName> = {
  "番茄鸡肉饭": "chicken-rice",
  "鸡肉粥": "porridge",
  [replacementRecipe.name]: "tomato-rice",
  [shrimpRecipe.name]: "shrimp-rice",
};

function MatchedIngredient({ dish, allergen }: { dish: string; allergen: string }) {
  const start = dish.indexOf(allergen);
  if (start < 0) return <>{dish}</>;
  return <>{dish.slice(0, start)}<mark className="flow-keyword" data-highlight="true">{allergen}</mark>{dish.slice(start + allergen.length)}</>;
}

export default function MealsScene({ phase }: { phase: number }) {
  const { allergen, secondAllergen } = healthRecord;
  const scheduled = phase >= 3;
  const revised = phase >= 7;
  const menu = revised ? revisedPlan : initialPlan;
  const mode = phase === 1 ? "extract" : phase === 2 || phase === 6 ? "exclude" : "applied";
  const peanutName = <MatchedIngredient dish={excludedRecipe.name} allergen={allergen} />;

  let status = <>已剔除{excludedRecipe.name}</>;
  if (phase === 1) status = <>匹配过敏原 <mark className="flow-keyword" data-highlight="true">{allergen}</mark></>;
  if (phase === 6) status = <>新增过敏原 <mark className="flow-keyword" data-highlight="true">{secondAllergen}</mark></>;
  if (revised) status = <>虾饭已换成{replacementRecipe.name}</>;

  return (
    <div className="flow-sheet" data-view={revised ? "revised" : phase === 6 ? "revision" : scheduled ? "menu" : "candidates"}>
      <h4 className="flow-scene-title">{scheduled ? "下周吃什么" : "家里的候选菜"}</h4>
      <div className="flow-meal-ai" data-mode={mode}>
        <span className="flow-ai-name"><FlowIcon name="spark" />AI<span className="flow-support-only"> 配餐</span></span>
        <span className="flow-ai-status">{status}</span>
      </div>
      {scheduled ? (
        <div className="flow-week" data-plan={revised ? "revised" : "initial"} data-selected="true" role="group" aria-label="已选整周七餐菜单">
          <div className="flow-week-head"><FlowIcon name="week" /><b>一周菜单</b><strong>{menu.weekMenu.length} 餐</strong></div>
          <ul className="flow-rows">
            {menu.menuLines.map(({ recipe, days }) => {
              const removed = phase === 6 && recipe.name === shrimpRecipe.name;
              const replaced = revised && recipe.name === replacementRecipe.name;
              return (
                <li key={days.join("")} className="flow-row" data-recipe={recipe.name} data-decision={removed ? "removed" : replaced ? "replaced" : undefined}>
                  <FlowIcon name={recipeIcons[recipe.name]} />
                  <span className="flow-row-main"><b>{removed ? <s><MatchedIngredient dish={recipe.name} allergen={secondAllergen} /></s> : recipe.name}</b></span>
                  <span className="flow-row-value flow-days">{days.map(day => <span key={day} className="flow-day" aria-label={"周" + day}>{day}</span>)}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <ul className="flow-rows flow-candidates">
          <li className="flow-row" data-recipe={excludedRecipe.name} data-decision={phase === 2 ? "removed" : "matched"}>
            <FlowIcon name="noodles" />
            <span className="flow-row-main"><b>{phase === 2 ? <s>{peanutName}</s> : peanutName}</b></span>
            <span className="flow-row-value">{phase === 2 ? "已剔除" : <>含<mark className="flow-keyword" data-highlight="true">{allergen}</mark></>}</span>
          </li>
          {initialPlan.menuLines.map(({ recipe }) => (
            <li key={recipe.name} className="flow-row" data-recipe={recipe.name}>
              <FlowIcon name={recipeIcons[recipe.name]} />
              <span className="flow-row-main"><b>{recipe.name}</b></span>
              <span className="flow-row-value"><span className="flow-support-only">近三周 </span>{recipe.timesServed} 次</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

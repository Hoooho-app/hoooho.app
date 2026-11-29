import FlowIcon, { type FlowIconName } from "./FlowIcon";
import { excludedRecipe, healthRecord, menuLines, weekMenu } from "./family-flow-data";

const recipeIcons: Record<string, FlowIconName> = {
  "番茄鸡肉饭": "chicken-rice",
  "番茄拌饭": "tomato-rice",
  "鸡肉粥": "porridge",
};

export default function MealsScene({ phase }: { phase: number }) {
  const { allergen } = healthRecord;
  const keywordActive = phase === 1 || phase === 2;
  const scheduled = phase >= 3;
  const mode = ["ready", "extract", "exclude"][phase] ?? "applied";
  const [beforeKeyword, afterKeyword] = excludedRecipe.name.split(allergen);
  const candidateName = <>{beforeKeyword}<mark className="flow-keyword" data-highlight={keywordActive}>{allergen}</mark>{afterKeyword}</>;
  return (
    <div className="flow-sheet" data-view={scheduled ? "menu" : mode}>
      <h4 className="flow-scene-title">{scheduled ? "下周吃什么" : "家里的候选菜"}</h4>
      <div className="flow-meal-ai" data-mode={mode}>
        <span className="flow-ai-name"><FlowIcon name="spark" />AI<span className="flow-support-only"> 配餐</span></span>
        <span className="flow-ai-status">
          {phase === 0 ? "待匹配忌口" : phase === 1 ? <>提取过敏原 <mark className="flow-keyword" data-highlight="true">{allergen}</mark></> :
            phase === 2 ? <>剔除含<mark className="flow-keyword" data-highlight="true">{allergen}</mark>的菜</> : <>已剔除{excludedRecipe.name}</>}
        </span>
      </div>
      {scheduled ? (
        <div className="flow-week" data-selected="true" role="group" aria-label="已选整周七餐菜单">
          <div className="flow-week-head"><FlowIcon name="week" /><b>一周菜单</b><strong>{weekMenu.length} 餐</strong></div>
          <ul className="flow-rows">
            {menuLines.map(({ recipe, days }) => (
              <li key={recipe.name} className="flow-row">
                <FlowIcon name={recipeIcons[recipe.name]} />
                <span className="flow-row-main"><b>{recipe.name}</b></span>
                <span className="flow-row-value flow-days">{days.map(day => <span key={day} className="flow-day" aria-label={"周" + day}>{day}</span>)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <ul className="flow-rows flow-candidates">
          <li className="flow-row" data-decision={phase === 2 ? "removed" : phase === 1 ? "matched" : "candidate"}>
            <FlowIcon name="noodles" />
            <span className="flow-row-main"><b>{phase === 2 ? <s>{candidateName}</s> : candidateName}</b></span>
            <span className="flow-row-value">{phase === 2 ? "已剔除" : <>配料<span className="flow-support-only">含</span><mark className="flow-keyword" data-highlight={phase === 1}>{allergen}</mark></>}</span>
          </li>
          {menuLines.map(({ recipe }) => (
            <li key={recipe.name} className="flow-row">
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

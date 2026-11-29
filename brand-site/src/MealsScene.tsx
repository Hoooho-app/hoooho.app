import { excludedRecipe, healthRecord, menuLines, weekMenu } from "./family-flow-data";

export default function MealsScene({ phase }: { phase: number }) {
  const { allergen } = healthRecord;
  const view = phase === 0 ? "source" : phase === 1 ? "filter" : "menu";
  const scheduled = view === "menu";
  const title = scheduled ? "全家一周的菜单" : view === "filter" ? "筛掉含花生的菜" : "家里常吃的菜";
  return <div className="flow-sheet" data-view={view}>
    <div className="flow-detail" key={view}>
      <h4>{title}</h4>
      <p className="flow-caption" data-token="allergy" data-highlight={view === "filter"}>
        {view === "source" && "餐桌上近三周出现最多的三道菜"}
        {view === "filter" && <>已移出 <s>{excludedRecipe.name}</s> · 配料含{allergen}</>}
        {scheduled && <>沿用忌口 · 已移出{excludedRecipe.name}</>}
      </p>
      <ul className="flow-entries">
        {menuLines.map(({ recipe, days }) =>
          <li key={recipe.name} data-token="menu" data-highlight={phase === 2}>
            <span>{recipe.name}</span><strong>{scheduled ? "周" + days.join("、") : recipe.timesServed + " 次"}</strong>
          </li>
        )}
      </ul>
      <p className="flow-foot">{scheduled
        ? `共 ${weekMenu.length} 餐，常吃的优先。早晚奶点沿用 ${healthRecord.morning}、${healthRecord.evening}。`
        : view === "filter" ? "按配料筛选，再按家里吃过的次数排序。" : "家里的菜谱和用餐记录都在这里。"}</p>
    </div>
    <div className="flow-brief">
      {view === "source" && <><p>常吃的菜</p><strong>{menuLines[0].recipe.name}</strong><p>三周 {menuLines[0].recipe.timesServed} 次</p></>}
      {view === "filter" && <><p>按忌口筛选</p><strong data-token="allergy" data-highlight="true">移出</strong><p><s>{excludedRecipe.name}</s></p></>}
      {scheduled && <><p>避开{allergen}</p><strong data-token="menu" data-highlight={phase === 2}>{weekMenu.length} 餐</strong><p>{menuLines[0].recipe.name}<br />等 {menuLines.length} 道菜</p></>}
    </div>
  </div>;
}

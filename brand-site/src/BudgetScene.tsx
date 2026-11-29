import { budgetTotal, shoppingList, weekMenu } from "./family-flow-data";

export default function BudgetScene({ phase }: { phase: number }) {
  const view = phase < 3 ? "prices" : phase === 3 ? "quantities" : "budget";
  const first = shoppingList[0];
  const quantities = view === "quantities";
  const estimated = view === "budget";
  return <div className="flow-sheet" data-view={view}>
    <div className="flow-detail" key={view}>
      <h4>{estimated ? <>下周预计 <b data-token="budget" data-highlight={phase === 4}>{budgetTotal} 元</b></>
        : quantities ? "菜单用量已汇总" : "上周买菜的单价"}</h4>
      <p className="flow-caption">{estimated ? "合并用量 × 参考单价" :
        quantities ? `合并本周 ${weekMenu.length} 餐的食材` : "上周买过的三样常备食材"}</p>
      <ul className="flow-entries">
        {shoppingList.map(item =>
          <li key={item.name} data-token="ingredients" data-highlight={phase === 3 || phase === 4}>
            <span>{item.name}{estimated && <> <small>{item.jin} 斤 × {item.pricePerJin} 元/斤</small></>}</span>
            <strong>{estimated ? `${item.subtotal} 元` : quantities ? `${item.grams} 克 · ${item.jin} 斤` : `${item.pricePerJin} 元/斤`}</strong>
          </li>
        )}
      </ul>
      <p className="flow-foot">{estimated ? "三样常备食材按示例单价估算。" : quantities ? "同一种食材，只合计一次。" : "账本里的价格，留作下次采购的参考。"}</p>
    </div>
    <div className="flow-brief">
      {view === "prices" && <><p>参考单价</p><strong>{first.name}</strong><p>{first.pricePerJin} 元/斤</p></>}
      {quantities && <><p>合并食材</p><strong data-token="ingredients" data-highlight="true">{first.jin} 斤</strong><p>{first.name}用量</p></>}
      {estimated && <><p>三样食材</p><strong data-token="budget" data-highlight={phase === 4}>{budgetTotal} 元</strong><p>下周预算</p></>}
    </div>
  </div>;
}

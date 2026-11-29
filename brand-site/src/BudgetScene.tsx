import FlowIcon from "./FlowIcon";
import { budgetTotal, shoppingList, weekMenu } from "./family-flow-data";

export default function BudgetScene({ phase }: { phase: number }) {
  const received = phase >= 4;
  const estimated = phase === 5;
  return (
    <div className="flow-sheet" data-view={estimated ? "forecast" : received ? "quantities" : "prices"}>
      <h4 className="flow-scene-title">{estimated ? "下周菜钱预测" : received ? "七餐食材合计" : "上周采购单价"}</h4>
      <div className="flow-receipt" data-received={received}>
        <FlowIcon name="week" />
        <span className="flow-receipt-long">{received ? `来自一周菜单 · ${weekMenu.length} 餐` : "等待一周菜单"}</span>
        <span className="flow-receipt-short">{received ? `已收 ${weekMenu.length} 餐` : "待收菜单"}</span>
      </div>
      <ul className="flow-rows">
        {shoppingList.map(item => (
          <li key={item.name} className="flow-row">
            <FlowIcon name="yuan" />
            <span className="flow-row-main">
              <b>{item.name}</b>
              {estimated && <small className="flow-support-only">{item.jin} 斤 × {item.pricePerJin} 元/斤</small>}
            </span>
            <strong className="flow-row-value">{estimated ? `${item.subtotal} 元` : received ? `${item.grams} 克` : `${item.pricePerJin} 元/斤`}</strong>
          </li>
        ))}
      </ul>
      {estimated && <div className="flow-estimate">
        <span>三样食材<span className="flow-support-only">预计</span></span>
        <strong>¥{budgetTotal}</strong>
      </div>}
    </div>
  );
}

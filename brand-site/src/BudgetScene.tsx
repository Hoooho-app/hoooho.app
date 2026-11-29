import FlowIcon from "./FlowIcon";
import { healthRecord, initialPlan, revisedPlan } from "./family-flow-data";

const deduction = initialPlan.budgetTotal - revisedPlan.budgetTotal;

export default function BudgetScene({ phase }: { phase: number }) {
  const revised = phase >= 8;
  const deducting = phase === 7;
  const state = revised ? "revised" : deducting ? "deduct" : "initial";
  const plan = revised ? revisedPlan : initialPlan;
  return (
    <div className="flow-sheet" data-view={state}>
      <h4 className="flow-scene-title">下周菜钱预测</h4>
      <div className="flow-receipt" data-received="true">
        <FlowIcon name="week" />
        <span className="flow-receipt-long">{phase >= 7 ? "菜单已更新" : "来自一周菜单"} · {plan.weekMenu.length} 餐</span>
        <span className="flow-receipt-short">{phase >= 7 ? "更新" : "已收"} {plan.weekMenu.length} 餐</span>
      </div>
      <ul className="flow-rows">
        {plan.shoppingList.map(item => {
          const removed = deducting && item.name === healthRecord.secondAllergen;
          const subtotal = item.subtotal + " 元";
          return (
            <li key={item.name} className="flow-row" data-ingredient={item.name} data-decision={removed ? "removed" : undefined}>
              <FlowIcon name="yuan" />
              <span className="flow-row-main">
                <b>{removed ? <s>{item.name}</s> : item.name}</b>
                <small className="flow-support-only">{item.jin} 斤 × {item.pricePerJin} 元/斤</small>
              </span>
              <strong className="flow-row-value">{removed ? <s>{subtotal}</s> : subtotal}</strong>
            </li>
          );
        })}
      </ul>
      <div className="flow-estimate" data-state={state}>
        <span className="flow-estimate-summary">{revised ? `少 ${deduction} 元` : deducting ? "原预算" : "预计合计"}</span>
        {revised && <s className="flow-before" aria-label={`原预算 ${initialPlan.budgetTotal} 元`}>¥{initialPlan.budgetTotal}</s>}
        {deducting ? <>
          <strong className="flow-before">¥{initialPlan.budgetTotal}</strong>
          <b className="flow-difference">−¥{deduction}</b>
        </> : <strong className="flow-current">¥{plan.budgetTotal}</strong>}
      </div>
    </div>
  );
}

import type { CSSProperties } from "react";
import "./budget-scene.css";

const weeks = ["三周前", "两周前", "上周"];
const groceries = [
  { name: "鸡肉", amounts: [1, 2, 1.5], price: 16, color: "#bf7460" },
  { name: "番茄", amounts: [1.5, 2.5, 2], price: 5, color: "#cb5646" },
  { name: "大米", amounts: [2, 2, 2], price: 4, color: "#b58a44" },
].map(item => {
  const average = item.amounts.reduce((sum, amount) => sum + amount, 0) / weeks.length;
  return { ...item, average, subtotal: average * item.price };
});
const estimate = groceries.reduce((sum, item) => sum + item.subtotal, 0);

function MarketBasket() {
  return (
    <svg className="budget-basket" viewBox="0 0 230 143" aria-hidden="true" focusable="false">
      <ellipse cx="115" cy="131" rx="76" ry="6" fill="#bc985f" opacity=".27" />
      <g className="budget-basket-handle">
        <path d="M61 89Q63 38 103 33q41-5 51 55" fill="none" stroke="#875f42" strokeWidth="7.5" />
        <path d="M61 86Q64 39 103 34q39-4 49 48" fill="none" stroke="#d8ac71" strokeWidth="3.5" />
      </g>
      <path d="M45 82q70-15 136 0l-10 36H59z" fill="#996942" />
      <g className="budget-grocery budget-chicken" transform="rotate(-15 67 70)">
        <rect x="39" y="37" width="49" height="62" rx="7" fill="#d4b4a0" stroke="#a98770" strokeWidth="1.5" />
        <rect x="42" y="39" width="43" height="58" rx="5" fill="#f0d9c0" />
        <path d="M47 65q6-17 16-18 13-3 13 6-1 7-11 14-10 10-16 9-6-1-2-11z" fill="#c77964" />
        <path d="M47 62q6-15 17-15 8-1 8 4-1 5-13 14-10 9-12 6-2-2 0-9z" fill="#dd9881" />
        <path d="m52 81 21-17q5-3 7 3 3 11-13 22-7 4-14 2-5-3-1-10z" fill="#d48974" />
        <path d="M46 45v31m25-32h7" stroke="#fff3de" strokeLinecap="round" opacity=".7" strokeWidth="2" />
      </g>
      <g className="budget-grocery budget-rice" transform="rotate(10 149 62)">
        <path d="m127 26 39 .5 5 10-3 43 4 18h-51l4-18-3-40z" fill="#cfa062" stroke="#99794e" strokeWidth="1.5" />
        <path d="M127 27h39l3 6-43 1z" fill="#946b44" />
        <path d="m128 36 36-1 2 38-36 1z" fill="#f2dfb6" />
        <path d="m129 65 36-1 1 10-36 1z" fill="#78917d" />
        <path d="M148 62V41m0 12c0-6-4-8-6-8-1 5 3 9 6 10m0 3q1-9 7-12 2 7-7 13m0-12q-5-4-4-8 5 1 4 8" fill="none" stroke="#a3814b" strokeWidth="1.7" strokeLinecap="round" />
      </g>
      <g className="budget-grocery budget-tomatoes">
        <path d="M74 70q-4-10 5-15 7-5 15 0 11-4 17 7 5 11-6 20-13 10-23 4-8-4-8-16z" fill="#ba5844" />
        <path d="M74 68q-1-11 10-13 4-2 10 0 9-3 14 5 2 8-6 14-15 11-23 5-5-4-5-11z" fill="#d87855" />
        <path d="m91 56-9-5 10 2 3-7 1 8 9 2-10 1-2 5z" fill="#536a47" />
        <path d="M99 85q-6-13 5-19 8-6 15 0 12-5 19 7 4 12-8 19-10 7-20 3-9-3-11-10z" fill="#b44739" />
        <path d="M98 80q-1-11 10-14 6-1 12 1 9-4 14 4 3 7-4 13-12 10-22 6-8-3-10-10z" fill="#d46c51" />
        <path d="m118 68-8-6 9 3 1-8 2 7 9 1-9 3-3 5z" fill="#556c4d" />
        <path d="M78 66q1-5 6-6m20 16q1-4 6-5" fill="none" stroke="#f1a57a" strokeWidth="2.5" strokeLinecap="round" />
      </g>
      <path d="m44 82 138-1-12 41q-2 6-9 7l-94 1q-8 0-10-7z" fill="#ca9258" stroke="#926941" strokeWidth="1.5" />
      <path d="m58 89 9 32m8-32 6 35m11-35 3 36m12-36 1 36m15-36-1 36m17-36-4 36m20-36-8 35m21-35-9 32" fill="none" stroke="#ac7849" strokeWidth="3" />
      <path d="m50 93 127-1m-124 10 122-1m-118 10 114-1m-110 10 106-1" fill="none" stroke="#e0b174" strokeWidth="4.4" />
      <path d="M44 81q61-2 137-1l1 6-138 2z" fill="#e5b97c" stroke="#9d744c" strokeWidth="1.5" />
      <g className="budget-tag">
        <path d="M154 77q7 3 4 15" stroke="#805e42" strokeWidth="1.8" fill="none" />
        <path d="m151 86 15 1 3 4-3 18-20-3 2-17z" fill="#f7e9c6" stroke="#b49b73" />
        <circle cx="157" cy="89" r="1.5" fill="#9b805b" />
        <path d="m152 94 5 5 5-4m-9 6 8 1m-4-4-.8 7" stroke="#7a7650" fill="none" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

const stages = [
  { label: "餐食记录", title: "连续三周的家常菜", detail: "番茄鸡肉饭、番茄拌饭、鸡肉粥，餐桌上总有这几样食材。", sheet: "三周食材用量", unit: "单位 · 斤" },
  { label: "采购清单", title: "一周通常买多少", detail: "把三周用量取平均，再配上每斤的参考价。", sheet: "每周常备清单", unit: "示例参考价" },
  { label: "家庭财务", title: "下周常备食材预算", detail: "", sheet: "三样食材的预计花费", unit: "示例参考价" },
];

export default function BudgetScene({ step }: { step: number }) {
  const current = Math.min(Math.max(step, 0), stages.length - 1);
  const stage = stages[current];
  return (
    <div className="budget-scene" data-budget-step={current}>
      <div className="budget-market">
        <div className="budget-market-copy" key={current}>
          <span className="budget-source">{stage.label}</span>
          <strong>{stage.title}</strong>
          {current === 2
            ? <span className="budget-total"><small>¥</small>{estimate}</span>
            : <p>{stage.detail}</p>}
        </div>
        <div className="budget-market-art"><MarketBasket /></div>
      </div>

      <div className="budget-paper" data-total={current === 2 ? estimate : undefined}>
        <div className="budget-paper-heading"><strong>{stage.sheet}</strong><span>{stage.unit}</span></div>
        {current === 0 ? (
          <table className="budget-table budget-history">
            <thead><tr><th scope="col">餐食周次</th>{groceries.map(item => <th scope="col" key={item.name}>{item.name}</th>)}</tr></thead>
            <tbody>{weeks.map((week, index) => <tr key={week} style={{ "--row": index } as CSSProperties}>
              <th scope="row">{week}</th>{groceries.map(item => <td key={item.name}>{item.amounts[index]}</td>)}
            </tr>)}</tbody>
          </table>
        ) : (
          <table key={current} className="budget-table budget-receipt">
            <thead><tr><th scope="col">食材</th><th scope="col">{current === 1 ? "每周均量" : "均量 × 参考价"}</th><th scope="col">{current === 1 ? "参考单价" : "小计"}</th></tr></thead>
            <tbody>{groceries.map((item, index) => <tr key={item.name} style={{ "--row": index } as CSSProperties}>
              <th scope="row"><i aria-hidden="true" style={{ backgroundColor: item.color }} />{item.name}</th>
              <td>{current === 1 ? `${item.average} 斤` : `${item.average} 斤 × ¥${item.price}/斤`}</td>
              <td>{current === 1 ? `¥${item.price}/斤` : `¥${item.subtotal}`}</td>
            </tr>)}</tbody>
          </table>
        )}
      </div>
    </div>
  );
}

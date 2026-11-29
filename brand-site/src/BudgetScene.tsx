const weeks = ["三周前", "两周前", "上周"];
const groceries = [
  { name: "鸡肉", amounts: [1, 2, 1.5], price: 16 },
  { name: "番茄", amounts: [1.5, 2.5, 2], price: 5 },
  { name: "大米", amounts: [2, 2, 2], price: 4 },
].map(item => {
  const average = item.amounts.reduce((sum, amount) => sum + amount, 0) / weeks.length;
  return { ...item, average, subtotal: average * item.price };
});
const estimate = groceries.reduce((sum, item) => sum + item.subtotal, 0);

export default function BudgetScene({ result }: { result: boolean }) {
  return (
    <div className="ledger-face">
      <div className="ledger-summary">
        <h4>{result ? <>下周预计 <span className="ledger-amount">{estimate} 元</span></> : "餐桌上常有这三样"}</h4>
        <p>{result ? "按每周平均用量和示例单价，算出这三样食材的预算。" : "近三周的餐食记录，留下了鸡肉、番茄和大米的用量。"}</p>
      </div>
      <div className="ledger-evidence">
        {result ? (
          <table className="ledger-table" aria-label="下周三样常备食材预算明细">
            <thead><tr><th scope="col">食材</th><th scope="col">斤数 × 单价</th><th scope="col">小计</th></tr></thead>
            <tbody>{groceries.map(item => (
              <tr key={item.name}><th scope="row">{item.name}</th><td>{item.average} × {item.price} 元/斤</td><td>{item.subtotal} 元</td></tr>
            ))}</tbody>
          </table>
        ) : (
          <table className="ledger-table" aria-label="过去三周各类食材的用量，单位为斤">
            <thead><tr><th scope="col">用量 / 斤</th>{groceries.map(item => <th scope="col" key={item.name}>{item.name}</th>)}</tr></thead>
            <tbody>{weeks.map((week, index) => (
              <tr key={week}><th scope="row">{week}</th>{groceries.map(item => <td key={item.name}>{item.amounts[index]}</td>)}</tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </div>
  );
}

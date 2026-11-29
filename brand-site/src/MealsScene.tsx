const allergy = { person: "女儿", food: "花生" };
const dishes = [
  { name: "番茄鸡肉饭", ingredients: ["鸡肉", "番茄", "大米"], times: 9 },
  { name: "花生拌面", ingredients: ["面条", "花生"], times: 8 },
  { name: "番茄拌饭", ingredients: ["番茄", "大米"], times: 6 },
  { name: "鸡肉粥", ingredients: ["鸡肉", "大米"], times: 6 },
];
const ranked = dishes.filter(dish => !dish.ingredients.includes(allergy.food)).sort((a, b) => b.times - a.times);
const excluded = dishes.find(dish => dish.ingredients.includes(allergy.food))!;
const weekdays = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
const menu = [0, 1, 2, 0, 1, 2, 0].map((choice, i) => ({ name: ranked[choice].name, day: weekdays[i] }));

export default function MealsScene({ result }: { result: boolean }) {
  return (
    <div className="ledger-face">
      <div className="ledger-summary">
        <h4>{result ? "本周菜单避开花生" : `${allergy.person}对${allergy.food}过敏`}</h4>
        <p>{result ? `按配料移出${excluded.name}，常吃的菜排在前面。` : "家人已在健康记录里写下过敏原，餐食安排直接沿用。"}</p>
      </div>
      <div className="ledger-evidence">
        <table className="ledger-table" aria-label={result ? "按近三周食用次数排序的本周菜单" : "家里近三周常吃的菜"}>
          <thead><tr><th scope="col">{result ? "本周菜单" : "家常菜"}</th><th scope="col">{result ? "安排日期" : "近三周"}</th></tr></thead>
          <tbody>{ranked.map(dish => (
            <tr key={dish.name}><th scope="row">{dish.name}</th>
              <td>{result ? menu.filter(item => item.name === dish.name).map(item => item.day).join("、") : `${dish.times} 次`}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}

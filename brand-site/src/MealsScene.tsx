import { useId } from "react";
import "./meals-scene.css";

const allergy = { person: "女儿", food: "花生" };
const dishes = [
  { name: "番茄鸡肉饭", ingredients: ["番茄", "鸡肉", "大米"], times: 9, tone: "tomato" },
  { name: "花生拌面", ingredients: ["花生", "面条"], times: 8, tone: "peanut" },
  { name: "番茄拌饭", ingredients: ["番茄", "大米"], times: 6, tone: "rice" },
  { name: "鸡肉粥", ingredients: ["鸡肉", "大米"], times: 6, tone: "broth" },
];
const ranked = dishes.filter(dish => !dish.ingredients.includes(allergy.food)).sort((a, b) => b.times - a.times);
const excluded = dishes.find(dish => dish.ingredients.includes(allergy.food))!;
const weekdays = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
const menu = [0, 1, 2, 0, 1, 2, 0].map((rank, index) => ({ name: ranked[rank].name, day: weekdays[index] }));

function KitchenArt() {
  const id = useId();
  const bowl = `${id}-bowl`;
  return (
    <svg className="meals-art" viewBox="0 0 520 153" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={bowl} x2=".1" y2="1" gradientUnits="objectBoundingBox">
          <stop stopColor="#739287"/><stop offset=".5" stopColor="#426d60"/><stop offset="1" stopColor="#36594c"/>
        </linearGradient>
      </defs>
      {/* Soft light from the kitchen window falls on the wood counter. */}
      <path fill="#e4e6cf" d="M0 0h520v153H0z"/>
      <path d="M149 0h110l-62 90H87zm135 0h22l-63 90h-22z" fill="#f4efd9" opacity=".7"/>
      <g opacity=".55" fill="none" stroke="#c4cbb4"><path d="M0 48h520M93 0v48m111 0v39m100-87v48m110 0v40"/></g>
      <path fill="#d5bb90" d="M0 88q190-2 520-1v66H0z"/>
      <path fill="#e5d1ac" d="M0 91q171-1 520-1v63H0z"/>
      <g stroke="#c1a47b" fill="none" strokeLinecap="round" opacity=".7"><path d="M5 135q34-2 84-1m62 12q43-3 72-1m195-31q38-2 60-1m-273 10 45 1M174 99l24-.4"/></g>
      {/* A folded linen cloth under the dinner bowl. */}
      <path d="m261 104 183-9 74 40-185 15z" fill="#b97452"/>
      <path d="m267 103 177-8 69 36-179 16z" fill="#d3946b"/>
      <g fill="none" stroke="#f4d6ad" strokeWidth="1.3" opacity=".75"><path d="m287 106 69 39m-58-41 72 39m49-45 67 35m-58-36 69 35m-214-17 179-10m-171 15 181-11"/></g>
      {/* Health record folio, bookmark and a large stamped medical cross. */}
      <ellipse cx="111" cy="116" rx="58" ry="6" fill="#967b56" opacity=".23"/>
      <g transform="rotate(-8 110 81)">
        <path d="M61 46q.2-4 5-4h72q6 0 6 5v64q0 3-4 3H67q-6 0-6-6z" fill="#466b5a"/>
        <path d="m65 110 67 .2 10-3v7l-75 1z" fill="#cbbf9e"/>
        <path d="M65 45h71q5 0 5 5v58H66z" fill="#608071"/>
        <path d="m70 45 1 63m2-63 1 63" fill="none" stroke="#8ea390"/>
        <path d="M111 108h9v12l-4.5-3-4.5 3z" fill="#b87955"/>
        <circle cx="104" cy="72" r="15" fill="#bed0b0"/>
        <path d="M101 64h6v5h5v6h-5v5h-6v-5h-5v-6h5z" fill="#4b7163"/>
        <path d="M86 92h37m-31 5h25" stroke="#bdc9ab" strokeWidth="1.8" strokeLinecap="round"/>
      </g>
      {/* Rice, sliced tomato and chicken sitting inside a glazed ceramic bowl. */}
      <ellipse cx="374" cy="126" rx="62" ry="7" fill="#795f42" opacity=".24"/>
      <g className="meals-art__steam" fill="none" stroke="#fff9df" strokeWidth="2.6" strokeLinecap="round"><path d="M348 49q-6-6 .3-13t0-11m23 21q4-6-.4-10-5-5 .5-11"/></g>
      <ellipse cx="367" cy="79" rx="65" ry="19" fill="#ece4c8"/>
      <ellipse cx="367" cy="78" rx="61" ry="15" fill="#c9b890"/>
      <path d="M313 78q5-9 12-9 8-12 22-10 9-11 21-5 12-6 22 2 11-2 17 8 9 0 15 13-39 18-109 1z" fill="#fff4cd"/>
      <g fill="none" stroke="#d4c49c" strokeWidth="1.7" strokeLinecap="round"><path d="m326 72 3-1m9-7 2-1m10 5 4-.6m-13 5 3 .5m20-15 4 1m14 2 4 1m-11 6h3m18 3 3 1"/></g>
      <g stroke="#cc7752" strokeWidth="1">
        <path d="m387 70 12-6 12 5-10 9z" fill="#d9975e"/><path d="m391 77 10 2 10-9-2 9-12 7-7-4z" fill="#ad704a"/>
        <path d="m369 69 9-7 12 5-4 8-11 2z" fill="#dba668"/><path d="m367 79 9-4 13 4-5 7h-12z" fill="#cf9057"/>
      </g>
      <g transform="rotate(-12 346 75)"><path d="M325 72q5-9 15-8t19 13q-6 11-20 10-12-1-14-15z" fill="#b7533f"/><path d="M328 72q9-13 25 3-3 9-14 8-9 0-11-11z" fill="#e28b60"/><g fill="#f5c886"><ellipse cx="335" cy="73" rx="2" ry="1.1"/><ellipse cx="339" cy="77" rx="1.8" ry="1.1"/><ellipse cx="345" cy="74.5" rx="1.8" ry="1.1"/></g></g>
      <g fill="#6c8657"><path d="M359 75q-11-7-11-10 9 0 13 6 1-8 8-10-1 9-10 14z"/><path d="M385 77q-5-7-2-12 4 2 6 9z"/></g>
      <path d="M303 78q2 27 30 39 12 6 22 7l2 4q12 4 23-.4l2-4q41-7 51-46-24 15-65 15-40 0-65-15z" fill={`url(#${bowl})`}/>
      <path d="M304 80q57 30 128-1" fill="none" stroke="#eee7cf" strokeWidth="3"/>
      <path d="M307 86q52 26 122-1" fill="none" stroke="#a9b7a0" strokeWidth="1.6"/>
      <path d="M325 100q10 12 30 16" fill="none" stroke="#a9b49e" strokeWidth="1.4" strokeLinecap="round" opacity=".7"/>
      <path d="m360 124 17 .2" stroke="#b9ad8d" strokeWidth="1.8" strokeLinecap="round"/>
      <g stroke="#876451" strokeLinecap="round"><path d="m428 108 47-51" strokeWidth="2.4"/><path d="m433 109 48-47" strokeWidth="2.2"/></g>
    </svg>
  );
}

export default function MealsScene({ step }: { step: number }) {
  const state = Math.min(2, Math.max(0, step));
  return (
    <section className="meals-scene" data-step={state} aria-label="从健康记录到家庭餐食">
      <div className="meals-vignette" aria-hidden="true">
        <KitchenArt />
        <span className="meals-transfer" key={state === 0 ? "record" : "menu"}>{state === 0 ? allergy.food + "过敏" : "避开" + allergy.food}</span>
      </div>
      {state === 0 ? (
        <div className="meals-details meals-file" key="file">
          <div className="meals-heading"><span>健康记录</span><strong>女儿的过敏记录</strong></div>
          <dl className="meals-fields">
            <div><dt>过敏原</dt><dd>{allergy.food}</dd></div>
            <div><dt>记录来源</dt><dd>家人已记录</dd></div>
          </dl>
          <p className="meals-foot">这条记录会带入每周的餐食安排。</p>
        </div>
      ) : state === 1 ? (
        <div className="meals-details" key="rank">
          <div className="meals-heading"><span>餐食安排 · 已同步{allergy.food}过敏记录</span><strong>按已标注配料筛选</strong></div>
          <div className="meals-excluded"><s>{excluded.name}</s><span>含{allergy.food}，已移出</span></div>
          <ol className="meals-ranked" aria-label="按过去三周食用次数从高到低排列">
            {ranked.map(dish => <li key={dish.name}><i data-tone={dish.tone}/><span>{dish.name}</span><b>{dish.times} 次</b></li>)}
          </ol>
          <p className="meals-foot">按家里过去三周吃过的次数排序。</p>
        </div>
      ) : (
        <div className="meals-details" key="menu">
          <div className="meals-heading"><span>餐食安排 · 已沿用{allergy.food}过敏记录</span><strong>本周菜单</strong></div>
          <ul className="meals-week">
            {ranked.map(dish => <li key={dish.name}><i data-tone={dish.tone}/><b>{dish.name}</b><div>{menu.filter(item => item.name === dish.name).map(item => <span key={item.day}>{item.day}</span>)}</div></li>)}
          </ul>
          <p className="meals-foot">常用食材 · 鸡肉、番茄、大米</p>
        </div>
      )}
    </section>
  );
}

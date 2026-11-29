import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import "./family-home-story.css";

const tasks = [
  { id: "passport", source: "护护证件卡包", sheet: "护照换证", day: 26, name: "女儿护照换证", owner: "妈妈" },
  { id: "visit", source: "护护记录", sheet: "复诊预约", day: 12, name: "带女儿去复诊", owner: "爸爸" },
  { id: "school", source: "家庭日程", sheet: "幼儿园接送", day: 18, name: "去幼儿园接女儿", owner: "爸爸" },
] as const;
const byDate = [...tasks].sort((a, b) => a.day - b.day);
type TaskId = typeof tasks[number]["id"];

function SourceArtwork({ kind }: { kind: TaskId }) {
  const id = useId();
  const tones = {
    passport: ["#6f9475", "#355d52"],
    visit: ["#fffdf1", "#e6e2c9"],
    school: ["#ffcf9a", "#d77c66"],
  }[kind];
  return (
    <svg viewBox="0 0 64 64" width="60" height="60" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox">
          <stop stopColor={tones[0]} /><stop offset="1" stopColor={tones[1]} />
        </linearGradient>
      </defs>
      {kind === "passport" && <>
        <g transform="rotate(13 42 31)">
          <rect x="35" y="10" width="18" height="39" rx="3" fill="#fff4d4" />
          <path d="M39 16h10m-10 4h7m-7 18h10" stroke="#c5b99d" strokeWidth="2" />
          <path d="M39 27h10" stroke="#cd8066" strokeWidth="3" />
        </g>
        <g transform="rotate(-10 31 34)">
          <rect x="14" y="12" width="32" height="44" rx="4" fill="#283f35" />
          <rect x="14" y="10" width="32" height="43" rx="4" fill={`url(#${id})`} />
          <path d="M18 12v39" stroke="#96b291" opacity=".8" />
          <g fill="none" stroke="#f4e7b3" strokeWidth="1.4">
            <circle cx="32" cy="29" r="7" /><ellipse cx="32" cy="29" rx="3.3" ry="7" />
            <path d="M25 29h14M27 25h10m-10 8h10M27 43h10" />
          </g>
        </g>
      </>}
      {kind === "visit" && <>
        <g transform="rotate(7 35 31)">
          <rect x="17" y="11" width="33" height="43" rx="5" fill="#73978c" />
          <rect x="19" y="13" width="29" height="39" rx="4" fill="#90afa0" />
        </g>
        <g transform="rotate(-7 31 33)">
          <rect x="13" y="12" width="33" height="43" rx="4" fill="#9aa590" />
          <rect x="13" y="10" width="33" height="43" rx="4" fill={`url(#${id})`} />
          <rect x="21" y="7" width="17" height="7" rx="3" fill="#638173" stroke="#456257" />
          <path d="M18 31h7l3-6 4 12 3-8h6" fill="none" stroke="#c57961" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          <path d="M20 43h15" stroke="#b4bfaa" strokeWidth="2" strokeLinecap="round" />
        </g>
      </>}
      {kind === "school" && <g transform="rotate(6 32 32)">
        <rect x="11" y="15" width="43" height="39" rx="5" fill="#899c94" />
        <rect x="11" y="12" width="43" height="39" rx="5" fill="#fff8e5" />
        <path d="M16 12h33a5 5 0 0 1 5 5v6H11v-6a5 5 0 0 1 5-5Z" fill={`url(#${id})`} />
        <path d="M22 9v7m20-7v7" stroke="#53746e" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M18 30h5m4 0h5m4 0h5m-23 7h5m4 0h5m-14 7h5m4 0h5" stroke="#c9cdb9" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="41" cy="39" r="7" fill="#799a83" />
        <path d="m37.7 39 2.2 2.3 4.3-4.9" fill="none" stroke="#fff9e7" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </g>}
    </svg>
  );
}

type Beat = {
  phase: "rest" | "gather" | "arrive" | "plan" | "complete" | "next" | "turn";
  duration: number;
  received: number;
  incoming?: TaskId;
  firstDone?: boolean;
};
const still: Beat = { phase: "rest", duration: 0, received: 3 };
const sequence: Beat[] = [
  { phase: "gather", duration: 700, received: 0 },
  { phase: "arrive", duration: 1250, received: 0, incoming: "passport" },
  { phase: "arrive", duration: 400, received: 1 },
  { phase: "arrive", duration: 1250, received: 1, incoming: "visit" },
  { phase: "arrive", duration: 400, received: 2 },
  { phase: "arrive", duration: 1250, received: 2, incoming: "school" },
  { phase: "plan", duration: 1900, received: 3 },
  { phase: "complete", duration: 1300, received: 3, firstDone: true },
  { phase: "next", duration: 2600, received: 3, firstDone: true },
  { phase: "turn", duration: 600, received: 3, firstDone: true },
];

function TaskMap() {
  const diagram = useRef<HTMLElement>(null);
  const [paths, setPaths] = useState<{ wire: string; ticket: string }[]>([]);
  const [step, setStep] = useState<number | null>(null);
  const [choices, setChoices] = useState<Partial<Record<TaskId, boolean>>>({});
  const beat = step === null ? still : sequence[step];
  const received = tasks.slice(0, beat.received);
  const isDone = (id: TaskId) => choices[id] ?? (id === "visit" && !!beat.firstDone);
  const pending = received.filter(task => !isDone(task.id));
  const next = byDate.find(task => pending.includes(task));

  useEffect(() => {
    const board = diagram.current;
    if (!board) return;
    const sources = Array.from(board.querySelectorAll<HTMLElement>(".agenda-source"));
    const planner = board.querySelector(".agenda-planner");
    if (!planner) return;
    const measure = () => {
      const bounds = board.getBoundingClientRect();
      const target = planner.getBoundingClientRect();
      const x = Math.round(target.left - bounds.left + target.width / 2);
      const y = Math.round(target.top - bounds.top);
      const measured = sources.map(el => {
        const source = el.getBoundingClientRect();
        const sx = Math.round(source.left - bounds.left + source.width / 2);
        const sy = Math.round(source.bottom - bounds.top);
        const bend = Math.max(0, y - sy) * .68;
        const wire = `M ${sx} ${sy} C ${sx} ${sy + bend}, ${x} ${y - bend}, ${x} ${y}`;
        const row = board.querySelector(`.agenda-row[data-kind="${el.dataset.kind}"] .agenda-row-copy`);
        if (!row) return { wire, ticket: wire };
        const label = row.getBoundingClientRect();
        const tx = Math.round(label.left - bounds.left + Math.min(label.width / 2, 56));
        const ty = Math.round(label.top - bounds.top + label.height / 2);
        // Leave space for the dated slip at the outer edges of a narrow phone.
        const start = Math.max(64, Math.min(sx, bounds.width - 64));
        const ticket = `M ${start} ${sy} C ${start} ${sy + bend}, ${x} ${y - bend}, ${x} ${y}`
          + ` C ${x} ${y + (ty-y)*.4}, ${tx} ${ty - 24}, ${tx} ${ty}`;
        return { wire, ticket };
      });
      setPaths(old => measured.every((p, index) => p.ticket === old[index]?.ticket) ? old : measured);
    };
    measure();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure);
      return () => window.removeEventListener("resize", measure);
    }
    const observer = new ResizeObserver(measure);
    [board, planner, ...sources].forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const board = diagram.current;
    if (!board) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = typeof IntersectionObserver === "undefined";
    let running = false;
    let timer: number;
    const play = (index: number) => {
      setStep(index);
      timer = window.setTimeout(() => play((index + 1) % sequence.length), sequence[index].duration);
    };
    const sync = () => {
      const shouldRun = visible && !document.hidden && !motion.matches;
      if (running === shouldRun) return;
      running = shouldRun;
      window.clearTimeout(timer);
      if (running) play(0);
      else setStep(null);
    };
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer?.observe(board);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <figure className="agenda-scene" ref={diagram} data-phase={beat.phase} data-step={step ?? "still"}
      aria-label="证件、复诊和接送按日期汇入家庭待办总表的动画示例">
      <ul className="agenda-sources" aria-label="事项来源">
        {tasks.map(task => (
          <li className="agenda-source" key={task.id} data-kind={task.id} data-active={beat.incoming === task.id}>
            <span className="agenda-app-icon"><SourceArtwork kind={task.id} /></span>
            <strong>{task.source}</strong>
            <small><time dateTime={`06-${task.day}`}>6/{task.day}</time><span>{task.sheet}</span></small>
          </li>
        ))}
      </ul>
      <svg className="agenda-wires" aria-hidden="true" focusable="false">
        {tasks.map((task, i) => paths[i] && (
          <g key={task.id} data-kind={task.id} data-flying={beat.incoming === task.id}
            style={{ "--flight-path": `path("${paths[i].wire}")` } as CSSProperties}>
            <path className="agenda-wire" d={paths[i].wire} fill="none" />
            <path className="agenda-stream" d={paths[i].wire} pathLength="1" fill="none" />
            <circle className="agenda-pulse" r="4" data-flying={beat.incoming === task.id} />
          </g>
        ))}
      </svg>
      {tasks.map((task, i) => paths[i] && (
        <span className="agenda-ticket" key={task.id} data-kind={task.id} data-flying={beat.incoming === task.id}
          aria-hidden="true" style={{ "--ticket-path": `path("${paths[i].ticket}")` } as CSSProperties}>
          6/{task.day} · {task.sheet}
        </span>
      ))}
      <div className="agenda-planner">
        <header className="agenda-planner-head">
          <span className="agenda-date-tab">
            <small>六月</small><b key={next?.day ?? "none"}>{next?.day ?? (received.length ? "✓" : "—")}</b>
          </span>
          <div className="agenda-planner-title"><small>家庭日程</small><strong>全家待办总表</strong></div>
          <span className="agenda-count">{received.length ? `${pending.length} 件待办` : "汇入中"}</span>
        </header>
        <ol className="agenda-rows" aria-label="按日期排列的全家待办">
          {byDate.map(task => {
            const checked = isDone(task.id);
            return (
              <li key={task.id} className="agenda-row" data-kind={task.id} data-arrived={received.includes(task)}
                data-current={next?.id === task.id} data-done={checked}>
                <label>
                  <input type="checkbox" checked={checked} aria-label={`6 月 ${task.day} 日 · ${task.owner} ${task.name}`}
                    onChange={() => setChoices(previous => ({ ...previous, [task.id]: !checked }))} />
                  <span className="agenda-tick" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="m4 10 4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
                  <span className="agenda-row-copy"><b>{task.name}</b><small>6 月 {task.day} 日 · {task.source}</small></span>
                  <span className="agenda-owner">{task.owner}</span>
                </label>
              </li>
            );
          })}
        </ol>
        <footer className="agenda-next">
          <span className="agenda-next-dot" aria-hidden="true" />
          <small>{!pending.length && received.length === 3 ? "已办完" : "下一件"}</small>
          <strong key={next?.id ?? "none"}>{next?.name ?? (received.length === 3 ? "六月的事，都办好了。" : "正在汇总…")}</strong>
        </footer>
      </div>
    </figure>
  );
}

function RoutineExample() {
  const [confirmed, setConfirmed] = useState(false);
  return (
    <figure className="routine-paper">
      <figcaption className="routine-caption"><strong>四月的接园记录</strong><span>规律分析示例</span></figcaption>
      <ol className="routine-weeks">
        {["07", "14", "21"].map(day => (
          <li key={day}>
            <span>周三</span>
            <time dateTime={`2027-04-${day}`}>{day}</time>
            <small>17:30</small>
            <b>爸爸接园</b>
          </li>
        ))}
      </ol>
      <p className="routine-finding">连续三周，都是爸爸在周三傍晚接园。</p>
      <div className="routine-suggestion">
        <div aria-live="polite">
          <small>{confirmed ? "已加入示例日程" : "为下周预填"}</small>
          <strong>4 月 28 日 · 17:30 爸爸接园</strong>
        </div>
        <button type="button" onClick={() => setConfirmed(value => !value)}>{confirmed ? "撤销" : "确认安排"}</button>
      </div>
    </figure>
  );
}

type ListedApp = { name: string; category: string };
type StoryProps = { products: readonly ListedApp[]; onSelectCategory: (category?: string) => void };

export default function FamilyHomeStory({ products, onSelectCategory }: StoryProps) {
  const groups = [...new Set(products.map(product => product.category))];
  return (
    <div className="manager-stories container">
      <section className="manager-banner manager-overview" id="family-agenda" aria-labelledby="manager-overview-title">
        <div className="manager-copy">
          <h2 id="manager-overview-title">一张总表，<br />生活更有掌控感。</h2>
          <p>卡包里快到期的护照、记录里的复诊安排、日历里的接送，都按日期汇到这里。哪天办、谁来办，一张表就清楚。</p>
        </div>
        <TaskMap />
      </section>

      <section className="manager-banner manager-memory" aria-labelledby="manager-memory-title">
        <div className="manager-copy">
          <h2 id="manager-memory-title">用得越久，<br />越懂你家的节奏。</h2>
          <p>接送、作息、出行，一天天连成你家的生活轨迹。连着三个周三都是爸爸接园，到了第四周，管家先填好时间和人选，你确认一下就行。</p>
        </div>
        <RoutineExample />
      </section>

      <section className="manager-banner manager-membership" aria-labelledby="manager-membership-title">
        <div className="manager-copy">
          <h2 id="manager-membership-title"><span className="manager-price"><small>¥</small>8.8<em> / 月</em></span><span>管全家的大小事。</span></h2>
          <p>一份家庭月费，打通护护旗下所有 App。家人在各自需要的 App 里记，回到同一个家庭管家就能一起看。</p>
          <a className="manager-directory-link" href="#apps" onClick={() => onSelectCategory()}>查看旗下全部 App</a>
        </div>
        <div className="membership-map">
          <div className="membership-hub">
            <img src="/family-site/make-media/brand-mark.svg" alt="" width="37" height="37" />
            <div><strong>护护家庭管家</strong><span>一个家庭 · 一份月费</span></div>
          </div>
          <ul className="membership-groups" aria-label="家庭管家连接的 App 类别">
            {groups.map(category => {
              const apps = products.filter(product => product.category === category);
              return (
                <li key={category}>
                  <a href="#apps" onClick={() => onSelectCategory(category)} aria-label={`查看${category}的 ${apps.length} 款 App`}>
                    <strong>{category}</strong>
                    <span>{apps[0].name}{apps.length > 1 && ` 等 ${apps.length} 款`}</span>
                  </a>
                </li>
              );
            })}
          </ul>
          <p className="membership-note">共 {products.length} 款，含筹备中的产品。点选类别查看进展。</p>
        </div>
      </section>
    </div>
  );
}

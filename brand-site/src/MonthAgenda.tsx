import type { KeyboardEvent } from "react";
import "./month-agenda.css";

type CalendarTask = { id: string; name: string; day: number; source: string; owner: string };
type MonthAgendaProps = {
  tasks: readonly CalendarTask[];
  doneIds: readonly string[];
  selectedDay: number;
  interactive: boolean;
  onSelectDay: (day: number) => void;
};

const year = 2026;
const month = 6;
const weekdays = ["一", "二", "三", "四", "五", "六", "日"];
const startColumn = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
const weeks = Array.from({ length: Math.ceil((startColumn + daysInMonth) / 7) }, (_, week) => (
  weekdays.map((_, column) => {
    const day = week * 7 + column - startColumn + 1;
    return day > 0 && day <= daysInMonth ? day : null;
  })
));

export default function MonthAgenda({ tasks, doneIds, selectedDay: selected, interactive, onSelectDay }: MonthAgendaProps) {
  const selectedWeekday = weekdays[(startColumn + selected - 1) % 7];
  const entries = tasks.filter(task => task.day === selected);

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, day: number) {
    const column = (startColumn + day - 1) % 7;
    const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -column, End: 6 - column };
    const offset = offsets[event.key];
    if (offset === undefined) return;
    event.preventDefault();
    const next = Math.max(1, Math.min(day + offset, daysInMonth));
    if (next === day) return;
    onSelectDay(next);
    event.currentTarget.closest("table")?.querySelector<HTMLButtonElement>(`[data-agenda-day="${next}"]`)?.focus();
  }

  return (
    <div className="agenda-month">
      <table className="agenda-month-grid">
        <caption>{year} 年 {month} 月</caption>
        <thead><tr>{weekdays.map(label => <th scope="col" key={label}>周{label}</th>)}</tr></thead>
        <tbody>{weeks.map((week, row) => (
          <tr key={row}>{week.map((day, column) => {
            if (day === null) return <td key={column} />;
            const items = tasks.filter(task => task.day === day);
            const finished = items.length > 0 && items.every(task => doneIds.includes(task.id));
            return (
              <td key={column}>
                <button type="button" className="agenda-month-day" data-agenda-day={day} data-has-items={items.length > 0}
                  aria-pressed={selected === day} tabIndex={selected === day ? 0 : -1}
                  aria-label={`${month} 月 ${day} 日，周${weekdays[column]}，${items.length ? items.map(task => task.name).join("、") : "没有安排"}${finished ? "，已办完" : ""}`}
                  onClick={() => onSelectDay(day)} onKeyDown={event => moveFocus(event, day)}>
                  <span className="agenda-month-number">{day}</span>
                  {items.length > 0 && <span className="agenda-month-marks" aria-hidden="true">
                    {items.slice(0, 3).map(task => <i key={task.id} data-kind={task.id} data-done={doneIds.includes(task.id)} />)}
                  </span>}
                </button>
              </td>
            );
          })}</tr>
        ))}</tbody>
      </table>
      <div className="agenda-month-detail" aria-live={interactive ? "polite" : "off"}>
        <div className="agenda-month-detail-date"><strong>{month} 月 {selected} 日</strong><small>周{selectedWeekday}</small></div>
        <div className="agenda-month-events">
          {entries.length ? entries.map(task => (
            <div className="agenda-month-event" key={task.id} data-kind={task.id} data-done={doneIds.includes(task.id)}>
              <b>{task.name}</b><small>{task.owner} · {task.source}{doneIds.includes(task.id) && " · 已办完"}</small>
            </div>
          )) : <span className="agenda-month-empty">当天没有安排</span>}
        </div>
      </div>
    </div>
  );
}

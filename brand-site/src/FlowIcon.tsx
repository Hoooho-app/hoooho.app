import type { ReactNode } from "react";

export type FlowIconName = "morning-milk" | "evening-milk" | "peanut" | "noodles" | "chicken-rice"
  | "shrimp" | "shrimp-rice" | "tomato-rice" | "porridge" | "yuan" | "spark" | "check" | "week";

const milk = "#fffdf7";
const apricot = "#ffe1c8";
const orange = "#ed8052";

const bottle = <>
  <path fill={milk} d="M9 10C9 7 11.4 7.3 11.5 5c0-2.6 3.6-2.6 3.5.1.1 2.1 2.9 1.8 3 5M9.1 13.5c.6 2.6-2.6 3.4-2.4 7.1l.2 4.6c0 2 1.3 3.3 3.6 3.3l6.9-.2c2.3-.1 3.1-1.3 3-3.5l-.1-5c-.1-3.5-3-4.2-2.6-6.4Z" />
  <path fill={orange} d="M8.1 10.2q5.5-.7 10.9-.2l.3 3.3q-6 .7-11.3.3Z" />
  <path d="M16 18.8h2M16.8 22h1.5" />
</>;
const bowl = <>
  <path fill={milk} d="M3.6 17q12.5.8 24.8-.2c-1.2 6-6 10.2-12.5 10.2C9.8 27 5 23.1 3.6 17Z" />
  <path d="M12.9 28.5q3 .6 6.2-.1" />
  <path d="M8 20.5q3.5.8 6.6.7" stroke={orange} strokeWidth="2.2" />
</>;
const rice = <path fill={milk} d="M5.5 17c.3-3.7 3-5.9 6.1-5.6 1.7-3.3 6.6-4.2 9-.9 3.3.1 5.7 2.8 5.8 6.5" />;
const art: Record<FlowIconName, ReactNode> = {
  "morning-milk": <>{bottle}<circle cx="25.1" cy="7.4" r="3" fill={apricot} /><path d="M25 1.8v.6m5.6 4.9h-.7m-.6-4.2-.6.6" /></>,
  "evening-milk": <>{bottle}<path fill={apricot} d="M26.3 2.8c-5.6.6-7.3 6.4-3.8 9.1 2.6 2.1 6.1 1.2 7.8-1.5-4.5.2-6.5-3.4-4-7.6Z" /></>,
  peanut: <>
    <path fill={apricot} d="M22.1 4.4c4.4-.6 7.3 3.3 6 7.4-1 3.2-4.7 3.8-6.3 6-1.4 1.9-1 5.5-3.7 8.1s-7.3 3-10.3.4-3.3-7.3-.5-10.2c2.4-2.4 5.7-2.2 7.5-4.2 2-2.3 2.5-6.8 7.3-7.5Z" />
    <path d="m19.1 8.6 4.2 3.5M10.1 17.6l5.2 4.8m-6.7-1.8 3.1 2.8" stroke="#a45835" />
  </>,
  shrimp: <>
    <path fill={apricot} d="M5.6 12.3c3.7-5.3 9.4-7.1 15.3-5.2 6.1 2 8.2 8 4.8 13-3.2 4.8-9.6 5.4-13.2 1.6l-4.8 2.7 1.3-4.2-3.9-2q4-1.8 8.5 1c3.1 2.3 7 .2 6.8-2.9-.3-4.5-4.3-6.3-8.9-3.8-1.9 1.1-3.7 1.5-5.9-.2Z" />
    <path d="M9.1 9.1Q5.7 5.4 3.6 7m15.9.2-1.1 3.2m5.8-.2-2.4 2.3" />
    <circle fill="currentColor" stroke="none" cx="11.5" cy="10" r="1" />
  </>,
  noodles: <>
    <path d="m16 15.4 10-11m-6.6 11.2 10-8.1" /><path fill={apricot} d="M5 17c1.6-5.9 5.1-6 7-2 3-6 5.9-6.2 8.2-1.6 2.6-1.2 4.1.1 5.6 3.5Z" />
    {bowl}
  </>,
  "chicken-rice": <>{rice}<path fill={orange} d="m8.5 13 3.7-1.3 1.8 3.5-4.8.8Z" /><path fill={apricot} d="M16.2 13.7c-2.2-3.5 3-6.6 5.2-3.9 1 1.2.9 3.1-.6 3.9l-2.7 1.1Z" />{bowl}</>,
  "shrimp-rice": <>{rice}<path fill={orange} d="M12.8 12.6c1.9-4 6.4-5.9 9.3-3.5 2.6 2.2 1.8 5.4-1.1 6.3-2.2.7-4.5-.4-5-2.3 2.2 1 4.4.4 3.9-1.2-.4-1.6-2.9-1.8-4.7.8Z" />{bowl}</>,
  "tomato-rice": <>{rice}<path fill={orange} d="M10.3 14.6c0-3.3 2.8-5.2 5.2-4.3 3.4-1.2 6.4 1.3 5.9 4.5l-1.1 2.4-8.6.3Z" /><path d="m13 7.7 2.5 2.4 2.7-2.1m-2.7 1.9.4-4" />{bowl}</>,
  porridge: <><path fill={apricot} d="M18.2 15.4 25 5.2c1.5-2.2 4-.8 2.6 1.5l-6.1 9.7" /><ellipse cx="15.8" cy="16.1" rx="11.6" ry="3.6" fill={apricot} /><path d="m10.4 15.6 1.9-.3m3.5.8 2.1-.3" />{bowl}</>,
  yuan: <><path fill={apricot} d="M16.6 3.7c7.4.2 12.6 5.7 12 13.2-.4 7-6.1 11.8-13 11.4C8.2 28 3.3 23 3.6 15.7c.3-6.6 5.8-12.2 13-12Z" /><path d="m11.3 10.1 4.7 5.6 4.4-5.7m-4.4 5.7.2 6.1m-4.4-6.1 8.4-.2m-8.3 3.4 8.2-.1" /></>,
  spark: <><path d="M13.3 4.1c1.4 6.2 3.5 8.3 9.2 9.6-6.1 1.7-7.9 3.7-9.2 10.5-1.5-6.4-3.4-8.7-9.5-10.1 6.3-1.6 8.2-3.8 9.5-10Z" stroke="currentColor" /><path d="m24.7 19.2 1.4 3.4 3.3 1.2-3.2 1.4-1.2 3.4-1.4-3.2-3.4-1.3 3.3-1.6Z" stroke="none" fill="currentColor" /></>,
  check: <path d="M6.5 16.6q2.7 3.2 5.8 5.7 5.6-7.2 13.2-13.2" stroke="currentColor" strokeWidth="2.8" />,
  week: <><path fill={milk} d="M6.1 7.3q9.7-.7 19.3 0 2 .1 2.1 2.5l-.2 15.8q-.1 2.3-2.4 2.3L7 27.7q-2.1 0-2.1-2.1L4.6 9.9q0-2.5 1.5-2.6Z" /><path d="M5.3 12.4q10.5.4 21.5 0m-16.5-8 .2 5.2m11.1-5.3v5.3" /><path fill={orange} stroke="none" d="M10 16h5l.2 4.5-5 .2z" /></>,
};

export default function FlowIcon({ name, className }: { name: FlowIconName; className?: string }) {
  return <svg viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="#463b33"
    strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round"
    className={className ? `flow-icon ${className}` : "flow-icon"} data-icon={name} aria-hidden="true" focusable="false">
    {art[name]}
  </svg>;
}

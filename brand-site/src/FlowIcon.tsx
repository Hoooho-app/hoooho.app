import type { ReactNode } from "react";

export type FlowIconName = "morning-milk" | "evening-milk" | "peanut" | "noodles" | "chicken-rice"
  | "shrimp" | "shrimp-rice" | "tomato-rice" | "porridge" | "yuan" | "spark" | "check" | "week";

const milkBottle = (
  <>
    <path d="M8 11V9.2c0-1.7 1.6-2.1 2.2-3.2.5-.8 0-2.3 1.8-2.3 1.9 0 1.3 1.5 1.8 2.3.6 1.1 2.2 1.5 2.2 3.2V11" fill="#dfc19d" />
    <path d="M7.7 12.8c.3 2.4-2.2 3.5-2.2 6v6.8A3.1 3.1 0 0 0 8.6 29h6.9a3.1 3.1 0 0 0 3.1-3.4v-6.8c0-2.5-2.5-3.6-2.2-6Z" fill="#f8f3dc" />
    <path d="M6.5 20c3.7 1.3 7.2-1.2 11.1 0" stroke="#ac9d7c" />
    <path d="M14 23h3.5m-2.2 2.8h2.2" />
    <rect x="6.8" y="9.4" width="10.5" height="3.9" rx="1.5" fill="#a7bbac" />
  </>
);

const art: Record<FlowIconName, ReactNode> = {
  "morning-milk": <>
    {milkBottle}
    <g stroke="#966a32">
      <circle cx="24.6" cy="8" r="3" fill="#ebc466" />
      <path d="M24.6 2v1m0 10v1m-6-6h1m10 0h1M20.3 3.7l.8.8m7 7 .8.8m0-8.6-.8.8" />
    </g>
  </>,
  "evening-milk": <>
    {milkBottle}
    <path d="M26.7 3.2A5.6 5.6 0 1 0 30 10.3a5.4 5.4 0 0 1-3.3-7.1Z" stroke="#586579" fill="#b3c3d8" />
  </>,
  peanut: <>
    <path d="M23.1 3.7c4.9.3 7.2 5.9 4.5 9.6-1.5 2.1-4.5 3-6.2 4.7-1.9 1.9-1.3 4.9-3.7 7.6-2.4 2.9-7.8 3.3-11 .3-3.1-2.9-3.2-7.9.2-10.8 2.5-2.2 5.5-1.7 7.4-3.6 1.8-1.8 1.8-4.5 3.6-6.1a6.9 6.9 0 0 1 5.2-1.7Z" fill="#e8bf87" stroke="#825c37" />
    <path d="m19.1 8.9 4.5 4.1m-2-5.8 3.8 3.5m-16.6 7 5.8 5.6m-7.1-2.9 4.4 4.3m-.5-9.2 5.1 4.7" stroke="#a5754c" />
  </>,
  shrimp: <>
    <path d="M4.7 12.4c4-4.9 9.9-7.1 15.3-5.4 5 1.5 8.1 5.9 7.2 10.8-.8 4.7-5.9 7.8-10.3 6.9-3-.6-5.1-2.4-5.6-5.3 2.8 2.3 6.2 2.4 8.2.2 2.4-2.7.9-6.9-2.4-7.6-3.1-.7-5.6 2.4-8.7 2.2Z" fill="#efb79c" stroke="#975f49" />
    <path d="M12.3 20.7c-2.5-1.2-4.4-1.1-6.3.4l3.7 1.3-1.4 3.5c2.9-.4 4.7-1.8 5.9-3.5Z" fill="#dd977a" stroke="#975f49" />
    <path d="M7.9 10.5C5 8.2 3.8 8.6 2.4 9.3m6.6.4C6.9 6.9 6.6 5.9 7.8 4.3m10.1 2.4-1.1 4m5-2.3-2.1 3.6m5.7.2-3.5 1.3m3.6 6-3.3-1.1" stroke="#ab7057" strokeWidth="1.25" />
    <circle cx="10.5" cy="10.6" r="1" fill="#674935" stroke="none" />
  </>,
  "shrimp-rice": <>
    <path d="M4.4 17.1c.4-3.9 2.9-6.4 6.8-6.5a5.3 5.3 0 0 1 7.9-.9c4.3-.5 7.3 2.8 8 6.5Z" fill="#fcf2d8" />
    <path d="M9.5 15.5c-1.4-2-.7-4.1 1.2-4.5 2-.5 3.2.7 3.4 2.8m-4.4-3.2 2.2 1 .6-1.9" fill="#dc8b72" stroke="#986551" strokeWidth="1.15" />
    <path d="M16.1 11.8c1.1-3.5 5.4-5.1 8-2.9 2.5 2 1.8 5.6-1 6.5-2.2.7-4.1-.3-4.8-2.3 2.4 1.2 4 .1 3.4-1.4-.6-1.5-2.4-1.4-3.6.6Z" fill="#e8aa86" stroke="#9a6049" strokeWidth="1.25" />
    <path d="M3 17h26c-.9 5.9-5.1 9.2-10.6 9.8h-5C7.8 26.1 3.8 22.7 3 17Z" fill="#e2c8b7" />
    <path d="M8 20.3h16m-11 7.4h6.3" stroke="#a47a68" />
  </>,
  noodles: <>
    <path d="m15 14.8 11.4-9.5m-7.8 9.2 11-6.8" stroke="#866447" strokeWidth="2" />
    <path d="M6.5 17.3c0-4 4.5-5.3 6.8-2.1m-3.8 2.1c.2-4 4.4-7.9 7.4-4.3m-3.6 4.2c.2-3.1 4.2-5.3 6.4-3.4m-2.7 3.5c1.3-2.6 3.3-3.6 5.6-1.7" fill="none" stroke="#b38a47" strokeWidth="1.8" />
    <path d="M3.2 17.1h25.5c-1.2 6.1-5 9-10.4 9.4h-4.8c-5.4-.6-8.8-3.9-10.3-9.4Z" fill="#d8e6d6" />
    <path d="M7.7 20.3h16.6m-11.5 7.6h6.3" stroke="#66836c" />
  </>,
  "chicken-rice": <>
    <path d="M4.8 18c.5-4.4 2.7-6.5 6-6.2.9-3.8 6-4.8 8.3-1.4 3.7-.7 6.6 2 6.6 6.1v1.6Z" fill="#fcf1d7" />
    <path d="m6.5 13.4 4.7-2.3 2.2 4.6-5.6 1.5Z" stroke="#a55945" fill="#d98767" />
    <path d="M15.1 11.7c.3-1.9 3.4-3.4 5.1-2.3l2.2 2c.9 1 .4 2.7-1 3.3l-3.1 1.1c-1.3.3-3.6-2.5-3.2-4.1Z" fill="#dcad70" stroke="#916d44" />
    <path d="M3 17h26c-.6 5.9-4.8 9.3-10.4 9.9h-5.2C7.9 26.1 3.8 22.7 3 17Z" fill="#dbc3a3" />
    <path d="M8.1 20.3h15.8m-11 7.7h6.3" stroke="#947451" />
  </>,
  "tomato-rice": <>
    <path d="M5.4 16.9c.2-3.8 2.6-6.1 5.9-6.3 1-2.5 3.5-3.3 6.5-2.1 3.6-.7 7.1 3.3 8 7.8Z" fill="#fcf2d8" />
    <path d="M9.7 13.4a5.5 5.5 0 0 1 10.9 0c0 1.7-.9 3.3-2.1 4.1h-6.3a5.1 5.1 0 0 1-2.5-4.1Z" fill="#db8c70" stroke="#9a5949" />
    <path d="m12.6 9 2.5 1.4 2.9-1.8m-2.9 1.6.4-3.3" stroke="#61775d" />
    <path d="M3 16.8h26c-1.1 6-5.3 9.4-10.7 9.8h-4.9C8.2 26 4.1 22.5 3 16.8Z" fill="#dec4b9" />
    <path d="M8.4 20h15.1m-10.8 7.7h6.5" stroke="#a27766" />
  </>,
  porridge: <>
    <path d="m19.1 16.2 6-10.7c.7-1.4 3.5-.4 2.6 1.2l-5.8 10.4" fill="#b8bdb1" />
    <path d="M4.2 15.7c0-2.3 5.2-4.4 11.7-4.4 6.6 0 11.8 2.1 11.8 4.4s-5.2 4.7-11.8 4.7c-6.5 0-11.7-2.4-11.7-4.7Z" fill="#eee0b8" />
    <path d="m10.1 15.2 2.1-.6m2.5 1 2.4-.4m.3-2.1 1.5.2" stroke="#b39369" />
    <path d="M4.1 16.1c3.2 3.8 20.1 4.8 23.9-.2-1.6 6.7-5.2 10.1-10.3 10.7h-3.4C9 26.1 5.2 22.4 4.1 16.1Z" fill="#bfcfc4" />
    <path d="M12.8 27.8h6.4" stroke="#698773" />
  </>,
  yuan: <>
    <circle cx="16" cy="16" r="12" fill="#e7d29a" stroke="#856e3c" />
    <circle cx="16" cy="16" r="9.2" stroke="#c5a968" strokeWidth="1" />
    <path d="m11.8 10.4 4.2 5.2 4.2-5.2m-4.2 5.2v6.3m-4.2-6.3h8.4m-8.4 3.1h8.4" stroke="#67532b" strokeWidth="1.9" />
  </>,
  spark: <>
    <path d="M14 3.9c1.5 7.2 3.1 8.7 9.6 10.1-6.5 1.6-8.1 3.3-9.6 10.2C12.4 17.3 11 15.6 4.3 14c6.7-1.4 8.1-2.9 9.7-10.1Z" stroke="currentColor" />
    <path d="m25 19.8 1.4 3.5 3.3.9-3.3 1.5-1.4 3.2-1.2-3.2-3.5-1.5 3.5-.9Z" stroke="none" fill="currentColor" />
  </>,
  check: <path d="m6.7 16.7 6.2 6 12.8-13" stroke="currentColor" strokeWidth="3" />,
  week: <>
    <rect x="4.8" y="7" width="22.4" height="20.8" rx="3.2" fill="#e7ede1" />
    <path d="M5.5 12.5h21M10.4 4.1v5.8m11.2-5.8v5.8" />
    <path d="M12.8 16.4h6.3l-4.6 7.3" stroke="#4c7058" strokeWidth="2.2" />
  </>,
};

export default function FlowIcon({ name, className }: { name: FlowIconName; className?: string }) {
  return <svg viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="#4d5346"
    strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round"
    className={className ? `flow-icon ${className}` : "flow-icon"} data-icon={name} aria-hidden="true" focusable="false">
    {art[name]}
  </svg>;
}

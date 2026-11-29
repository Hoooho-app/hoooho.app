import { useId } from "react";
import "./pickup-illustration.css";

type PickupIllustrationProps = {
  week: number;
  matched: boolean;
  planned: boolean;
};

function School() {
  return (
    <g>
      {/* A low school wing and its sheltered entrance. */}
      <path fill="#d9aa7b" d="M0 83 81 64l34 18v62H0z" />
      <path fill="#f0cea1" d="M0 89h84v56H0z" />
      <path fill="#a45f49" d="M-12 84 55 55l48 26-2 6-46-21L0 91z" />
      <path fill="#c57b59" d="m-9 82 62-30 51 26-1 4-50-23-62 29z" />
      {[8, 28, 48].map(x => (
        <g key={x} transform={`translate(${x} 99)`}>
          <rect width="14" height="22" rx="5" fill="#ad795f" />
          <path d="M2 19V7a5 5 0 0 1 10 0v12Z" fill="#79908a" />
          <path d="M7 2v17M2 11h10" fill="none" stroke="#f7deb2" strokeWidth="2" />
          <path d="M-1 20h16v3H-1z" fill="#d3976d" />
        </g>
      ))}
      <path fill="#b27b5d" d="M76 79 123 42l58 29v74H76z" />
      <path fill="#eed2a2" d="m79 77 43-31 40 31v68H79z" />
      <path fill="#dbab82" d="m162 77 16-5v72l-16 1z" />
      <path fill="#8c5242" d="m68 76 53-40 49 35 13-2 2 5-19 5-44-32-51 36z" />
      <path fill="#c77f60" d="m65 74 55-43 53 36 13-1 1 5-16 2-50-34-51 40z" />
      <circle cx="122" cy="65" r="10" fill="#d6a16e" />
      <circle cx="122" cy="65" r="7.8" fill="#f9e9c9" />
      <path d="M122 70.4V65l1.2 3.5" fill="none" stroke="#705e4c" strokeLinecap="round" strokeWidth="1.6" />
      <path d="M102 145V99a20 20 0 0 1 40 0v46z" fill="#d6a67d" />
      <path d="M106 145v-43a16 16 0 0 1 32 0v43z" fill="#608277" />
      <path d="M108 145v-42a14 14 0 0 1 27-5v47z" fill="#49685e" />
      <path d="m129 94 9-3v51l-9 2z" fill="#849785" />
      <circle cx="132" cy="119" r="1.2" fill="#f6d79f" />
      <path d="M86 98h10v14H86z" fill="#af7959" />
      <path d="M87.5 99.5h7v10h-7z" fill="#fbddac" />
      <path d="M88.5 103h5m-5 2h3" stroke="#ba916f" strokeWidth="1" />
      <path d="M76 142h91v4H76z" fill="#b48668" />
      <path d="M99 143h45l4 4H96z" fill="#e1c3a2" />
      <path d="M96 147h53l4 3H93z" fill="#c7aa8e" />
      <path d="M158 84q29 25 66 9" fill="none" stroke="#9a896c" strokeWidth="1.4" />
      <path d="m162 87 8 4-6 6z" fill="#cc886e" />
      <path d="m173 93 9 3-5 7z" fill="#ddb16d" />
      <path d="m186 97 9 .8-4 8z" fill="#789488" />
      <path d="m199 98 9-1.2-3 8z" fill="#d39479" />
      <path d="m212 96 8-2.5-1 8z" fill="#a0ac8b" />
      <path d="M224 84v58" fill="none" stroke="#a79176" strokeWidth="1.6" />
    </g>
  );
}

function Father() {
  return (
    <g className="pickup-art__father">
      <ellipse cx="1" cy="1" rx="20" ry="3.4" fill="#ab876d" opacity=".33" />
      <g className="pickup-art__father-step">
        <path d="m-8-31 10 1 2 14-9 14h-6l6-16z" fill="#42594f" />
        <path d="M-5-3h-6l-6 2q-.9 2 2 2h10z" fill="#3d4840" />
        <path d="m0-32 8 1 1 15 7 12-5 3-10-13z" fill="#30483f" />
        <path d="m11-4 5-1 6 3q2 .9 1 2H12z" fill="#654438" />
        <path d="m-6-55-4 5-2 16 5 6 17-2-1-19-6-5z" fill="#566f5e" />
        <path d="M5-51q5 0 7 4l3 15-6 1-4-13z" fill="#425d50" />
        <path d="M13-32.5q2-.5 3 1l-.2 3-2 2-2-.8.1-4z" fill="#c88b6a" />
        <path d="m-6-53 2 4 6-1-1-8-5 .4z" fill="#bc8969" />
        <path d="m-4-51 4 2-.7 20-7 .7.6-12z" fill="#6c846d" />
        <path d="m-2-50 2.6 1L8-35l-1 4z" fill="#c49e73" />
        <path d="m5-34 9-2q3 .3 3 3v5l-11 2-2-4z" fill="#925c45" />
        <path d="m6-32 8-1.5" stroke="#d29e70" strokeWidth="1" strokeLinecap="round" />
        <path d="M-8-67q.8-5 8-5 6.4 2 5.1 9.2l-2.6 5.6-4.9 1q-3-.8-4.6-3.1l-1.9-.6 1.3-2z" fill="#d6a080" />
        <path d="M-8.9-65.3q-3.6-3-.3-5.2 1-4.6 6.8-3.3 4.9-1 7.2 3 3.8 3.3-.5 10.1L1-61l-.6-4.8q-4.7 1.6-7.3-1.2z" fill="#3e433b" />
        <path d="m-4-60.2 1.1.2" stroke="#9b674f" strokeWidth=".8" strokeLinecap="round" />
        <circle cx="-6.5" cy="-63.7" r=".7" fill="#3d423b" />
        <path d="M-7-48q-1 10-4 15l-4 9" fill="none" stroke="#587665" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="m-15-25-1.6 2.6 1.5 1.6 2.1-.9 1-2.6z" fill="#d09b74" />
      </g>
    </g>
  );
}

function Daughter() {
  return (
    <g className="pickup-art__child">
      <ellipse cy="1.8" rx="13" ry="2.8" fill="#ab876d" opacity=".32" />
      <g className="pickup-art__child-step">
        <path d="m-4-16 4 .5-1 6.5-6 6h-3l5-8z" fill="#d4a080" />
        <path d="m0-16 4.5-1 1 6 4.2 6.5-2.9 1.7-6-6.4z" fill="#edbc98" />
        <path d="m-7-5 3 2-3 3-6 1q-2 0-1.5-1.5z" fill="#834d3f" />
        <path d="m6.1-4.7 3-1 5.3 3.3q.6 1.5-.8 1.8H9z" fill="#854d3e" />
        <path d="M-5-32q5-4 9 2l5 15-16 1 .3-12z" fill="#cf8157" />
        <path d="M-4-22q5 1 10-1l3 8q-7 2.6-16 1z" fill="#b76448" />
        <path d="m-8-29-3 3q-1 2 .1 5l2 3 5-1 1-9z" fill="#a95040" />
        <path d="m-10-27 4-1 .3 6.5-5 1z" fill="#e2aa73" />
        <path d="M-5-30q4 2 3.5 8" stroke="#7d614a" fill="none" strokeWidth="1.6" strokeLinecap="round" />
        <path d="m-.5-35-.3 4q2.2 2.2 4.6.9l-.8-4.2z" fill="#d79a77" />
        <path d="M-6-39q0-5.5 5.5-6.2 6.9-.2 7.4 5.8L8-37.9l-1.2 1q-.5 3.2-4.4 3.8-4 .2-5.8-2.8z" fill="#e8b28a" />
        <path d="M-5-36.1q-4-5.4-.2-8.8 1-2.5 5.1-2.1 4.8-.2 7 4.9-2.1 1.2-4.9-.2-1.9 3.2-4.9 3.3l.3 3.2z" fill="#463e35" />
        <path d="M-5.6-43q-5.2-2-7 3.3-.7 3.3-2.8 4.2 7.8 1.8 10.6-6z" fill="#4a4036" />
        <circle cx="-5.8" cy="-42.5" r="1.7" fill="#d88c55" />
        <circle cx="5.3" cy="-39.8" r=".65" fill="#504236" />
        <path d="m4-28 5 5.5 5.1-1.2" fill="none" stroke="#de9d6c" strokeWidth="4.3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="m13.4-24.8 2.6-.9 1.2 2-2.3 1.4-1.6-.9z" fill="#e6ae86" />
      </g>
    </g>
  );
}

function RightTree() {
  return (
    <g>
      <path d="M464 153q6-44 3-77l-16-34 4-3 15 28 18-34 5 2-20 44 2 72z" fill="#806e54" />
      <path d="m466 115-17-22 2-3 17 18 1-45 3 1-1 53z" fill="#806e54" />
      <g className="pickup-art__crown">
        <path d="M426 69c-13-11-6-25 3-31-1-12 9-22 22-24 6-13 24-16 37-9 14-5 33 5 33 16 18 4 23 20 14 32 2 14-13 25-26 24-13 15-29 14-41 9-18 8-34-.3-42-17Z" fill="#8a9976" />
        <path d="M446 72c-11-8-15-19-9-28-1-13 11-23 22-23 7-11 22-12 30-8 14-3 28 3 31 13 13 4 18 15 15 25 2 16-14 28-28 27-17 18-44 15-61-6z" fill="#728c71" />
        <path d="M452 76q11 8 23 3 10 10 27 1 19-3 28-17-4 15-23 18-14 14-32 9-16 1-23-14z" fill="#607e66" />
        <g fill="none" stroke="#b9bd98" strokeWidth="1.6" strokeLinecap="round" opacity=".72">
          <path d="m442 41 4-3m4-1 2-3m5 22 4-3m7-28 5-2m10 18 4-4m13-6 4-1m-10 32 4-2m-23-5 2-4m32 0 4-3" />
        </g>
      </g>
    </g>
  );
}

export default function PickupIllustration({ week, matched, planned }: PickupIllustrationProps) {
  const uid = useId();
  const sky = `${uid}-sky`;
  return (
    <svg className="pickup-art" viewBox="0 0 520 190" aria-hidden="true" focusable="false"
      data-week={week} data-matched={matched} data-planned={planned}>
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2=".22" y2="1" gradientUnits="objectBoundingBox">
          <stop className="pickup-art__sky-top" />
          <stop offset="1" stopColor="#f7dcb2" />
        </linearGradient>
      </defs>
      <rect width="520" height="190" fill={`url(#${sky})`} />
      <g className="pickup-art__sun">
        <circle cx="341" cy="37" r="30" fill="#f9dfa8" opacity=".56" />
        <circle cx="341" cy="37" r="21" fill="#fff1c2" />
      </g>
      <g className="pickup-art__cloud" fill="#fff1d6" opacity=".8">
        <path d="M21 36q2-4 9-4 3-7 12-6 8-5 15 4 8-1 11 4 8-.6 12 3H22z" />
        <path d="M236 26q3-4 10-4 6-8 13-3 6-3 11 3 9 0 13 4z" />
      </g>
      <path d="M0 108q40-13 76-9 65-27 103-11 31-31 83-21 29-9 61 8 42-17 77-5 54-38 120-24v94H0z" fill="#c5c5a5" />
      <path d="M0 120q43-20 92-11 54-3 69 5 43-23 70-19 39-23 71-7 50-13 89 2 67-29 129-25v78H0z" fill="#a8b79a" />
      <path d="M0 129q61-16 126-6 58-6 91-1 36-12 70-7 75-10 129-7 52-10 104-10v60H0z" fill="#99a989" />
      <path d="m348 92 18-11 21 10v14h-39z" fill="#dbbe95" />
      <path d="m344 93 22-15 25 13-2 3-23-11-19 12z" fill="#af8970" />
      <g fill="#889786">
        <rect x="353" y="94" width="4" height="5" rx=".8" /><rect x="363" y="93" width="4" height="5" rx=".8" /><rect x="373" y="92.5" width="4" height="5" rx=".8" />
      </g>
      <path d="M166 129q47-8 99-3 55-.1 97-9 62-8 158-7v39H151z" fill="#8c9d79" />
      <g fill="none" stroke="#e5c69b" strokeWidth="2.5" strokeLinecap="round">
        <path d="M164 127q33 6 72 5m-72 3q28 5 72 4M169 123v20m13-18v19m13-17v18m13-16v16m13-14v15m13-15v14" />
      </g>
      <School />
      <path d="M0 146q57-2 106 2 56-4 105-3 83-1 151-14 87-15 158-11v70H0z" fill="#d4be92" />
      <path d="M72 155q25-10 55-10 67-3 118-9 49-7 105-6 61-.2 96-8l74-6v9q-91 8-137 20-33 7-93 13-59 4-91 12-22 6-27 20H32q3-16 40-35z" fill="#f4d6ad" />
      <path d="M71 159q44-12 93-12m115 7q46-3 77-10m-195 40q9-8 21-11" fill="none" stroke="#deb791" strokeWidth="1.4" strokeLinecap="round" />
      <g className="pickup-art__route">
        <path d="M136 149q44-1 91-6c55-7 118-3 178-16" stroke="#bc855d" strokeWidth="1.5" strokeDasharray="2 5" fill="none" strokeLinecap="round" />
      </g>
      <path d="M375 152q82-28 145-22v60H261q29-15 62-22z" fill="#a3ab84" />
      <path d="M421 148q54-20 99-14v56h-83q-25-16-62-24 19-13 46-18z" fill="#94a17b" />
      <RightTree />
      <g fill="#71876a">
        <path d="M0 150v-16q4-14 11-8 7-17 17-10 10-5 12 8 8 1 9 11 10-2 13 9z" />
        <path d="M437 157q.5-7 7-8 0-9 8-8 5-8 9-3 5-6 10-2 7-4 10 3 9-2 11 5 13-1 16 7z" />
      </g>
      <g fill="none" stroke="#6c8267" strokeWidth="1.5" strokeLinecap="round">
        <path d="m386 160-1-6m0 6 3-4m-46 20-2-4m2 4 3-3m143-10-1-5m1 5 3-4M21 157l-1-4m1 4 4-4" />
      </g>
      <g className="pickup-art__birds" fill="none" stroke="#a28769" strokeWidth="1.5" strokeLinecap="round">
        <path d="M277 44q3-1 5 2 2-3 5-3m7-5q2-.7 4 1.4 1.4-2.3 4-2" />
      </g>
      <g key={week} className="pickup-art__walk">
        <g transform="translate(286 147)"><Father /></g>
        <g transform="translate(253 147)"><Daughter /></g>
      </g>
      <path d="M0 188q13-13 34-14 9-5 17-5-11 10-14 12 10-4 18-4-12 9-14 13H0z" fill="#879777" />
      <g fill="none" stroke="#7d8d6b" strokeLinecap="round" strokeWidth="2">
        <path d="M423 184q-4-8-9-10m9 10q-1-9 3-13m-3 13 8-7" />
      </g>
    </svg>
  );
}

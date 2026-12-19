import { useId } from "react";

export default function Gripper() {
  const steel = useId();
  const pad = useId();
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="none" className="gem-jaws" aria-hidden="true">
      <defs>
        <linearGradient id={steel} x1=".1" x2=".2" y1="0" y2="1">
          {["#fff9ea","#53473f","#e1d5c9","#988d87","#302c2a","#cec2ae","#5d5c61","#f4dbc4","#413834"].map((c,i)=>
            <stop key={i} offset={i/8} stopColor={c}/>)}
        </linearGradient>
        <linearGradient id={pad} x1=".1" x2=".8" y1="0" y2="1">
          <stop stopColor="#524f4d"/><stop offset=".46" stopColor="#201f21"/><stop offset="1" stopColor="#090a0b"/>
        </linearGradient>
      </defs>
      {[0,1].map(side => (
        <g key={side} transform={side ? "translate(320) scale(-1 1)" : undefined}>
          <g className="gem-fingers">
            <path d="M22 25H-10L-23 36V143L-10 156H22V125L-8 112V68L22 54Z" fill={`url(#${steel})`} stroke="#d3c6b7" strokeWidth=".6"/>
            {[0,1].map(bottom => (
              <g key={bottom} transform={bottom ? "translate(0 180) scale(1 -1)" : undefined}>
                <path d="M-21 36L-11 27H16L20 33H-7L-21 47Z" fill="#16171b"/>
                <path d="M-7 34L27 29Q32 28 32 35V56Q32 61 27 60L-7 54Z" stroke="#101111" fill={`url(#${pad})`} />
                <path d="M-7 34L27 29Q32 28 32 35" fill="none" stroke="#adaa9c" strokeWidth=".6"/>
                <circle cx="-16" cy="62" r="4" stroke="#15151a" fill={`url(#${steel})`}/>
                <path d="M-18 64L-14 60" stroke="#111" strokeWidth="1.8" />
              </g>
            ))}
          </g>
        </g>
      ))}
    </svg>
  );
}

/* eslint-disable react/prop-types */
import { useId } from "react";
import ProjectIcon from "./ProjectIcon";

// Parallel, bevelled octagons, with opposing facets catching different lights.
function ring(d) {
  const s = 31 + d * .42, e = 320 - d, b = 180 - d;
  return [[s,d],[320-s,d],[e,s],[e,180-s],[320-s,b],[s,b],[d,180-s],[d,s]];
}
const faces = [ring(0), ring(7), ring(15), ring(19)];
const sheen = ["#fff","currentColor","#162133","#ffffff","currentColor","#111a26","currentColor","#fff"];

export default function Crystal({ id, label }) {
  const uid = useId();
  return (
    <span className="gem-face">
      <svg className="gem-bevel" aria-hidden="true" viewBox="0 0 320 180" preserveAspectRatio="none">
        <defs>
          <linearGradient id={uid} x1="0" y1="0" x2=".95" y2=".7">
            {sheen.map((color,i) => <stop key={i} offset={i/7} stopColor={color}/>)}
          </linearGradient>
          <radialGradient id={uid+"s"}>
            <stop stopColor="white"/><stop offset=".22" stopColor="currentColor" stopOpacity=".78"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/>
          </radialGradient>
        </defs>
        <polygon points={faces[0].join(" ")} stroke="white" strokeWidth=".7" fill={`url(#${uid})`} />
        {faces.slice(1).map((inner,n) => inner.map((pt,i) => {
          const next=(i+1)%8;
          return <polygon key={n+"-"+i} points={[pt,inner[next],faces[n][next],faces[n][i]].join(" ")}
            fill={sheen[(i+3*n)%8]} fillOpacity={n===1?.54:.29} stroke="white" strokeOpacity=".55" strokeWidth=".42" />;
        }))}
        <polygon points={faces[3].join(" ")} fill="#090c14" fillOpacity=".9" stroke="currentColor" strokeWidth=".7" />
        {[[26,15],[132,7],[311,121],[249,173],[10,148]].map(([cx,cy]) =>
          <ellipse key={cx} cx={cx} cy={cy} rx={cx===132||cx===249?64:29} ry="16" fill={`url(#${uid}s)`}/>)}
      </svg>
      <span className="gem-emblem"><ProjectIcon id={id} /></span>
      <bdi data-long={label.length > 11 || undefined}>{label}</bdi>
    </span>
  );
}

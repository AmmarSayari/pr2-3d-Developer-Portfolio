/* eslint-disable react/prop-types */
function Card({ x, angle, color, suit, ink }) {
  return (
    <g transform={`translate(${x} 8) rotate(${angle} 27 42)`}>
      <rect width="55" height="83" rx="6" fill={color} stroke="#151419" strokeWidth="2" />
      <path d="M2 55V7Q2 2 7 2H49" fill="none" stroke="white" strokeOpacity=".64" />
      <text x="27" y={suit ? 59 : 62} textAnchor="middle" fontFamily="Arial" fill={ink} fontWeight="bold" fontSize={suit ? 44 : 56}>{suit || "?"}</text>
      {suit && <text x="4" y="19" fontSize="18" fontFamily="Arial" fontWeight="bold" fill={ink}>A</text>}
    </g>
  );
}

const icons = {
  malafa: <path d="M35 32V20H48V9Q48 5 53 5H74L87 14L130 23Q136 24 134 31L125 69M48 20H65L74 29H113Q118 29 118 34L117 84Q117 90 111 90H30Q25 90 25 85L17 39Q16 32 22 32H54L64 43H105Q110 43 110 49L116 86" />,
  legacy: <path d="M61 32L39 51L61 70M99 32L121 51L99 70M89 24L71 78M16 8H144V93H16Z" />,
  ecommerce: <path d="M24 10H39L55 68H124L138 25H48M64 85A6 6 0 1 1 63 85M115 85A6 6 0 1 1 114 85M75 37V55M99 37V55" />,
  spare: <path d="M67 10L69 34L91 39L103 21C110 38 104 59 80 59L48 92L34 78L65 47C49 35 54 19 67 10ZM99 60L121 82L109 94L86 70M46 36L29 19L39 9L54 25"/>,
};

export default function ProjectIcon({ id }) {
  const game = id === "ballot";
  return (
    <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 160 100" dir="ltr">
      {game || id === "sawlah" ? (
        <>
          <Card x={81} angle={19} color={game ? "#fdf1d8" : "#34cede"} ink={game ? "#d72b2b" : "#12121c"} suit={game && "♥"} />
          <Card x={24} angle={-19} color={game ? "#fbe6c5" : "#ff614b"} ink="#10121a" suit={game && "♠"} />
        </>
      ) : id === "umbrella" ? (
        <path d="M37 5H77V46H37ZM83 5H124V11Q124 46 91 46H83ZM37 52H77V61Q77 93 43 93H37Z" fill="#b695ff" stroke="#d2bcff" strokeWidth="2" strokeLinejoin="round" />
      ) : (
        <g stroke="#fff5dd" strokeWidth="5" fill="none" strokeLinejoin="round" strokeLinecap="round">{icons[id] || icons.legacy}</g>
      )}
    </svg>
  );
}

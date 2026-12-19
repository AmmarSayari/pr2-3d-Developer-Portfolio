// Rendered at build time. Only the selected illustration is sent to each page.
const repeat = (n, draw) => Array.from({length:n}, (_, i) => draw(i)).join('')
const flare = '<path id="spark" d="M0-16Q1-1 12 0Q1 1 0 16Q-1 1-12 0Q-1-1 0-16" fill="#fff"/>'

function horizon() {
  // The outer disk passes behind the shadow; the near edge sweeps across it.
  return `<defs>
    <radialGradient id="corona">
      <stop offset=".44" stop-color="#000"/><stop offset=".48" stop-color="#ff9a47"/>
      <stop offset=".50" stop-color="#fff7c7"/><stop offset=".54" stop-color="#ffa23b"/>
      <stop offset=".65" stop-color="#c75315" stop-opacity=".48"/><stop offset="1" stop-color="#731a00" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="plasma">
      <stop stop-color="#ff5400" stop-opacity="0"/><stop offset=".22" stop-color="#ff9b36"/>
      <stop offset=".42" stop-color="#fffbcf"/><stop offset=".6" stop-color="#ffd996"/>
      <stop offset=".84" stop-color="#d4510d"/><stop offset="1" stop-color="#a93210" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <g transform="translate(180 116) rotate(-14)">
    <circle r="115" fill="url(#corona)"/>
    <g stroke="url(#plasma)" fill="none">
      ${repeat(12,i=>`<path d="M-196 ${i-6} C-52 -3 -97 ${-64-i*1.7} 0 ${-59-i*1.55} S59 0 199 ${i-4}" opacity="${i%3===0?.52:.26}" />`)}
      <ellipse rx="185" ry="9" stroke-width="13" style="filter:blur(7px)"/>
    </g>
    <circle r="56" fill="#020102"/>
    <circle r="55.5" stroke="#ffb269" stroke-opacity=".68" fill="none"/>
    <g class="ls-spin" fill="none" stroke="#fff3bb" stroke-width="2" stroke-dasharray="58 300" style="filter:blur(1px)">
      <circle r="57"/>
    </g>
    <g fill="none" stroke="url(#plasma)">
      <path d="M-202 0Q0 23 202 0" stroke-width="21" style="filter:blur(8px)"/>
      ${repeat(15,i=>`<path d="M-200 ${i*.7-6}Q0 ${8+i*2} 200 ${i*.6-4}" opacity="${i%3===1?.92:.5}" />`)}
      <path class="ls-flow" stroke-width="2" stroke-dasharray="42 56 21 95" d="M-200 -3Q0 22 200 -1"/>
    </g>
  </g>`
}

function base() {
  const points = [[58,137],[121,103],[159,140],[200,57],[249,140],[289,112]]
  return `<defs>${flare}</defs>
    <g stroke="#6bd8ef" fill="none">
      <path d="M58 137 121 103 159 140 200 57 249 140 289 112M159 140 138 181M249 140 270 181M159 140H249" opacity=".56"/>
      <path class="ls-flow" stroke="#f6ffff" stroke-width="1.7" stroke-dasharray="40 174" d="M58 137 121 103 159 140 200 57 249 140 289 112"/>
      <ellipse cx="180" cy="120" rx="139" ry="69" transform="rotate(-26 180 120)" opacity=".28" stroke-dasharray="2 6"/>
    </g>
    <g style="filter:drop-shadow(0 0 6px #3ddfff)">
      ${points.map(([x,y],i)=>`<g transform="translate(${x} ${y}) scale(${[.48,.68,1,1.76,.88,.54][i]})"><circle r="4" fill="#b0faff"/><use href="#spark" class="ls-pulse" style="animation-delay:-${i*.49}s"/></g>`).join('')}
      <circle cx="138" cy="181" r="2.2" fill="white"/><circle cx="270" cy="181" r="2.2" fill="white"/>
    </g>`
}

function atlas() {
  return `<defs>
    <radialGradient id="globe" cx="25%" cy="17%" r="82%">
      <stop stop-color="#fff1c7"/><stop offset=".37" stop-color="#e6a776"/>
      <stop offset=".62" stop-color="#945451"/><stop offset=".84" stop-color="#241c39"/><stop offset="1" stop-color="#0e1223"/>
    </radialGradient>
    <clipPath id="sphere"><circle r="64"/></clipPath>
  </defs>
  <g transform="translate(180 119) rotate(-22)">
    <g stroke="#ffd6a2" fill="none">
      <ellipse rx="152" ry="70" opacity=".36" stroke-dasharray="2 6"/>
      <ellipse rx="118" ry="22" opacity=".6"/>
      <ellipse rx="110" ry="20" opacity=".4" stroke-width="7"/>
    </g>
    <circle r="64" fill="url(#globe)" style="filter:drop-shadow(-4px -2px 10px #ffab654f)"/>
    <g clip-path="url(#sphere)" fill="none">
      ${repeat(26,i=>`<path d="M-70 ${i*5-70}q70 18 140 0" stroke="${i%3?'#fffac6':'#581e08'}" stroke-width="${i%4+1}" opacity=".15"/>`)}
    </g>
    <g fill="none" stroke="#ffdfae">
      <path d="M-110 0a110 20 0 0 0 220 0" stroke-width="7" opacity=".66"/>
      <path d="M-118 0a118 22 0 0 0 236 0M-104 0a104 18 0 0 0 208 0"/>
    </g>
    <g transform="scale(1 .4605)"><g class="ls-spin">
      <g transform="translate(-132 -75)"><g class="ls-counter">
        <circle r="9" transform="scale(1 2.17)" fill="url(#globe)"/>
      </g></g>
      <g transform="translate(132 75)"><g class="ls-counter">
        <circle r="3" transform="scale(1 2.17)" fill="#a3faff"/>
      </g></g>
    </g></g>
  </g>`
}

function arcade() {
  return `<g shape-rendering="crispEdges">
    <g fill="#60eaff">
      ${[[74,84],[289,75],[262,165],[120,36],[107,144]].map(([x,y],i)=>
        `<path class="ls-pulse" style="animation-delay:-${i*.6}s" transform="translate(${x} ${y})" d="M-2-7h4v5h5v4H2v5h-4V2h-5v-4h5Z"/>`).join('')}
    </g>
    <g class="ls-lift">
      <g transform="translate(180 103) scale(6)">
        <path fill="#18214e" d="M-1-11h2v2h2v3h2v8h2v2h2v8H5v-2H3v2h-6v-2h-2v2h-4V4h2V2h2v-8h2v-3h2Z"/>
        <path fill="#ff616b" d="M-1-11h2v2h1v2h1v2h-6v-2h1v-2h1ZM-5 2v6h-2v2h-1V5h1V3h1V2ZM5 2v6h2v2h1V5H7V3H6V2Z"/>
        <path fill="#fff4ce" d="M-3-5h6v2h1V8h-8V-3h1Z"/>
        <path fill="#8d9bc7" d="M2-5h1v2h1V8h-8V6h6Z"/>
        <path fill="#17224c" d="M-2-3h4v1h1v4H2v1h-4V2h-1v-4h1Z"/>
        <path fill="#11bddf" d="M-1-2h2v1h1v2H1v1h-2V1h-1v-2h1Z"/>
        <path fill="#fff" d="M-1-2h1v1h-1ZM-2-1h1v1h-1Z"/>
        <path fill="#d83459" d="M-4 6h8v1h-8Z"/>
        <path fill="#7186b8" d="M-3 9h6v1h-6Z"/>
        <g class="ls-thrust">
          <path fill="#ff663a" d="M-2 11h4v5H1v2h-2v-2h-1Z"/>
          <path fill="#ffdf67" d="M-1 11h2v5h-2Z"/>
          <path fill="#fff" d="M-1 11h2v2h-2Z"/>
        </g>
      </g>
    </g>
    <path fill="#ffbd6c" d="M73 174h5v5h-5zM246 44h4v4h-4zM222 193h4v4h-4z"/>
  </g>`
}

export function illustration(id) {
  const draw = {base, horizon, atlas, arcade}[id]
  return `<svg aria-hidden="true" viewBox="0 0 360 236" xmlns="http://www.w3.org/2000/svg">${draw()}</svg>`
}

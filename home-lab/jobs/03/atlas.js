export const names = ['education','experience','projects','contact']
// Each plate is a list of star positions, connected strokes, and guide stars.
export const maps = [
  [[[19,57],[63,39],[113,19],[198,53],[155,72],[104,93],[58,75],[60,101],[105,121],[153,100],[112,54],[188,73],[188,105],[182,115],[194,115]],
   ['01234560','67895','85','94','10 11 12 13 14 12'],[0,2,3,5,8,12]],
  [[[12,115],[43,70],[65,84],[111,33],[140,71],[162,57],[207,116],[153,108],[103,122],[61,110],[86,91],[112,73],[134,100],[111,11],[143,18],[111,27]],
   ['01234567890','2 10 11 3','11 12 4','10 8 12','3 15 14 13 3'],[0,1,3,5,6,8,11,14]],
  [[[69,95],[95,59],[137,27],[180,12],[166,56],[134,95],[102,112],[90,105],[62,68],[40,92],[127,119],[100,132],[77,116],[47,134],[56,112],[125,47],[142,55],[133,72],[116,64]],
   ['012345670','1 8 9 0','5 10 11 6','0 14 13 12 7','15 16 17 18 15','2 4'],[0,1,3,5,6,13,16]],
  [[[15,58],[71,44],[135,31],[196,15],[171,61],[141,118],[99,92],[76,124],[72,83],[99,79],[129,63]],
   ['0123456780','8 10 3','396','79','65'],[0,3,5,7,8,9]]
]

export function routes(strokes) {
  return strokes.map(s => s.split(s.includes(' ') ? ' ' : '').map(Number))
}

// Photographic point spread, with a warmer core and a faint diffraction halo.
export function star(ctx,x,y,r,tone,spike=0) {
  const halo=ctx.createRadialGradient(x,y,0,x,y,7*r)
  halo.addColorStop(0,'#fffef4')
  halo.addColorStop(.095,tone+'ff')
  halo.addColorStop(.21,tone+'58')
  halo.addColorStop(.5,tone+'16')
  halo.addColorStop(1,tone+'00')
  ctx.fillStyle=halo
  ctx.fillRect(x-7*r,y-7*r,14*r,14*r)
  if(!spike) return
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(.24)
  ctx.fillStyle='#e5faffb0'
  for(let n=0;n<4;n++) {
    ctx.rotate(Math.PI/2)
    ctx.beginPath()
    ctx.moveTo(-r*.28,0)
    ctx.lineTo(0,r*spike)
    ctx.lineTo(r*.28,0)
    ctx.fill()
  }
  ctx.restore()
}

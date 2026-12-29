type Role = 'pilot' | 'alien' | 'spore' | 'drop'
type Body = { x:number, z:number, vx:number, vz:number }

// One velocity update at 60 Hz. Steering and the magnetic lock belong to the caller.
export function flow(b:Body, role:Role, elapsed:number, variant=3):void {
  const dx = Math.max(0, 960-b.x)
  const dz = 300-b.z
  // Gather the stream before it reaches either jamb. Slide along the wall
  // when starting outside the mouth, even with an incoming outward velocity.
  const forward = Math.max(0, dx-28) + 48*Math.max(0, 1-Math.abs(dz)/64)
  const length = Math.hypot(forward,dz) || 1
  const ux = forward/length, uz = dz/length
  const pilot = role==='pilot'
  let terminal = pilot ? 545 : role==='spore' ? 940 : 760
  // Compare steady suction, a propagating front, and heavy cargo that
  // skids briefly before lifting off the deck and overtaking the pilot.
  if (variant===2 && elapsed*48 < dx) terminal = 0
  if (variant===3 && role==='drop') terminal = elapsed<42 ? 236 : 940
  const speed = Math.max(0,b.vx*ux+b.vz*uz)
  const next = speed + (terminal-speed)*(pilot ? .052 : .078)
  // Retain cross-stream steering out on the floor, then ease into the
  // direction of the throat over the last 180 px.
  const lateral = pilot ? (b.vz*ux-b.vx*uz)*.94*Math.min(1,Math.max(0,(dx-48)/180)) : 0
  b.vx = next*ux - lateral*uz
  b.vz = next*uz + lateral*ux
  // Leave room for the pilot's subsequent steering impulse.
  if (pilot && Math.abs(dz)>=64) b.vx = Math.min(b.vx, Math.max(0,dx-28)*60-3)
}

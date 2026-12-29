export function volley(kind: string, angle: number, wave: number, beat: number, variant = 3): { vx: number; vz: number }[] {
  const speed = 155 + Math.min(11, Math.max(0, wave - 1)) * 4
  const velocity = (heading: number, pace = speed) => ({
    vx: Math.cos(heading) * pace,
    vz: Math.sin(heading) * pace,
  })

  if (kind === 'spitter') {
    const count = (variant === 3 ? 4 : 5) + (wave >= 8 ? 2 : 0)
    const spacing = variant === 1 ? 0.21 : wave >= 8 ? 0.23 : 0.29
    return Array.from({ length: count }, (_, i) => velocity(angle + (i - (count - 1) / 2) * spacing))
  }

  if (kind === 'eye') {
    const spokes = wave >= 9 ? 14 : 12
    const spacing = 2 * Math.PI / spokes
    // Omit the pair that straddles the seam. The other spokes still use the same spacing.
    const seam = angle + (variant === 1 ? Math.PI + beat * 0.12 : variant === 2 ? beat * 0.32 + 0.25 : Math.sin(beat * 0.7) * 0.08)
    return Array.from({ length: spokes - 2 }, (_, i) => velocity(seam + (i + 1.5) * spacing, speed - 9))
  }

  if (kind === 'giant') {
    const spokes = wave >= 9 ? 20 : 16
    const phase = variant === 3 ? Math.sin(beat * 0.8) * 0.08 : beat * (variant === 1 ? 0.12 : 0.22)
    return Array.from({ length: spokes }, (_, i) => velocity(angle + phase + i * 2 * Math.PI / spokes, speed - 18))
  }

  return []
}

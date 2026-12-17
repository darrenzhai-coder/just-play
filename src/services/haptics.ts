export function vibrate(pattern: number | number[], enabled: boolean): void {
  if (!enabled || document.hidden || !('vibrate' in navigator)) return
  try {
    navigator.vibrate(pattern)
  } catch {
    // Unsupported or blocked haptics never interrupt interaction.
  }
}
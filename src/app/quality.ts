// Start conservatively on phones even if the first frame is landscape.
// Renderers subsequently adjust resolution against actual frame times.
export function liteDevice(
  width: number,
  cores = navigator.hardwareConcurrency,
  memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8,
  touch = matchMedia('(pointer: coarse)').matches,
) {
  return width < 720 || cores <= 4 || memory <= 4 || (touch && width <= 1180)
}

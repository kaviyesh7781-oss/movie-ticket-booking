/** Hex (#rrggbb) -> rgba() string. Falls back to the input when unparseable. */
export function withAlpha(hex, alpha = 1) {
  if (typeof hex !== 'string' || !/^#([\da-f]{3}|[\da-f]{6})$/i.test(hex)) return hex
  let value = hex.slice(1)
  if (value.length === 3) value = value.split('').map((char) => char + char).join('')
  const r = parseInt(value.slice(0, 2), 16)
  const g = parseInt(value.slice(2, 4), 16)
  const b = parseInt(value.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

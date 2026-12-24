/** Turns a browser's user agent into something a person recognises, such as "Chrome on Windows". */
export function describeBrowser(userAgent: string | null): { name: string; phone: boolean } {
  const ua = userAgent ?? ''
  // The order matters: Edge and Opera also say Chrome, Chrome also says Safari, and Android also says Linux.
  const find = (list: [RegExp, string][]) => list.find(([pattern]) => pattern.test(ua))?.[1]
  const browser = find([
    [/Edg|EdgiOS/, 'Edge'], [/OPR|Opera/, 'Opera'], [/SamsungBrowser/, 'Samsung Internet'],
    [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari'],
  ])
  const system = find([
    [/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'], [/Windows/, 'Windows'],
    [/Macintosh|Mac OS/, 'Mac'], [/CrOS/, 'Chromebook'], [/Linux/, 'Linux'],
  ])
  return {
    name: browser && system ? `${browser} on ${system}` : browser ?? system ?? 'Unknown browser',
    phone: /iPhone|iPad|Android/.test(ua),
  }
}

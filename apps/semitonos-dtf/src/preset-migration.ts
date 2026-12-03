import {maxPreSmooth} from './refine.ts'

export function migratePresetSettings<T extends object>(settings:T,defaults:Record<string,unknown>) {
  const result={...settings} as Record<string,unknown>
  for(const key of ['cornerRadiusMm','edgeMask','edgeMaskSizeMm','temperature','tint','autoToneStrength','autoContrastStrength','autoColorStrength','autoTone','autoContrast','autoColor','solidAlpha','screenScope']) {
    if(result[key]===undefined)result[key]=defaults[key]
  }
  // Presets saved during the release that offered up to 5 px remain usable.
  if(typeof result.preSmooth==='number' && result.preSmooth>maxPreSmooth && result.preSmooth<=5) result.preSmooth=maxPreSmooth
  return result
}

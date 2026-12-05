const HALF_SENSOR = 12

export const LENSES = [14, 18, 24, 35, 50, 85, 135]

export const fovToFocal = (fov: number) => HALF_SENSOR / Math.tan((fov * Math.PI) / 360)

export const focalToFov = (mm: number) => Math.round(((360 / Math.PI) * Math.atan(HALF_SENSOR / mm)) * 10) / 10

export const nearestLens = (fov: number) => {
  const mm = fovToFocal(fov)
  return LENSES.reduce((best, l) => (Math.abs(Math.log(l / mm)) < Math.abs(Math.log(best / mm)) ? l : best))
}

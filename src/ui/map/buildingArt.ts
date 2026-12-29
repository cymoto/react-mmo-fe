/**
 * The village buildings that have a picture on their card in the village panel
 * (drawn by scripts/draw-building-art.mjs into public/art/buildings/). Only the
 * hospital and the community center have one so far; the rest show no picture.
 */
import type { BuildingKind } from '../../map/resources'

const BUILDING_ART: Partial<Record<BuildingKind, string>> = {
  hospital: '/art/buildings/hospital.svg',
  communityCenter: '/art/buildings/community-center.svg',
}

/** This building's picture, or null if it has none yet. */
export const buildingArt = (kind: BuildingKind): string | null => {
  return BUILDING_ART[kind] ?? null
}

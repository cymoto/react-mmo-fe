/**
 * Each village building's picture on its card in the village panel
 * (drawn by scripts/draw-building-art.mjs into public/art/buildings/).
 * It's a Record over every BuildingKind, so adding a new kind of building
 * without a picture is a type error here.
 */
import type { BuildingKind } from '../../map/resources'

const BUILDING_ART: Record<BuildingKind, string> = {
  copperMine: '/art/buildings/copper-mine.svg',
  alchemist: '/art/buildings/alchemist.svg',
  fletcher: '/art/buildings/fletcher.svg',
  mageOutpost: '/art/buildings/mage-outpost.svg',
  temple: '/art/buildings/temple.svg',
  garrison: '/art/buildings/garrison.svg',
  stable: '/art/buildings/stable.svg',
  hospital: '/art/buildings/hospital.svg',
  communityCenter: '/art/buildings/community-center.svg',
  farm: '/art/buildings/farm.svg',
  apothecary: '/art/buildings/apothecary.svg',
}

/** This building's picture (a path the site serves from public/). */
export const buildingArt = (kind: BuildingKind): string => {
  return BUILDING_ART[kind]
}

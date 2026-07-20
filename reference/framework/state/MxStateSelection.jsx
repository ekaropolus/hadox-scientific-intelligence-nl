'use client'

import { GlobalRegionSelector, getPermittedRegionReports, useRegionSelection } from './RegionSelection'

export const getPermittedStateReports = getPermittedRegionReports

export const useMxStateSelection = () => {
  const { selectedRegion, permittedRegions, setSelectedRegion } = useRegionSelection()
  return {
    selectedState: selectedRegion,
    permittedStates: permittedRegions,
    setSelectedState: setSelectedRegion,
  }
}

export const MxGlobalStateSelector = GlobalRegionSelector

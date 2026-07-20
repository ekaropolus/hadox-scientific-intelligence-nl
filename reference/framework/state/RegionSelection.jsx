'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Form } from 'react-bootstrap'
import { stateReports } from '@/modules/nl-regions/reportConfig'

const STORAGE_KEY = 'nl-hadox-active-region'
const CHANGE_EVENT = 'nl-hadox-region-change'
const DEFAULT_ALLOWED_REGIONS = 'groningen,friesland,drenthe,overijssel,flevoland,gelderland,utrecht,noord-holland,zuid-holland,zeeland,noord-brabant,limburg'

const configuredAllowedRegionIds = () =>
  (process.env.NEXT_PUBLIC_NL_ALLOWED_REGIONS || DEFAULT_ALLOWED_REGIONS)
    .split(',')
    .map((region) => region.trim().toLowerCase())
    .filter(Boolean)

export const getPermittedRegionReports = () => {
  const allowedIds = configuredAllowedRegionIds()
  const permitted = stateReports.filter((region) => allowedIds.includes(region.id))
  return permitted.length ? permitted : stateReports
}

const resolveRegion = (regionId, permittedRegions) => permittedRegions.find((region) => region.id === regionId) ?? permittedRegions[0] ?? stateReports[0]

const readStoredRegion = (permittedRegions) => {
  if (typeof window === 'undefined') return permittedRegions[0] ?? stateReports[0]
  return resolveRegion(window.localStorage.getItem(STORAGE_KEY), permittedRegions)
}

export const useRegionSelection = () => {
  const permittedRegions = useMemo(() => getPermittedRegionReports(), [])
  const [selectedRegion, setSelectedRegionValue] = useState(() => readStoredRegion(permittedRegions))

  const setSelectedRegion = useCallback(
    (regionOrId) => {
      const next = resolveRegion(typeof regionOrId === 'string' ? regionOrId : regionOrId?.id, permittedRegions)
      setSelectedRegionValue(next)
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEY, next.id)
        window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: { regionId: next.id } }))
      }
    },
    [permittedRegions],
  )

  useEffect(() => {
    const syncSelection = (event) => {
      const regionId = event?.detail?.regionId ?? window.localStorage.getItem(STORAGE_KEY)
      setSelectedRegionValue(resolveRegion(regionId, permittedRegions))
    }

    syncSelection()
    window.addEventListener(CHANGE_EVENT, syncSelection)
    window.addEventListener('storage', syncSelection)

    return () => {
      window.removeEventListener(CHANGE_EVENT, syncSelection)
      window.removeEventListener('storage', syncSelection)
    }
  }, [permittedRegions])

  return { selectedRegion, permittedRegions, setSelectedRegion }
}

export const GlobalRegionSelector = ({ className = '' }) => {
  const { selectedRegion, permittedRegions, setSelectedRegion } = useRegionSelection()

  return (
    <div className={`global-region-selector ${className}`}>
      <Form.Label className="visually-hidden" htmlFor="global-region-selector">
        Active report region
      </Form.Label>
      <Form.Select
        id="global-region-selector"
        size="sm"
        aria-label="Active report region"
        value={selectedRegion.id}
        onChange={(event) => setSelectedRegion(event.target.value)}
        style={{ minWidth: 132 }}
      >
        {permittedRegions.map((region) => (
          <option value={region.id} key={region.id}>
            {region.title}
          </option>
        ))}
      </Form.Select>
    </div>
  )
}

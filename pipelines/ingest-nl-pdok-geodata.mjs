import fs from 'node:fs'
import path from 'node:path'

const appRoot = process.cwd()
const reportRoot = path.join(appRoot, 'public/reports')
const publicMunicipalDir = path.join(appRoot, 'public/geodata/nl-municipal')
const workingRoot = path.resolve(process.env.NL_ENRICHMENT_ROOT || path.join(appRoot, 'working-data'))
const rawDir = path.join(workingRoot, '01_raw/pdok')
const normalizedDir = path.join(workingRoot, '02_normalized/geodata')
const fetchTimeoutMs = Number(process.env.NL_FETCH_TIMEOUT_MS || 20000)

const collections = {
  municipalities: {
    id: 'gemeentegebied',
    url: 'https://api.pdok.nl/kadaster/bestuurlijkegebieden/ogc/v1/collections/gemeentegebied/items?f=json&limit=1000',
    rawFile: 'gemeentegebied.geojson',
  },
  municipalityLabelPoints: {
    id: 'gemeente_labelpoint',
    url: 'https://api.pdok.nl/cbs/gebiedsindelingen/ogc/v1/collections/gemeente_labelpoint/items?f=json&limit=1000',
    rawFile: 'gemeente_labelpoint.geojson',
  },
  provinces: {
    id: 'provinciegebied',
    url: 'https://api.pdok.nl/kadaster/bestuurlijkegebieden/ogc/v1/collections/provinciegebied/items?f=json&limit=1000',
    rawFile: 'provinciegebied.geojson',
  },
}

function ensureDirs() {
  fs.mkdirSync(rawDir, { recursive: true })
  fs.mkdirSync(normalizedDir, { recursive: true })
  fs.mkdirSync(publicMunicipalDir, { recursive: true })
}

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(fetchTimeoutMs) })
  if (!response.ok) {
    throw new Error(`Fetch failed ${response.status}: ${url}\n${await response.text()}`)
  }
  return response.json()
}

function readCachedJson(file, error) {
  if (!fs.existsSync(file)) throw error
  console.warn(`Fetch failed; using cached PDOK payload ${file}: ${error.message}`)
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

function nextLink(collection) {
  return collection.links?.find((link) => link.rel === 'next')?.href
}

async function fetchCollection(collection) {
  const cacheFile = path.join(rawDir, collection.rawFile)
  const features = []
  let url = collection.url
  try {
    while (url) {
      const page = await getJson(url)
      features.push(...(page.features ?? []))
      url = nextLink(page)
    }
    return {
      type: 'FeatureCollection',
      name: collection.id,
      source: collection.url,
      fetched_at: new Date().toISOString(),
      features,
    }
  } catch (error) {
    return readCachedJson(cacheFile, error)
  }
}

function flattenCoordinates(geometry) {
  const points = []
  const visit = (value) => {
    if (!Array.isArray(value)) return
    if (typeof value[0] === 'number' && typeof value[1] === 'number') {
      points.push([value[0], value[1]])
      return
    }
    for (const child of value) visit(child)
  }
  visit(geometry?.coordinates)
  return points
}

function bboxCenter(geometry) {
  const points = flattenCoordinates(geometry)
  if (!points.length) return { longitude: '', latitude: '', bbox: '' }
  let minLon = Infinity
  let minLat = Infinity
  let maxLon = -Infinity
  let maxLat = -Infinity
  for (const [lon, lat] of points) {
    if (lon < minLon) minLon = lon
    if (lon > maxLon) maxLon = lon
    if (lat < minLat) minLat = lat
    if (lat > maxLat) maxLat = lat
  }
  return {
    longitude: ((minLon + maxLon) / 2).toFixed(6),
    latitude: ((minLat + maxLat) / 2).toFixed(6),
    bbox: [minLon, minLat, maxLon, maxLat].map((value) => value.toFixed(6)).join(';'),
  }
}

function ringCentroid(ring) {
  if (!Array.isArray(ring) || ring.length < 4) return null
  let areaTwice = 0
  let centroidLonTimesArea = 0
  let centroidLatTimesArea = 0
  for (let index = 0; index < ring.length - 1; index += 1) {
    const [lonA, latA] = ring[index]
    const [lonB, latB] = ring[index + 1]
    const cross = lonA * latB - lonB * latA
    areaTwice += cross
    centroidLonTimesArea += (lonA + lonB) * cross
    centroidLatTimesArea += (latA + latB) * cross
  }
  if (Math.abs(areaTwice) < 1e-12) return null
  return {
    area: areaTwice / 2,
    longitude: centroidLonTimesArea / (3 * areaTwice),
    latitude: centroidLatTimesArea / (3 * areaTwice),
  }
}

function polygonWeightedCentroid(geometry) {
  const polygons = geometry?.type === 'Polygon'
    ? [geometry.coordinates]
    : geometry?.type === 'MultiPolygon'
      ? geometry.coordinates
      : []
  let weightedLon = 0
  let weightedLat = 0
  let totalArea = 0
  for (const polygon of polygons) {
    for (const ring of polygon) {
      const centroid = ringCentroid(ring)
      if (!centroid) continue
      weightedLon += centroid.longitude * centroid.area
      weightedLat += centroid.latitude * centroid.area
      totalArea += centroid.area
    }
  }
  if (Math.abs(totalArea) < 1e-12) return null
  return {
    longitude: (weightedLon / totalArea).toFixed(6),
    latitude: (weightedLat / totalArea).toFixed(6),
  }
}

function buildLatestLabelPointIndex(labelPointGeojson) {
  const features = labelPointGeojson.features ?? []
  const latestYear = Math.max(...features.map((feature) => Number(feature.properties?.jaarcode ?? 0)))
  const byCode = new Map()
  for (const feature of features) {
    const properties = feature.properties ?? {}
    if (Number(properties.jaarcode ?? 0) !== latestYear) continue
    const code = String(properties.statcode ?? '')
    if (!code) continue
    byCode.set(code, feature)
  }
  return { byCode, latestYear }
}

function csvEscape(value) {
  const text = String(value ?? '')
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function writeCsv(file, headers, rows) {
  const body = [
    headers.join(','),
    ...rows.map((row) => headers.map((header) => csvEscape(row[header])).join(',')),
  ].join('\n')
  fs.writeFileSync(file, `${body}\n`)
}

function parseCsv(text) {
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    const next = text[index + 1]
    if (char === '"' && inQuotes && next === '"') {
      field += '"'
      index += 1
      continue
    }
    if (char === '"') {
      inQuotes = !inQuotes
      continue
    }
    if (char === ',' && !inQuotes) {
      row.push(field)
      field = ''
      continue
    }
    if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && next === '\n') index += 1
      row.push(field)
      if (row.some((value) => value !== '')) rows.push(row)
      row = []
      field = ''
      continue
    }
    field += char
  }
  if (field || row.length) {
    row.push(field)
    if (row.some((value) => value !== '')) rows.push(row)
  }
  if (!rows.length) return { headers: [], records: [] }
  const headers = rows[0]
  const records = rows.slice(1).map((values) => Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ''])))
  return { headers, records }
}

function writeParsedCsv(file, headers, records) {
  const body = [
    headers.join(','),
    ...records.map((record) => headers.map((header) => csvEscape(record[header])).join(',')),
  ].join('\n')
  fs.writeFileSync(file, `${body}\n`)
}

function municipalityCode(properties) {
  return String(properties.identificatie ?? properties.code ?? '').startsWith('GM')
    ? String(properties.identificatie)
    : `GM${String(properties.code ?? '').padStart(4, '0')}`
}

function featureCoordinate(feature, labelPointIndex) {
  const properties = feature.properties ?? {}
  const code = municipalityCode(properties)
  const bbox = bboxCenter(feature.geometry)
  const labelPoint = labelPointIndex.byCode.get(code)
  const labelCoordinates = labelPoint?.geometry?.type === 'Point' ? labelPoint.geometry.coordinates : null
  if (Array.isArray(labelCoordinates) && Number.isFinite(labelCoordinates[0]) && Number.isFinite(labelCoordinates[1])) {
    return {
      longitude: Number(labelCoordinates[0]).toFixed(6),
      latitude: Number(labelCoordinates[1]).toFixed(6),
      bbox: bbox.bbox,
      source: collections.municipalityLabelPoints.url,
      method: 'official_cbs_label_point',
      year: String(labelPoint.properties?.jaarcode ?? labelPointIndex.latestYear),
    }
  }

  const centroid = polygonWeightedCentroid(feature.geometry)
  if (centroid?.latitude && centroid?.longitude) {
    return {
      ...centroid,
      bbox: bbox.bbox,
      source: collections.municipalities.url,
      method: 'polygon_area_weighted_centroid_from_official_geometry',
      year: '2026',
    }
  }

  return {
    longitude: bbox.longitude,
    latitude: bbox.latitude,
    bbox: bbox.bbox,
    source: collections.municipalities.url,
    method: 'bbox_center_from_official_geometry_fallback',
    year: '2026',
  }
}

function buildMunicipalityCentroids(municipalityGeojson, labelPointGeojson) {
  const labelPointIndex = buildLatestLabelPointIndex(labelPointGeojson)
  return municipalityGeojson.features
    .map((feature) => {
      const properties = feature.properties ?? {}
      const code = municipalityCode(properties)
      const coordinate = featureCoordinate(feature, labelPointIndex)
      const provinceCode = String(properties.ligt_in_provincie_code ?? '')
      return {
        local_unit_code: code,
        local_unit_name: properties.naam ?? '',
        province_code: provinceCode ? `PV${provinceCode}` : '',
        province_name: properties.ligt_in_provincie_naam ?? '',
        latitude: coordinate.latitude,
        longitude: coordinate.longitude,
        bbox: coordinate.bbox,
        geometry_type: feature.geometry?.type ?? '',
        geometry_source: coordinate.source,
        geometry_method: coordinate.method,
        geometry_year: coordinate.year,
        join_status: coordinate.latitude && coordinate.longitude ? 'ready' : 'missing_geometry',
      }
    })
    .sort((left, right) => left.local_unit_code.localeCompare(right.local_unit_code))
}

function updateOpportunityGraphs(centroids) {
  const centroidByCode = new Map(centroids.map((row) => [row.local_unit_code, row]))
  const updated = []
  const reportDirs = fs.readdirSync(reportRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory())
  for (const reportDir of reportDirs) {
    const detailDir = path.join(reportRoot, reportDir.name, '04_csv_detail')
    if (!fs.existsSync(detailDir)) continue
    const geometryTables = fs.readdirSync(detailDir)
      .filter((name) => name.endsWith('_opportunity_graph.csv') || name.endsWith('_market_entry_segment_evidence.csv'))
    for (const tableFile of geometryTables) {
      const filePath = path.join(detailDir, tableFile)
      const parsed = parseCsv(fs.readFileSync(filePath, 'utf8'))
      let matched = 0
      for (const record of parsed.records) {
        const centroid = centroidByCode.get(record.municipality_code)
        if (!centroid) continue
        record.latitude = centroid.latitude
        record.longitude = centroid.longitude
        record.locality_territory_units = record.locality_territory_units || '1'
        record.settlement_type = record.settlement_type || 'municipality'
        matched += 1
      }
      writeParsedCsv(filePath, parsed.headers, parsed.records)
      updated.push({ report: reportDir.name, file: filePath, rows: parsed.records.length, matched })
    }
  }
  return updated
}

function writePublicMunicipalityGeojson(municipalityGeojson) {
  const byProvince = new Map()
  for (const feature of municipalityGeojson.features ?? []) {
    const properties = feature.properties ?? {}
    const provinceCode = String(properties.ligt_in_provincie_code ?? '')
    if (!provinceCode) continue
    const publicFeature = {
      type: 'Feature',
      properties: {
        cvegeo: municipalityCode(properties),
        cve_mun: municipalityCode(properties),
        nomgeo: properties.naam ?? '',
        province_code: `PV${provinceCode}`,
        province_name: properties.ligt_in_provincie_naam ?? '',
      },
      geometry: feature.geometry,
    }
    const key = `PV${provinceCode}`
    const current = byProvince.get(key) ?? []
    current.push(publicFeature)
    byProvince.set(key, current)
  }

  const written = []
  for (const [provinceCode, features] of byProvince.entries()) {
    const file = path.join(publicMunicipalDir, `${provinceCode}.geojson`)
    fs.writeFileSync(file, `${JSON.stringify({
      type: 'FeatureCollection',
      name: `nl_municipal_${provinceCode}`,
      source: collections.municipalities.url,
      generated_at: new Date().toISOString(),
      features,
    })}\n`)
    written.push({ provinceCode, features: features.length, file })
  }
  return written.sort((left, right) => left.provinceCode.localeCompare(right.provinceCode))
}

async function main() {
  ensureDirs()
  const municipalityGeojson = await fetchCollection(collections.municipalities)
  const municipalityLabelPointGeojson = await fetchCollection(collections.municipalityLabelPoints)
  const provinceGeojson = await fetchCollection(collections.provinces)

  fs.writeFileSync(path.join(rawDir, collections.municipalities.rawFile), JSON.stringify(municipalityGeojson))
  fs.writeFileSync(path.join(rawDir, collections.municipalityLabelPoints.rawFile), JSON.stringify(municipalityLabelPointGeojson))
  fs.writeFileSync(path.join(rawDir, collections.provinces.rawFile), JSON.stringify(provinceGeojson))

  const centroids = buildMunicipalityCentroids(municipalityGeojson, municipalityLabelPointGeojson)
  const publicMunicipalityFiles = writePublicMunicipalityGeojson(municipalityGeojson)
  writeCsv(path.join(normalizedDir, 'nl_municipality_centroids.csv'), [
    'local_unit_code',
    'local_unit_name',
    'province_code',
    'province_name',
    'latitude',
    'longitude',
    'bbox',
    'geometry_type',
    'geometry_source',
    'geometry_method',
    'geometry_year',
    'join_status',
  ], centroids)

  const updated = updateOpportunityGraphs(centroids)
  console.log(`Fetched ${municipalityGeojson.features.length} municipality geometries`)
  console.log(`Fetched ${municipalityLabelPointGeojson.features.length} municipality label-point records`)
  console.log(`Fetched ${provinceGeojson.features.length} province geometries`)
  console.log(`Wrote ${centroids.length} municipality centroids`)
  for (const item of publicMunicipalityFiles) {
    console.log(`Wrote public ${item.provinceCode} municipality map: ${item.features} features`)
  }
  for (const item of updated) {
    console.log(`Updated ${item.report}: ${item.matched}/${item.rows} opportunity rows`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})

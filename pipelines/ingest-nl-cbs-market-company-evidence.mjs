import fs from 'node:fs'
import path from 'node:path'

const appRoot = process.cwd()
const reportRoot = path.join(appRoot, 'public/reports')
const workingRoot = path.resolve(process.env.NL_ENRICHMENT_ROOT || path.join(appRoot, 'working-data'))
const rawDir = path.join(workingRoot, '01_raw/cbs')
const normalizedDir = path.join(workingRoot, '02_normalized/company_evidence')

const cbsSizeTable = '81588NED'
const cbsRegionalEstablishmentTable = '81575NED'
const cbsSizePeriod = process.env.NL_CBS_SIZE_PERIOD

const sectorDefinitions = [
  { code: 'A', cbsKey: '301000 ', label: 'Agriculture and food systems' },
  { code: 'C', cbsKey: '307500 ', label: 'Manufacturing and high-tech systems' },
  { code: 'H', cbsKey: '383100 ', label: 'Transport and logistics' },
  { code: 'J', cbsKey: '391600 ', label: 'Information and communication' },
  { code: 'M', cbsKey: '403300 ', label: 'Professional scientific and technical services' },
  { code: 'Q', cbsKey: '422400 ', label: 'Health and social work' },
]

const sizeSegments = [
  { key: 'solo', label: '1 worker', field: 'k_1WerkzaamPersoon_2', group: 'small' },
  { key: 'micro_2_9', label: '2-9 workers', field: 'k_2Tot10WerkzamePersonen_18', group: 'small' },
  { key: 'small_10_49', label: '10-49 workers', field: 'k_10Tot50WerkzamePersonen_19', group: 'medium' },
  { key: 'medium_50_249', label: '50-249 workers', field: 'k_50Tot250WerkzamePersonen_20', group: 'medium' },
  {
    key: 'large_250_plus',
    label: '250+ workers',
    fields: ['k_250Tot500WerkzamePersonen_12', 'k_500Tot1000WerkzamePersonen_13', 'k_1000Tot2000WerkzamePersonen_14', 'k_2000WerkzamePersonenOfMeer_15'],
    group: 'large',
  },
]

function ensureDirs() {
  fs.mkdirSync(rawDir, { recursive: true })
  fs.mkdirSync(normalizedDir, { recursive: true })
}

function csvEscape(value) {
  const text = String(value ?? '')
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function writeCsv(file, headers, rows) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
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

async function getJson(url) {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Fetch failed ${response.status}: ${url}\n${await response.text()}`)
  }
  return response.json()
}

function datasetUrl(table, entity, params = {}) {
  const url = new URL(`https://opendata.cbs.nl/ODataApi/OData/${table}/${entity}`)
  url.searchParams.set('$format', 'json')
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value)
  }
  return url
}

async function fetchRows(table, entity, params = {}) {
  const rows = []
  let url = datasetUrl(table, entity, params).toString()
  while (url) {
    const json = await getJson(url)
    rows.push(...(json.value ?? []))
    url = json['odata.nextLink'] ?? null
  }
  return rows
}

async function latestSizePeriod() {
  if (cbsSizePeriod) return cbsSizePeriod
  const periods = await fetchRows(cbsSizeTable, 'Perioden')
  const quarterRows = periods.filter((row) => /^\d{4}KW\d{2}$/.test(row.Key ?? ''))
  return quarterRows.at(-1)?.Key ?? periods.at(-1)?.Key
}

function numberValue(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

function segmentValue(row, segment) {
  if (segment.field) return numberValue(row[segment.field])
  return (segment.fields ?? []).reduce((sum, field) => sum + numberValue(row[field]), 0)
}

function share(value, total) {
  if (!total) return 0
  return value / total
}

function percent(value) {
  return `${(numberValue(value) * 100).toFixed(1)}%`
}

function rounded(value) {
  return Math.round(numberValue(value))
}

function dominantSegment(prior) {
  return [...sizeSegments].sort((left, right) => numberValue(prior[`${right.key}_share`]) - numberValue(prior[`${left.key}_share`]))[0]
}

function buildPrior(row, period, sector) {
  const total = numberValue(row.TotaalBedrijven_1)
  const legalEntities = numberValue(row.TotaalRechtspersonen_26)
  const naturalPersons = numberValue(row.TotaalNatuurlijkePersonen_21)
  const bvNv = numberValue(row.BeslotenVennootschapBV_27) + numberValue(row.NaamlozeVennootschapNV_28)
  const base = {
    sector2: sector.code,
    cbs_sector_key: sector.cbsKey.trim(),
    sector2_label: sector.label,
    period,
    total_companies: total,
    natural_person_count: naturalPersons,
    natural_person_share: share(naturalPersons, total).toFixed(4),
    legal_entity_count: legalEntities,
    legal_entity_share: share(legalEntities, total).toFixed(4),
    bv_nv_count: bvNv,
    bv_nv_share: share(bvNv, total).toFixed(4),
    company_discovery_status: 'aggregate official prior; named-company discovery requires KVK number list, bulk delivery, or licensed API',
    source_url: `https://opendata.cbs.nl/ODataApi/OData/${cbsSizeTable}`,
    privacy_boundary: 'no named companies and no personal/contact data in this CBS table',
  }
  for (const segment of sizeSegments) {
    const value = segmentValue(row, segment)
    base[`${segment.key}_count`] = value
    base[`${segment.key}_share`] = share(value, total).toFixed(4)
  }
  const dominant = dominantSegment(base)
  base.dominant_size_segment = dominant.label
  base.dominant_size_group = dominant.group
  return base
}

async function fetchPriors(period) {
  const rows = []
  for (const sector of sectorDefinitions) {
    const data = await fetchRows(cbsSizeTable, 'TypedDataSet', {
      '$filter': `Perioden eq '${period}' and BedrijfstakkenBranchesSBI2008 eq '${sector.cbsKey}'`,
      '$top': '1',
    })
    if (!data.length) throw new Error(`No CBS ${cbsSizeTable} row for ${sector.code} in ${period}`)
    rows.push({ sector, row: data[0] })
  }
  return rows
}

function priorSummary(prior) {
  return sizeSegments
    .map((segment) => `${segment.label} ${percent(prior[`${segment.key}_share`])}`)
    .join('; ')
}

function readCsvFile(file) {
  return parseCsv(fs.readFileSync(file, 'utf8'))
}

function updateSectorSummary(file, priorBySector) {
  const parsed = readCsvFile(file)
  for (const record of parsed.records) {
    const prior = priorBySector.get(record.sector2)
    if (!prior) continue
    record.top_size_labels = `CBS ${cbsSizeTable} national sector prior (${prior.period}): ${priorSummary(prior)}`
  }
  writeParsedCsv(file, parsed.headers, parsed.records)
  return parsed.records
}

function updatePilotClients(file, priorByLabel) {
  if (!fs.existsSync(file)) return 0
  const parsed = readCsvFile(file)
  let changed = 0
  for (const record of parsed.records) {
    const prior = priorByLabel.get(record.sector2_label)
    if (!prior) continue
    const dominant = dominantSegment(prior)
    const anchorShare = numberValue(prior.medium_50_249_share) + numberValue(prior.large_250_plus_share)
    record.size_label = `CBS sector prior: ${dominant.label} dominant; 50+ worker share ${percent(anchorShare)}`
    changed += 1
  }
  writeParsedCsv(file, parsed.headers, parsed.records)
  return changed
}

function buildRegionalSizeMix(region, sectorRows, priorBySector) {
  return sectorRows.flatMap((sectorRow) => {
    const prior = priorBySector.get(sectorRow.sector2)
    if (!prior) return []
    const establishments = numberValue(sectorRow.establishments)
    return sizeSegments.map((segment) => {
      const nationalShare = numberValue(prior[`${segment.key}_share`])
      return {
        country: sectorRow.country,
        state_code: sectorRow.state_code,
        state_name: sectorRow.state_name,
        sector2: sectorRow.sector2,
        sector2_label: sectorRow.sector2_label,
        cbs_size_period: prior.period,
        cbs_establishment_source_period: 'see sector summary manifest',
        size_segment: segment.key,
        size_group: segment.group,
        size_label: segment.label,
        national_sector_companies: prior.total_companies,
        national_segment_companies: prior[`${segment.key}_count`],
        national_segment_share: nationalShare.toFixed(4),
        regional_sector_establishments: establishments,
        estimated_regional_establishments: rounded(establishments * nationalShare),
        company_discovery_status: prior.company_discovery_status,
        evidence_basis: `CBS ${cbsRegionalEstablishmentTable} regional establishment count multiplied by CBS ${cbsSizeTable} national sector size share`,
        source_urls: `https://opendata.cbs.nl/ODataApi/OData/${cbsRegionalEstablishmentTable}; https://opendata.cbs.nl/ODataApi/OData/${cbsSizeTable}`,
        privacy_boundary: prior.privacy_boundary,
      }
    })
  })
}

function buildSegmentEvidence(opportunityRows, priorBySector) {
  return opportunityRows.flatMap((row) => {
    const prior = priorBySector.get(row.sector2)
    if (!prior) return []
    const localSectorEstablishments = numberValue(row.locality_sector_establishments)
    return sizeSegments
      .map((segment) => {
        const segmentShare = numberValue(prior[`${segment.key}_share`])
        const estimated = localSectorEstablishments * segmentShare
        return {
          ...row,
          denue_id: `${row.denue_id}-${segment.key}`,
          unit_type: 'modelled company-size segment from official aggregate data',
          size_label: segment.label,
          size_group: segment.group,
          locality_sector_establishments: rounded(estimated),
          municipality_sector_establishments: rounded(numberValue(row.municipality_sector_establishments) * segmentShare),
          cbs_size_period: prior.period,
          national_segment_share: segmentShare.toFixed(4),
          company_discovery_status: prior.company_discovery_status,
          evidence_basis: `CBS ${cbsRegionalEstablishmentTable} municipality-sector aggregate multiplied by CBS ${cbsSizeTable} national sector size prior`,
          privacy_boundary: prior.privacy_boundary,
        }
      })
      .filter((record) => numberValue(record.locality_sector_establishments) > 0)
  })
}

function appendManifestEntry(manifestFile) {
  if (!fs.existsSync(manifestFile)) return
  const parsed = readCsvFile(manifestFile)
  const exists = parsed.records.some((record) => record.artifact === 'CBS company-size and legal-form priors')
  if (exists) return
  parsed.records.push({
    artifact: 'CBS company-size and legal-form priors',
    path: `https://opendata.cbs.nl/ODataApi/OData/${cbsSizeTable}`,
    source_status: 'official CBS OData national sector prior',
    notes: 'National company size and legal-form shares by SBI sector; used to estimate market-entry segments where regional named company data is not yet lawfully available.',
  })
  writeParsedCsv(manifestFile, parsed.headers, parsed.records)
}

function processReports(priors) {
  const priorBySector = new Map(priors.map((prior) => [prior.sector2, prior]))
  const priorByLabel = new Map(priors.map((prior) => [prior.sector2_label, prior]))
  const regionOutputs = []
  const reportDirs = fs.readdirSync(reportRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory())
  for (const reportDir of reportDirs) {
    const coreDir = path.join(reportRoot, reportDir.name, '03_csv_core')
    const detailDir = path.join(reportRoot, reportDir.name, '04_csv_detail')
    if (!fs.existsSync(coreDir) || !fs.existsSync(detailDir)) continue
    const sectorFileName = fs.readdirSync(coreDir).find((name) => name.endsWith('_sector_summary.csv'))
    const opportunityFileName = fs.readdirSync(detailDir).find((name) => name.endsWith('_opportunity_graph.csv'))
    if (!sectorFileName || !opportunityFileName) continue
    const prefix = sectorFileName.replace('_sector_summary.csv', '')
    const sectorFile = path.join(coreDir, sectorFileName)
    const opportunityFile = path.join(detailDir, opportunityFileName)
    const sectorRows = updateSectorSummary(sectorFile, priorBySector)
    const opportunityRows = readCsvFile(opportunityFile).records
    const regionalSizeMix = buildRegionalSizeMix(reportDir.name, sectorRows, priorBySector)
    const segmentEvidence = buildSegmentEvidence(opportunityRows, priorBySector)
    writeCsv(path.join(coreDir, `${prefix}_market_company_segments.csv`), [
      'country',
      'state_code',
      'state_name',
      'sector2',
      'sector2_label',
      'cbs_size_period',
      'cbs_establishment_source_period',
      'size_segment',
      'size_group',
      'size_label',
      'national_sector_companies',
      'national_segment_companies',
      'national_segment_share',
      'regional_sector_establishments',
      'estimated_regional_establishments',
      'company_discovery_status',
      'evidence_basis',
      'source_urls',
      'privacy_boundary',
    ], regionalSizeMix)
    writeCsv(path.join(detailDir, `${prefix}_market_entry_segment_evidence.csv`), [
      ...Object.keys(segmentEvidence[0] ?? {}),
    ], segmentEvidence)
    const pilotFile = path.join(coreDir, `${prefix}_grounded_package_pilot_clients_concrete.csv`)
    const pilotRowsChanged = updatePilotClients(pilotFile, priorByLabel)
    appendManifestEntry(path.join(reportRoot, reportDir.name, '00_overview/manifest.csv'))
    regionOutputs.push({
      report: reportDir.name,
      sizeMixRows: regionalSizeMix.length,
      segmentRows: segmentEvidence.length,
      pilotRowsChanged,
    })
  }
  return regionOutputs
}

async function main() {
  ensureDirs()
  const period = await latestSizePeriod()
  const fetched = await fetchPriors(period)
  const rawPayload = {
    source_table: cbsSizeTable,
    period,
    fetched_at: new Date().toISOString(),
    rows: fetched.map((item) => ({ sector: item.sector, row: item.row })),
  }
  fs.writeFileSync(path.join(rawDir, `${cbsSizeTable}_company_size_${period}.json`), JSON.stringify(rawPayload))

  const priors = fetched.map((item) => buildPrior(item.row, period, item.sector))
  writeCsv(path.join(normalizedDir, 'nl_company_size_priors_by_sector.csv'), [
    'sector2',
    'cbs_sector_key',
    'sector2_label',
    'period',
    'total_companies',
    'solo_count',
    'solo_share',
    'micro_2_9_count',
    'micro_2_9_share',
    'small_10_49_count',
    'small_10_49_share',
    'medium_50_249_count',
    'medium_50_249_share',
    'large_250_plus_count',
    'large_250_plus_share',
    'dominant_size_segment',
    'dominant_size_group',
    'natural_person_count',
    'natural_person_share',
    'legal_entity_count',
    'legal_entity_share',
    'bv_nv_count',
    'bv_nv_share',
    'company_discovery_status',
    'source_url',
    'privacy_boundary',
  ], priors)

  const regionOutputs = processReports(priors)
  console.log(`Fetched CBS ${cbsSizeTable} company-size priors for ${period}`)
  console.log(`Wrote ${priors.length} normalized sector priors`)
  for (const output of regionOutputs) {
    console.log(`Updated ${output.report}: ${output.sizeMixRows} size-mix rows, ${output.segmentRows} segment rows, ${output.pilotRowsChanged} pilot rows`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})

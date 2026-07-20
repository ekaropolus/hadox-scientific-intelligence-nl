import fs from 'node:fs'
import path from 'node:path'

const appRoot = process.cwd()
const reportRoot = path.join(appRoot, 'public/reports')
const workingRoot = path.resolve(process.env.NL_ENRICHMENT_ROOT || path.join(appRoot, 'working-data'))
const enrichedDir = path.join(workingRoot, '03_enriched/product_line_matches')
const scoringDir = path.join(workingRoot, '04_scoring')

const scienceSummaryFile = path.join(workingRoot, '02_normalized/science_capacity/nl_science_capacity_by_province_sector.csv')
const institutionSummaryFile = path.join(workingRoot, '03_enriched/institution_signals/nl_institution_signal_assessment.csv')
const candidateQueueFile = path.join(workingRoot, '03_enriched/company_candidates/nl_kvk_pilot_candidate_queue.csv')

const buildDate = new Date().toISOString().slice(0, 10)

const regions = [
  { slug: 'groningen', prefix: 'nl-gr', code: 'NL-GR', province: 'Groningen' },
  { slug: 'friesland', prefix: 'nl-fr', code: 'NL-FR', province: 'Friesland' },
  { slug: 'drenthe', prefix: 'nl-dr', code: 'NL-DR', province: 'Drenthe' },
  { slug: 'overijssel', prefix: 'nl-ov', code: 'NL-OV', province: 'Overijssel' },
  { slug: 'flevoland', prefix: 'nl-fl', code: 'NL-FL', province: 'Flevoland' },
  { slug: 'gelderland', prefix: 'nl-ge', code: 'NL-GE', province: 'Gelderland' },
  { slug: 'utrecht', prefix: 'nl-ut', code: 'NL-UT', province: 'Utrecht' },
  { slug: 'noord-holland', prefix: 'nl-nh', code: 'NL-NH', province: 'Noord-Holland' },
  { slug: 'zuid-holland', prefix: 'nl-zh', code: 'NL-ZH', province: 'Zuid-Holland' },
  { slug: 'zeeland', prefix: 'nl-ze', code: 'NL-ZE', province: 'Zeeland' },
  { slug: 'noord-brabant', prefix: 'nl-nb', code: 'NL-NB', province: 'Noord-Brabant' },
  { slug: 'limburg', prefix: 'nl-li', code: 'NL-LI', province: 'Limburg' },
]

const sectors = [
  {
    code: 'A',
    label: 'Agriculture and food systems',
    theme: 'agrifood transition',
    offer: 'Controlled agrifood intelligence line',
    vehicle: 'Field-lab commercialization vehicle',
    line: 'Agrifood and bioeconomy intelligence',
    product: 'traceable agrifood and bioeconomy investment intelligence',
    exportFit: 78,
    baseCapexM: 6,
    capexWidthM: 8,
    revenueBaseMonths: 9,
  },
  {
    code: 'C',
    label: 'Manufacturing and high-tech systems',
    theme: 'industrial transformation',
    offer: 'Industrial AI and automation package',
    vehicle: 'Corporate pilot consortium',
    line: 'AI-enabled industrial operations',
    product: 'industrial AI and automation proof package',
    exportFit: 90,
    baseCapexM: 10,
    capexWidthM: 12,
    revenueBaseMonths: 8,
  },
  {
    code: 'H',
    label: 'Transport and logistics',
    theme: 'logistics systems',
    offer: 'Smart logistics and resilience analytics',
    vehicle: 'Infrastructure innovation consortium',
    line: 'Smart logistics and infrastructure',
    product: 'smart logistics and infrastructure resilience product',
    exportFit: 84,
    baseCapexM: 11,
    capexWidthM: 13,
    revenueBaseMonths: 9,
  },
  {
    code: 'J',
    label: 'Information and communication',
    theme: 'digital services',
    offer: 'Data platform and decision intelligence',
    vehicle: 'SaaS venture studio',
    line: 'Digital decision intelligence',
    product: 'digital decision intelligence product',
    exportFit: 92,
    baseCapexM: 4,
    capexWidthM: 7,
    revenueBaseMonths: 5,
  },
  {
    code: 'M',
    label: 'Professional scientific and technical services',
    theme: 'knowledge services',
    offer: 'Applied research translation office',
    vehicle: 'University-industry translation vehicle',
    line: 'Applied research translation services',
    product: 'applied research translation service line',
    exportFit: 82,
    baseCapexM: 3,
    capexWidthM: 5,
    revenueBaseMonths: 5,
  },
  {
    code: 'Q',
    label: 'Health and social work',
    theme: 'health innovation',
    offer: 'Health analytics and validation service',
    vehicle: 'Clinical validation partnership',
    line: 'Health analytics and validation',
    product: 'health analytics and validation product',
    exportFit: 86,
    baseCapexM: 7,
    capexWidthM: 10,
    revenueBaseMonths: 7,
  },
]

const sectorByCode = new Map(sectors.map((sector) => [sector.code, sector]))
const sectorByLine = new Map(sectors.map((sector) => [sector.line, sector]))
const sectorByOffer = new Map(sectors.map((sector) => [sector.offer, sector]))
const sectorByVehicle = new Map(sectors.map((sector) => [sector.vehicle, sector]))

function ensureDirs() {
  for (const dir of [enrichedDir, scoringDir]) fs.mkdirSync(dir, { recursive: true })
}

function cleanText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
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

function readCsv(file) {
  if (!fs.existsSync(file)) return { headers: [], records: [] }
  return parseCsv(fs.readFileSync(file, 'utf8'))
}

function writeParsedCsv(file, headers, records) {
  writeCsv(file, headers, records)
}

function numberValue(value) {
  const number = Number(String(value ?? '').replace(/[^0-9.-]/g, ''))
  return Number.isFinite(number) ? number : 0
}

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value))
}

function round(value) {
  return Math.round(clamp(value))
}

function splitList(value) {
  return String(value ?? '')
    .split(';')
    .map((item) => cleanText(item))
    .filter(Boolean)
}

function unique(values) {
  return [...new Set(values.map((value) => cleanText(value)).filter(Boolean))]
}

function mergeLists(...values) {
  return unique(values.flatMap((value) => Array.isArray(value) ? value : splitList(value))).join('; ')
}

function ensureHeaders(headers, additions) {
  const next = [...headers]
  for (const header of additions) {
    if (!next.includes(header)) next.push(header)
  }
  return next
}

function key(stateCode, sectorCode) {
  return `${stateCode}|${sectorCode}`
}

function lineKey(stateCode, line) {
  return `${stateCode}|${line}`
}

function regionFile(region, section, name) {
  return path.join(reportRoot, region.slug, section, `${region.prefix}_${name}.csv`)
}

function scoreStatus(value) {
  const text = String(value ?? '').toLowerCase()
  if (text.includes('active') || text.includes('yes')) return 100
  if (text.includes('partial')) return 62
  if (text.includes('validation')) return 28
  return 35
}

function scoreTier(score, proofScore) {
  if (score >= 78 && proofScore >= 65) return 'advance'
  if (score >= 64) return 'validate'
  if (score >= 50) return 'watchlist'
  return 'downgraded'
}

function weakLineAction(tier) {
  return {
    advance: 'Advance to investor-facing product-line narrative after owner review.',
    validate: 'Validate with named buyer evidence, owner interview, and patent/procurement scan before promotion.',
    watchlist: 'Keep visible as a watchlist line; do not lead investor outreach yet.',
    downgraded: 'Downgrade from near-term investor story until source gaps are fixed.',
  }[tier] ?? 'Review before investor publication.'
}

function lowestComponent(scores) {
  return Object.entries(scores).sort((left, right) => left[1] - right[1])[0]?.[0] ?? 'source validation'
}

function gapPressure(component) {
  return {
    market: 'Market concentration is weaker than stronger province-sector alternatives.',
    science: 'Science evidence needs richer OpenAlex/NWO taxonomy, ORCID/profile validation, or more works/projects.',
    institution: 'Institution commercialization signals need stronger TTO, lab, field-validation, patent, or owner evidence.',
    company: 'Named buyer validation is still blocked; current KVK evidence is public-safe target profiles only.',
    geodata: 'Geodata join quality needs review before map-led prioritization.',
  }[component] ?? 'Patent, procurement, named-buyer, and owner-level validation remain open gates.'
}

function numericBand(minM, maxM) {
  return `${Math.round(minM * 1000000)}-${Math.round(maxM * 1000000)}`
}

function capexBand(sector, score) {
  const riskAdder = Math.max(0, Math.round((72 - score) / 12))
  const minM = sector.baseCapexM + riskAdder
  return numericBand(minM, minM + sector.capexWidthM)
}

function opexBand(sector, score) {
  const minM = Math.max(1, Math.round(sector.baseCapexM * 0.35 + Math.max(0, (70 - score) / 28)))
  return numericBand(minM, minM + Math.max(3, Math.round(sector.capexWidthM * 0.45)))
}

function revenueMonths(sector, scores) {
  const penalty = (scores.company < 50 ? 2 : 0) + (scores.institution < 55 ? 2 : 0) + (scores.science < 55 ? 1 : 0)
  const boost = scores.investment >= 78 ? -1 : scores.investment >= 65 ? 0 : 2
  return clamp(sector.revenueBaseMonths + penalty + boost, 4, 18)
}

function repeatableMonths(firstRevenue, investmentScore) {
  if (investmentScore >= 78) return firstRevenue + 8
  if (investmentScore >= 64) return firstRevenue + 11
  return firstRevenue + 15
}

function readinessLabel(score) {
  if (score >= 78) return 'high'
  if (score >= 64) return 'medium-high'
  if (score >= 50) return 'medium'
  return 'low'
}

function buildMap(records, fieldName = 'sector2') {
  return new Map(records.map((record) => [key(record.state_code, record[fieldName]), record]))
}

function loadScienceMap() {
  const parsed = readCsv(scienceSummaryFile)
  return new Map(parsed.records.map((record) => [lineKey(record.state_code, record.line), record]))
}

function loadInstitutionMap() {
  const parsed = readCsv(institutionSummaryFile)
  return new Map(parsed.records.map((record) => [lineKey(record.state_code, record.refined_line_label), record]))
}

function loadCandidateMap() {
  const parsed = readCsv(candidateQueueFile)
  const groups = new Map()
  for (const row of parsed.records) {
    const id = key(row.state_code, row.sector2)
    groups.set(id, [...(groups.get(id) ?? []), row])
  }
  const summaries = new Map()
  for (const [id, rows] of groups.entries()) {
    const avg = rows.reduce((sum, row) => sum + numberValue(row.score), 0) / Math.max(1, rows.length)
    summaries.set(id, {
      public_safe_candidate_count: rows.length,
      public_safe_candidate_score: Math.min(72, Math.round(avg * 0.72)),
      top_candidate_municipalities: unique(rows.sort((left, right) => numberValue(right.score) - numberValue(left.score)).map((row) => row.municipality_name)).slice(0, 5).join('; '),
      candidate_boundary: rows[0]?.privacy_boundary || 'Public-safe target profiles only; no named company publication.',
    })
  }
  return summaries
}

function loadMarketSegmentMap() {
  const groups = new Map()
  for (const region of regions) {
    const parsed = readCsv(regionFile(region, '03_csv_core', 'market_company_segments'))
    for (const row of parsed.records) {
      const id = key(row.state_code, row.sector2)
      groups.set(id, [...(groups.get(id) ?? []), row])
    }
  }
  const summaries = new Map()
  for (const [id, rows] of groups.entries()) {
    const mediumLargeRows = rows.filter((row) => ['small_10_49', 'medium_50_249', 'large_250_plus'].includes(row.size_segment))
    summaries.set(id, {
      segment_count: rows.length,
      medium_large_establishments: mediumLargeRows.reduce((sum, row) => sum + numberValue(row.estimated_regional_establishments), 0),
      large_establishments: rows.filter((row) => row.size_segment === 'large_250_plus').reduce((sum, row) => sum + numberValue(row.estimated_regional_establishments), 0),
      size_source_urls: mergeLists(...rows.map((row) => row.source_urls)),
      market_privacy_boundary: rows[0]?.privacy_boundary || '',
    })
  }
  return summaries
}

function loadGeodataMap() {
  const summaries = new Map()
  for (const region of regions) {
    const parsed = readCsv(regionFile(region, '04_csv_detail', 'opportunity_graph'))
    const bySector = new Map()
    for (const row of parsed.records) {
      const id = key(row.state_code, row.sector2)
      bySector.set(id, [...(bySector.get(id) ?? []), row])
    }
    for (const [id, rows] of bySector.entries()) {
      const withCoordinates = rows.filter((row) => numberValue(row.latitude) && numberValue(row.longitude)).length
      const coordinateRatio = rows.length ? withCoordinates / rows.length : 0
      const cbsAggregateRows = rows.filter((row) => cleanText(row.legal_name).includes('CBS aggregate')).length
      summaries.set(id, {
        geodata_quality_score: Math.round(70 + coordinateRatio * 25 + (cbsAggregateRows ? 5 : 0)),
        coordinate_ratio: coordinateRatio.toFixed(2),
        mapped_rows: rows.length,
        geodata_boundary: 'Opportunity graph uses official CBS/PDOK municipality label points and CBS aggregate market rows, not company-level geocoding.',
      })
    }
  }
  return summaries
}

function loadSectorRows() {
  const rows = []
  for (const region of regions) {
    const parsed = readCsv(regionFile(region, '03_csv_core', 'sector_summary'))
    rows.push(...parsed.records.map((record) => ({ ...record, report_slug: region.slug, prefix: region.prefix })))
  }
  return rows
}

function maxBy(rows, field) {
  return Math.max(1, ...rows.map((row) => numberValue(row[field])))
}

function scoreProductLine({ region, sector, sectorRow, global, scienceMap, institutionMap, candidateMap, marketSegmentMap, geodataMap }) {
  const id = key(region.code, sector.code)
  const lineId = lineKey(region.code, sector.line)
  const science = scienceMap.get(lineId) ?? {}
  const institution = institutionMap.get(lineId) ?? {}
  const candidates = candidateMap.get(id) ?? {}
  const marketSegment = marketSegmentMap.get(id) ?? {}
  const geodata = geodataMap.get(id) ?? {}

  const establishments = numberValue(sectorRow.establishments)
  const distinctMunicipalities = numberValue(sectorRow.distinct_municipalities)
  const demandScore = Math.sqrt(establishments / global.maxEstablishments) * 100
  const spreadScore = Math.sqrt(distinctMunicipalities / global.maxDistinctMunicipalities) * 100
  const mediumLargeScore = Math.sqrt(numberValue(marketSegment.medium_large_establishments) / global.maxMediumLargeEstablishments) * 100
  const candidateAvailabilityScore = Math.min(100, numberValue(candidates.public_safe_candidate_count) / 3 * 100)
  const marketEntryScore = round(demandScore * 0.50 + spreadScore * 0.18 + mediumLargeScore * 0.17 + candidateAvailabilityScore * 0.15)

  const scienceEvidenceDepth = Math.sqrt((numberValue(science.openalex_works) + numberValue(science.nwo_projects)) / global.maxScienceEvidence) * 100
  const scienceInstitutionDepth = Math.min(100, numberValue(science.institutions) / 4 * 100)
  const scienceReadinessScore = round(numberValue(science.readiness_score) * 0.48 + numberValue(science.confidence_score) * 0.28 + scienceEvidenceDepth * 0.14 + scienceInstitutionDepth * 0.10)

  const signalCountScore = Math.sqrt(numberValue(institution.signal_count) / global.maxInstitutionSignalCount) * 100
  const commercializationScore = scoreStatus(institution.commercialization_ready)
  const serviceScore = scoreStatus(institution.service_ready)
  const rawInstitutionScore = numberValue(institution.evidence_strength_avg) * 0.45 + signalCountScore * 0.20 + commercializationScore * 0.20 + serviceScore * 0.15
  const institutionSignalScore = round(numberValue(institution.signal_count) ? rawInstitutionScore : 20)

  const companyCandidateScore = round(numberValue(candidates.public_safe_candidate_score))
  const geodataQualityScore = round(numberValue(geodata.geodata_quality_score) || 80)
  const internationalInvestmentFit = round(scienceReadinessScore * 0.28 + institutionSignalScore * 0.28 + marketEntryScore * 0.18 + sector.exportFit * 0.16 + geodataQualityScore * 0.10)
  const investmentReadinessScore = round(marketEntryScore * 0.30 + scienceReadinessScore * 0.25 + institutionSignalScore * 0.22 + companyCandidateScore * 0.10 + internationalInvestmentFit * 0.08 + geodataQualityScore * 0.05)
  const proofFeasibilityScore = round(companyCandidateScore * 0.22 + institutionSignalScore * 0.24 + scienceReadinessScore * 0.20 + marketEntryScore * 0.18 + geodataQualityScore * 0.16)
  const confidenceScore = Math.min(88, round(marketEntryScore * 0.25 + scienceReadinessScore * 0.25 + institutionSignalScore * 0.25 + geodataQualityScore * 0.15 + companyCandidateScore * 0.10))
  const tier = scoreTier(investmentReadinessScore, proofFeasibilityScore)
  const weakest = lowestComponent({
    market: marketEntryScore,
    science: scienceReadinessScore,
    institution: institutionSignalScore,
    company: companyCandidateScore,
    geodata: geodataQualityScore,
  })
  const firstRevenue = revenueMonths(sector, {
    company: companyCandidateScore,
    institution: institutionSignalScore,
    science: scienceReadinessScore,
    investment: investmentReadinessScore,
  })
  const repeatableRevenue = repeatableMonths(firstRevenue, investmentReadinessScore)
  const sourceBoundary = [
    'Market uses CBS aggregate establishment counts and CBS national size priors.',
    'Science uses OpenAlex/NWO/ROR public institution/work/project evidence.',
    'Institution readiness uses official public institution and ecosystem pages.',
    'Company evidence is public-safe KVK target profiles only, not named legal entities.',
    'Geodata uses CBS/PDOK municipality label points, not company coordinates.',
  ].join(' ')

  return {
    country: 'Netherlands',
    state_code: region.code,
    state_name: region.province,
    sector2: sector.code,
    sector2_label: sector.label,
    refined_line_label: sector.line,
    offer_line: sector.offer,
    strategic_vehicle: sector.vehicle,
    establishments,
    distinct_municipalities: distinctMunicipalities,
    top_municipalities: sectorRow.top_municipalities,
    market_entry_score: marketEntryScore,
    science_readiness_score: scienceReadinessScore,
    institution_signal_score: institutionSignalScore,
    company_candidate_score: companyCandidateScore,
    geodata_quality_score: geodataQualityScore,
    investment_readiness_score: investmentReadinessScore,
    proof_feasibility_score: proofFeasibilityScore,
    international_investment_fit: internationalInvestmentFit,
    confidence_score: confidenceScore,
    score_tier: tier,
    weak_line_action: weakLineAction(tier),
    lowest_scoring_component: weakest,
    score_notes: `${readinessLabel(investmentReadinessScore)} readiness; weakest component is ${weakest}. ${gapPressure(weakest)}`,
    source_boundary: sourceBoundary,
    market_source_urls: 'https://opendata.cbs.nl/ODataApi/OData/81575NED; https://opendata.cbs.nl/ODataApi/OData/81588NED',
    science_source_urls: mergeLists(science.source_urls, 'https://api.openalex.org', 'https://nwopen-api.nwo.nl/NWOpen-API/api/Projects', 'https://api.ror.org/v2/organizations'),
    institution_source_urls: institution.top_signal_urls || '',
    kvk_source_boundary: candidates.candidate_boundary || 'KVK named company branch still pending approved KVK numbers or licensed API output.',
    geodata_boundary: geodata.geodata_boundary || 'Geodata quality derived from public opportunity graph coordinate availability.',
    top_institutions: mergeLists(science.top_institutions, institution.top_institutions),
    top_signal_urls: institution.top_signal_urls || '',
    public_safe_candidate_count: numberValue(candidates.public_safe_candidate_count),
    top_candidate_municipalities: candidates.top_candidate_municipalities || '',
    science_evidence_count: numberValue(science.openalex_works) + numberValue(science.nwo_projects),
    institution_signal_count: numberValue(institution.signal_count),
    official_category_mix: institution.signal_categories || '',
    commercialization_ready: institution.commercialization_ready || 'needs validation',
    service_ready: institution.service_ready || 'needs validation',
    capex_band_mxn: capexBand(sector, investmentReadinessScore),
    opex_annual_band_mxn: opexBand(sector, investmentReadinessScore),
    time_to_first_revenue_months: firstRevenue,
    time_to_repeatable_revenue_months: repeatableRevenue,
    generated_at: buildDate,
  }
}

function buildScores() {
  const sectorRows = loadSectorRows()
  const marketSegmentMap = loadMarketSegmentMap()
  const candidateMap = loadCandidateMap()
  const scienceMap = loadScienceMap()
  const institutionMap = loadInstitutionMap()
  const geodataMap = loadGeodataMap()
  const global = {
    maxEstablishments: maxBy(sectorRows, 'establishments'),
    maxDistinctMunicipalities: maxBy(sectorRows, 'distinct_municipalities'),
    maxMediumLargeEstablishments: Math.max(1, ...[...marketSegmentMap.values()].map((row) => numberValue(row.medium_large_establishments))),
    maxScienceEvidence: Math.max(1, ...[...scienceMap.values()].map((row) => numberValue(row.openalex_works) + numberValue(row.nwo_projects))),
    maxInstitutionSignalCount: Math.max(1, ...[...institutionMap.values()].map((row) => numberValue(row.signal_count))),
  }
  const sectorRowMap = buildMap(sectorRows)
  return regions.flatMap((region) => sectors.map((sector) => {
    const sectorRow = sectorRowMap.get(key(region.code, sector.code)) ?? {}
    return scoreProductLine({ region, sector, sectorRow, global, scienceMap, institutionMap, candidateMap, marketSegmentMap, geodataMap })
  }))
}

function scoreFor(scores, region, sector) {
  if (!sector) return null
  return scores.find((score) => score.state_code === region.code && score.sector2 === sector.code)
}

function scoreForLine(scores, region, lineLabel) {
  const sector = sectorByLine.get(lineLabel)
  return sector ? scoreFor(scores, region, sector) : null
}

function updateOperatingRow(record, score) {
  if (!score) return record
  record.as_is = `${score.state_name} has ${score.establishments.toLocaleString('en-US')} CBS-counted ${score.sector2_label} establishments; market score ${score.market_entry_score}, science score ${score.science_readiness_score}, and institution score ${score.institution_signal_score}.`
  record.to_be = `Package ${score.refined_line_label} as ${sectorByLine.get(score.refined_line_label)?.product ?? 'an investable science product'} for international investors, with explicit source gates before named outreach.`
  record.recommended_vehicle = score.strategic_vehicle
  record.establishments = score.establishments
  record.top_municipalities = score.top_municipalities
  record.top_sectors = score.sector2_label
  record.top_themes = sectorByLine.get(score.refined_line_label)?.theme ?? record.top_themes
  record.trl_current_range = score.science_readiness_score >= 75 ? '5-7' : score.science_readiness_score >= 60 ? '4-6' : '3-5'
  record.trl_target_range = score.institution_signal_score >= 70 ? '7-8' : '6-7'
  record.mrl_target = score.proof_feasibility_score >= 70 ? 'pilot-ready after named-buyer review' : 'validation-ready'
  record.arl_current_range = score.market_entry_score >= 70 ? '5-7' : '4-6'
  record.arl_target_range = score.investment_readiness_score >= 75 ? '8-9' : '7-8'
  record.enriched_institution_count = splitList(score.top_institutions).length
  record.official_signal_count = score.institution_signal_count
  record.evidence_strength_avg = (score.confidence_score / 100).toFixed(2)
  record.official_evidence_mix = 'CBS market; CBS size priors; KVK public-safe profiles; OpenAlex/NWO/ROR science; official institution signals; PDOK geodata'
  record.prospective_readiness = score.investment_readiness_score
  record.main_gap_pressure = gapPressure(score.lowest_scoring_component)
  record.operating_model = `${score.score_tier} product-line cell: ${score.strategic_vehicle} with data room, source audit, owner interview, and pilot funnel.`
  record.capex_band_mxn = score.capex_band_mxn
  record.opex_annual_band_mxn = score.opex_annual_band_mxn
  record.time_to_first_revenue_months = score.time_to_first_revenue_months
  record.time_to_repeatable_revenue_months = score.time_to_repeatable_revenue_months
  record.core_team = 'investment lead; science scout; data engineer; institution owner; buyer-validation lead'
  record.key_partner_types = 'ROM/regional development agency; university/TTO; applied university or field lab; public-safe KVK target segment; international investor'
  record.infra_mode = score.geodata_quality_score >= 90 ? 'official data room plus municipality-level map and pilot dashboard' : 'official data room with geodata review gate'
  record.revenue_model = 'paid pilot; investor diligence memo; applied R&D contract; recurring intelligence subscription'
  record.major_cost_drivers = 'source enrichment; data engineering; owner interviews; buyer validation; legal/privacy review; pilot delivery'
  record.roadmap_risk_focus = score.score_notes
  record.milestone_12m = `Validate ${score.refined_line_label} with one institution owner and public-safe buyer segment in ${splitList(score.top_municipalities)[0] || score.state_name}.`
  record.milestone_24m = `Convert the validated ${score.strategic_vehicle.toLowerCase()} into repeatable paid pilots across the top municipalities.`
  record.milestone_36m = `Export the ${score.refined_line_label.toLowerCase()} model as an international science-investment product with audited source boundaries.`
  record.market_entry_score = score.market_entry_score
  record.science_readiness_score = score.science_readiness_score
  record.institution_signal_score = score.institution_signal_score
  record.company_candidate_score = score.company_candidate_score
  record.geodata_quality_score = score.geodata_quality_score
  record.investment_readiness_score = score.investment_readiness_score
  record.proof_feasibility_score = score.proof_feasibility_score
  record.international_investment_fit = score.international_investment_fit
  record.confidence_score = score.confidence_score
  record.score_tier = score.score_tier
  record.weak_line_action = score.weak_line_action
  record.source_boundary = score.source_boundary
  record.score_notes = score.score_notes
  return record
}

function roadmapPhaseUpdate(row, score) {
  if (!score) return row
  const phase = String(row.phase ?? '').toLowerCase()
  if (phase.includes('0-6')) {
    row.objective = 'Validate product-line evidence and owner route'
    row.delivery_focus = `Lock source table, institution owner, public-safe buyer segment, and first ${score.refined_line_label} proof scope.`
    row.cost_focus = 'source QA, data room, owner interview, and buyer-segment review'
    row.risk_focus = score.lowest_scoring_component === 'company' ? 'named buyer validation blocked by KVK/legal gate' : score.score_notes
  } else if (phase.includes('6-18')) {
    row.objective = 'Package investable pilot offer'
    row.delivery_focus = `Run a scored pilot around ${score.strategic_vehicle} and convert evidence into an investor memo.`
    row.cost_focus = 'prototype delivery, institutional coordination, legal/privacy review, and commercial proof'
    row.risk_focus = score.lowest_scoring_component === 'institution' ? 'owner and commercialization route not yet strong enough' : 'pilot conversion and source depth'
  } else {
    row.objective = 'Scale repeatable science-investment product'
    row.delivery_focus = `Scale ${score.refined_line_label} across high-score municipalities and package the line for international replication.`
    row.cost_focus = 'sales operations, quality assurance, procurement/patent enrichment, and investor reporting'
    row.risk_focus = 'capital discipline, cross-region execution, patents/procurement evidence, and named-buyer conversion'
  }
  row.prospective_readiness = score.investment_readiness_score
  row.gap_pressure = score.score_tier === 'advance' ? 'controlled' : score.score_tier === 'validate' ? 'medium' : 'high'
  row.market_entry_score = score.market_entry_score
  row.science_readiness_score = score.science_readiness_score
  row.institution_signal_score = score.institution_signal_score
  row.company_candidate_score = score.company_candidate_score
  row.investment_readiness_score = score.investment_readiness_score
  row.confidence_score = score.confidence_score
  row.source_boundary = score.source_boundary
  return row
}

function updateOfferRow(record, score) {
  if (!score) return record
  record.establishments = score.establishments
  record.top_sectors = score.sector2_label
  record.top_municipalities = score.top_municipalities
  record.top_themes = sectorByCode.get(score.sector2)?.theme ?? record.top_themes
  record.refined_line_label = score.refined_line_label
  record.market_entry_score = score.market_entry_score
  record.science_readiness_score = score.science_readiness_score
  record.institution_signal_score = score.institution_signal_score
  record.company_candidate_score = score.company_candidate_score
  record.investment_readiness_score = score.investment_readiness_score
  record.proof_feasibility_score = score.proof_feasibility_score
  record.international_investment_fit = score.international_investment_fit
  record.confidence_score = score.confidence_score
  record.score_tier = score.score_tier
  record.source_boundary = score.source_boundary
  record.investment_thesis = `${score.offer_line} becomes investor-readable when ${score.state_name}'s market score (${score.market_entry_score}) is paired with science (${score.science_readiness_score}) and institution signals (${score.institution_signal_score}).`
  return record
}

function updateVehicleRow(record, score) {
  if (!score) return record
  record.establishments = score.establishments
  record.top_sectors = score.sector2_label
  record.top_municipalities = score.top_municipalities
  record.top_themes = sectorByCode.get(score.sector2)?.theme ?? record.top_themes
  record.refined_line_label = score.refined_line_label
  record.market_entry_score = score.market_entry_score
  record.science_readiness_score = score.science_readiness_score
  record.institution_signal_score = score.institution_signal_score
  record.company_candidate_score = score.company_candidate_score
  record.investment_readiness_score = score.investment_readiness_score
  record.proof_feasibility_score = score.proof_feasibility_score
  record.international_investment_fit = score.international_investment_fit
  record.confidence_score = score.confidence_score
  record.score_tier = score.score_tier
  record.vehicle_role = `${score.strategic_vehicle} is the preferred route for turning ${score.refined_line_label} into a governed pilot and investor diligence package.`
  record.source_boundary = score.source_boundary
  return record
}

function updateRefinedLineRow(record, score) {
  if (!score) return record
  record.official_signal_count = score.science_evidence_count + score.institution_signal_count
  record.evidence_strength_avg = (score.confidence_score / 100).toFixed(2)
  record.official_category_mix = mergeLists(record.official_category_mix, 'Workflow 5 product-line scoring', score.official_category_mix)
  record.top_official_urls = mergeLists(score.institution_source_urls, record.top_official_urls)
  record.market_entry_score = score.market_entry_score
  record.science_readiness_score = score.science_readiness_score
  record.institution_signal_score = score.institution_signal_score
  record.company_candidate_score = score.company_candidate_score
  record.geodata_quality_score = score.geodata_quality_score
  record.investment_readiness_score = score.investment_readiness_score
  record.proof_feasibility_score = score.proof_feasibility_score
  record.international_investment_fit = score.international_investment_fit
  record.confidence_score = score.confidence_score
  record.score_tier = score.score_tier
  record.score_notes = score.score_notes
  record.source_boundary = score.source_boundary
  return record
}

function appendManifestEntry(region) {
  const file = path.join(reportRoot, region.slug, '00_overview/manifest.csv')
  const parsed = readCsv(file)
  if (!parsed.headers.length) return
  const entry = {
    artifact: 'Workflow 5 product-line scoring',
    path: 'working-data/04_scoring/product_line_scores.csv',
    source_status: `derived scoring from official/open inputs ${buildDate}`,
    notes: 'Combines CBS/KVK public-safe market evidence, OpenAlex/NWO/ROR science evidence, official institution signals, and PDOK/CBS geodata quality into product-line readiness scores.',
  }
  if (!parsed.records.some((record) => record.artifact === entry.artifact)) parsed.records.push(entry)
  writeParsedCsv(file, parsed.headers, parsed.records)
}

function updatePublicReports(scores) {
  const operatingAdditions = [
    'market_entry_score', 'science_readiness_score', 'institution_signal_score', 'company_candidate_score',
    'geodata_quality_score', 'investment_readiness_score', 'proof_feasibility_score', 'international_investment_fit',
    'confidence_score', 'score_tier', 'weak_line_action', 'source_boundary', 'score_notes',
  ]
  const scoringAdditions = [
    'market_entry_score', 'science_readiness_score', 'institution_signal_score', 'company_candidate_score',
    'investment_readiness_score', 'proof_feasibility_score', 'international_investment_fit', 'confidence_score',
    'score_tier', 'source_boundary',
  ]
  const updates = []
  for (const region of regions) {
    const operatingFile = regionFile(region, '03_csv_core', 'line_operating_prospective')
    const roadmapFile = regionFile(region, '03_csv_core', 'line_financial_roadmap')
    const offerFile = regionFile(region, '03_csv_core', 'offer_line_summary')
    const vehicleFile = regionFile(region, '03_csv_core', 'strategic_vehicle_summary')
    const refinedFile = regionFile(region, '04_csv_detail', 'refined_line_match_enriched')

    const operating = readCsv(operatingFile)
    const operatingRecords = operating.records.map((record) => updateOperatingRow(record, scoreForLine(scores, region, record.refined_line_label)))
    writeParsedCsv(operatingFile, ensureHeaders(operating.headers, operatingAdditions), operatingRecords)

    const roadmap = readCsv(roadmapFile)
    const roadmapRecords = roadmap.records.map((record) => roadmapPhaseUpdate(record, scoreForLine(scores, region, record.refined_line_label)))
    writeParsedCsv(roadmapFile, ensureHeaders(roadmap.headers, scoringAdditions), roadmapRecords)

    const offers = readCsv(offerFile)
    const offerRecords = offers.records.map((record) => updateOfferRow(record, scoreFor(scores, region, sectorByOffer.get(record.offer_line))))
    writeParsedCsv(offerFile, ensureHeaders(offers.headers, [...scoringAdditions, 'refined_line_label', 'investment_thesis']), offerRecords)

    const vehicles = readCsv(vehicleFile)
    const vehicleRecords = vehicles.records.map((record) => updateVehicleRow(record, scoreFor(scores, region, sectorByVehicle.get(record.strategic_vehicle))))
    writeParsedCsv(vehicleFile, ensureHeaders(vehicles.headers, [...scoringAdditions, 'refined_line_label', 'vehicle_role']), vehicleRecords)

    const refined = readCsv(refinedFile)
    const refinedRecords = refined.records.map((record) => updateRefinedLineRow(record, scoreForLine(scores, region, record.refined_line_label)))
    writeParsedCsv(refinedFile, ensureHeaders(refined.headers, [...scoringAdditions, 'geodata_quality_score', 'score_notes']), refinedRecords)

    appendManifestEntry(region)
    updates.push({
      region: region.slug,
      operating: operatingRecords.length,
      roadmap: roadmapRecords.length,
      offers: offerRecords.length,
      vehicles: vehicleRecords.length,
      refined: refinedRecords.length,
    })
  }
  return updates
}

function writeScoringOutputs(scores) {
  const headers = [
    'country', 'state_code', 'state_name', 'sector2', 'sector2_label', 'refined_line_label', 'offer_line',
    'strategic_vehicle', 'establishments', 'distinct_municipalities', 'top_municipalities', 'market_entry_score',
    'science_readiness_score', 'institution_signal_score', 'company_candidate_score', 'geodata_quality_score',
    'investment_readiness_score', 'proof_feasibility_score', 'international_investment_fit', 'confidence_score',
    'score_tier', 'weak_line_action', 'lowest_scoring_component', 'score_notes', 'source_boundary',
    'market_source_urls', 'science_source_urls', 'institution_source_urls', 'kvk_source_boundary',
    'geodata_boundary', 'top_institutions', 'top_signal_urls', 'public_safe_candidate_count',
    'top_candidate_municipalities', 'science_evidence_count', 'institution_signal_count',
    'official_category_mix', 'commercialization_ready', 'service_ready', 'capex_band_mxn',
    'opex_annual_band_mxn', 'time_to_first_revenue_months', 'time_to_repeatable_revenue_months',
    'generated_at',
  ]
  writeCsv(path.join(enrichedDir, 'nl_product_line_matches.csv'), headers, scores)
  writeCsv(path.join(scoringDir, 'product_line_scores.csv'), headers, scores)
}

function main() {
  ensureDirs()
  const scores = buildScores().sort((left, right) => {
    if (left.state_code === right.state_code) return right.investment_readiness_score - left.investment_readiness_score
    return left.state_code.localeCompare(right.state_code)
  })
  writeScoringOutputs(scores)
  const updates = updatePublicReports(scores)
  const tierCounts = scores.reduce((counts, score) => ({ ...counts, [score.score_tier]: (counts[score.score_tier] ?? 0) + 1 }), {})
  console.log(`Prepared ${scores.length} NL product-line scores`)
  console.log(`Tier counts: ${Object.entries(tierCounts).map(([tier, count]) => `${tier}=${count}`).join(', ')}`)
  for (const update of updates) {
    console.log(`Updated ${update.region}: ${update.operating} lines, ${update.roadmap} roadmap rows, ${update.offers} offers, ${update.vehicles} vehicles, ${update.refined} refined rows`)
  }
  console.log(`Workflow 5 product-line scoring generated on ${buildDate}`)
}

main()

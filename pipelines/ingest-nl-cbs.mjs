import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve(process.cwd(), 'public/reports')
const buildDate = new Date().toISOString().slice(0, 10)
const cbsBusinessTable = '81575NED'
const cbsRegionTable = '86247NED'
const periodKey = process.env.NL_CBS_PERIOD || '2026JJ00'

const regions = [
  { slug: 'groningen', prefix: 'nl-gr', code: 'NL-GR', cbsProvince: 'PV20', name: 'Groningen', center: [53.22, 6.57], thesis: 'hydrogen systems, healthy ageing, digital infrastructure, and regional resilience' },
  { slug: 'friesland', prefix: 'nl-fr', code: 'NL-FR', cbsProvince: 'PV21', name: 'Friesland', center: [53.20, 5.79], thesis: 'water technology, circular materials, agrifood systems, and climate adaptation' },
  { slug: 'drenthe', prefix: 'nl-dr', code: 'NL-DR', cbsProvince: 'PV22', name: 'Drenthe', center: [52.99, 6.56], thesis: 'rural health, energy transition, circular production, and mobility services' },
  { slug: 'overijssel', prefix: 'nl-ov', code: 'NL-OV', cbsProvince: 'PV23', name: 'Overijssel', center: [52.52, 6.42], thesis: 'robotics, photonics, advanced materials, and industrial digitalization' },
  { slug: 'flevoland', prefix: 'nl-fl', code: 'NL-FL', cbsProvince: 'PV24', name: 'Flevoland', center: [52.52, 5.47], thesis: 'controlled agrifood, renewable energy, spatial data, and logistics pilots' },
  { slug: 'gelderland', prefix: 'nl-ge', code: 'NL-GE', cbsProvince: 'PV25', name: 'Gelderland', center: [52.06, 5.93], thesis: 'life sciences, food systems, environmental technology, and logistics corridors' },
  { slug: 'utrecht', prefix: 'nl-ut', code: 'NL-UT', cbsProvince: 'PV26', name: 'Utrecht', center: [52.09, 5.12], thesis: 'health data, climate services, public innovation, and AI governance' },
  { slug: 'noord-holland', prefix: 'nl-nh', code: 'NL-NH', cbsProvince: 'PV27', name: 'Noord-Holland', center: [52.52, 4.79], thesis: 'digital services, creative technology, health analytics, and airport logistics' },
  { slug: 'zuid-holland', prefix: 'nl-zh', code: 'NL-ZH', cbsProvince: 'PV28', name: 'Zuid-Holland', center: [52.02, 4.49], thesis: 'port logistics, life sciences, quantum and AI, and public-sector innovation' },
  { slug: 'zeeland', prefix: 'nl-ze', code: 'NL-ZE', cbsProvince: 'PV29', name: 'Zeeland', center: [51.49, 3.84], thesis: 'marine systems, offshore energy, water safety, and bio-based processing' },
  { slug: 'noord-brabant', prefix: 'nl-nb', code: 'NL-NB', cbsProvince: 'PV30', name: 'Noord-Brabant', center: [51.57, 5.09], thesis: 'semiconductors, photonics, embedded systems, and advanced manufacturing' },
  { slug: 'limburg', prefix: 'nl-li', code: 'NL-LI', cbsProvince: 'PV31', name: 'Limburg', center: [51.20, 5.93], thesis: 'cross-border health, chemistry materials, circular manufacturing, and logistics corridors' },
]

const sectors = [
  { code: 'A', cbsKey: '301000 ', label: 'Agriculture and food systems', theme: 'agrifood transition', offer: 'Controlled agrifood intelligence line', vehicle: 'Field-lab commercialization vehicle', line: 'Agrifood and bioeconomy intelligence' },
  { code: 'C', cbsKey: '307500 ', label: 'Manufacturing and high-tech systems', theme: 'industrial transformation', offer: 'Industrial AI and automation package', vehicle: 'Corporate pilot consortium', line: 'AI-enabled industrial operations' },
  { code: 'H', cbsKey: '383100 ', label: 'Transport and logistics', theme: 'logistics systems', offer: 'Smart logistics and resilience analytics', vehicle: 'Infrastructure innovation consortium', line: 'Smart logistics and infrastructure' },
  { code: 'J', cbsKey: '391600 ', label: 'Information and communication', theme: 'digital services', offer: 'Data platform and decision intelligence', vehicle: 'SaaS venture studio', line: 'Digital decision intelligence' },
  { code: 'M', cbsKey: '403300 ', label: 'Professional scientific and technical services', theme: 'knowledge services', offer: 'Applied research translation office', vehicle: 'University-industry translation vehicle', line: 'Applied research translation services' },
  { code: 'Q', cbsKey: '422400 ', label: 'Health and social work', theme: 'health innovation', offer: 'Health analytics and validation service', vehicle: 'Clinical validation partnership', line: 'Health analytics and validation' },
]

const totalKey = 'T001081'

const headers = {
  manifest: ['artifact', 'path', 'source_status', 'notes'],
  sectorSummary: ['country', 'state_code', 'state_name', 'sector2', 'sector2_label', 'theme', 'establishments', 'distinct_scian6', 'distinct_municipalities', 'top_municipalities', 'top_offer_lines', 'top_strategic_vehicles', 'top_size_labels'],
  municipalitySummary: ['country', 'state_code', 'state_name', 'municipality_code', 'municipality_name', 'establishments', 'population', 'address_density', 'distinct_sector2', 'distinct_scian6', 'top_themes', 'top_sector_labels', 'top_offer_lines', 'top_strategic_vehicles'],
  offerLineSummary: ['country', 'state_code', 'state_name', 'offer_line', 'establishments', 'top_sectors', 'top_municipalities', 'top_themes'],
  strategicVehicleSummary: ['country', 'state_code', 'state_name', 'strategic_vehicle', 'establishments', 'top_sectors', 'top_municipalities', 'top_themes'],
  lineOperatingProspective: ['refined_line_label', 'as_is', 'to_be', 'recommended_vehicle', 'establishments', 'top_municipalities', 'top_sectors', 'top_themes', 'trl_current_range', 'trl_target_range', 'mrl_target', 'arl_current_range', 'arl_target_range', 'enriched_institution_count', 'official_signal_count', 'evidence_strength_avg', 'official_evidence_mix', 'prospective_readiness', 'main_gap_pressure', 'operating_model', 'capex_band_mxn', 'opex_annual_band_mxn', 'time_to_first_revenue_months', 'time_to_repeatable_revenue_months', 'core_team', 'key_partner_types', 'infra_mode', 'revenue_model', 'major_cost_drivers', 'roadmap_risk_focus', 'milestone_12m', 'milestone_24m', 'milestone_36m'],
  lineFinancialRoadmap: ['refined_line_label', 'prospective_readiness', 'phase', 'objective', 'delivery_focus', 'cost_focus', 'risk_focus', 'gap_pressure'],
  priorityLineExecutionPortfolio: ['priority_tier', 'refined_line_label', 'execution_thesis', 'recommended_vehicle', 'lead_institution', 'target_clients', 'budget_band_mxn', 'first_90d_move', 'commercial_gate', 'technical_gate', 'risk_focus', 'score'],
  priorityLineExecutionFichas: ['priority_tier', 'refined_line_label', 'ficha_title', 'problem', 'solution', 'buyer', 'proof_asset', 'first_meeting', 'first_deliverable', 'go_no_go_criterion'],
  groundedCapabilityPackages: ['package_id', 'refined_line_label', 'package_label', 'grounded_service_direction', 'grounded_product_direction', 'researcher_count', 'anchor_institutions', 'anchor_disciplines', 'anchor_topics', 'anchor_researchers', 'anchor_works', 'evidence_boundary', 'line_evidence_status'],
  groundedPackagePriorityTop4: ['priority_tier', 'package_id', 'refined_line_label', 'package_label', 'researcher_count', 'selection_rationale', 'pilot_client_profile', 'pilot_municipalities', 'anchor_institutions', 'anchor_disciplines', 'anchor_researchers', 'anchor_topics', 'anchor_works', 'grounded_service_direction', 'grounded_product_direction', 'evidence_boundary'],
  groundedPackage90dPlans: ['priority_bucket', 'package_id', 'refined_line_label', 'package_label', 'researcher_count', 'lead_institution', 'support_institutions', 'anchor_researchers', 'anchor_disciplines', 'anchor_works', 'member_urls_sample', 'pilot_client_profile', 'pilot_municipalities', 'budget_band_90d_mxn', 'vehicle_hint', 'week_1_2_goal', 'week_3_4_goal', 'week_5_8_goal', 'week_9_13_goal', 'first_deliverable', 'commercial_deliverable', 'technical_gate', 'commercial_gate', 'go_no_go_criterion', 'meeting_cadence', 'main_risk', 'grounded_product_direction', 'evidence_boundary'],
  groundedPackageWeeklyBoardSummary: ['priority_bucket', 'package_id', 'package_label', 'refined_line_label', 'package_owner', 'technical_owner', 'commercial_owner', 'operations_owner', 'qa_owner', 'client_owner', 'pmo_owner', 'pilot_client_profile', 'pilot_municipalities', 'day_45_checkpoint', 'day_90_deliverable', 'day_90_decision', 'main_risk', 'meeting_cadence'],
  groundedPackageNamedSummary: ['priority_bucket', 'package_id', 'package_label', 'refined_line_label', 'package_owner_name', 'technical_owner_name', 'commercial_owner_name', 'operations_owner_name', 'qa_owner_name', 'lead_institution', 'support_institutions', 'pilot_client_1', 'pilot_client_2', 'pilot_client_3', 'pilot_municipalities', 'assignment_note', 'day_90_decision'],
  groundedPackagePilotClients: ['package_id', 'package_label', 'client_rank', 'establishment_name', 'legal_name', 'municipality_name', 'scian_name', 'sector2_label', 'size_label', 'website', 'phone', 'email', 'street', 'score'],
  opportunityGraph: ['country', 'state_code', 'state_name', 'denue_id', 'establishment_name', 'legal_name', 'unit_type', 'size_label', 'scian_code', 'scian_sector4', 'scian_sector6', 'scian_name', 'sector2', 'sector2_label', 'theme', 'offer_line_candidates', 'strategic_vehicle_candidates', 'municipality_code', 'municipality_name', 'locality_code', 'locality_name', 'settlement_type', 'settlement_name', 'postal_code', 'street', 'ext_number', 'int_number', 'phone', 'email', 'website', 'latitude', 'longitude', 'locality_territory_units', 'locality_population', 'locality_households', 'locality_scientist_signal', 'locality_denue_signal', 'municipality_territory_units', 'municipality_population', 'municipality_households', 'municipality_scientist_signal', 'municipality_denue_signal', 'locality_sector_establishments', 'municipality_sector_establishments', 'cluster_label', 'locality_sector_density'],
  sectorCandidates: ['country', 'state_code', 'state_name', 'sector2', 'sector_label', 'theme', 'candidate_rank', 'researcher_id', 'full_name', 'institution_name', 'discipline', 'area', 'fit', 'top_domain', 'top_domain_label', 'has_orcid'],
  researcherProductIntelligence: ['researcher_id', 'full_name', 'institution_name', 'discipline', 'area', 'state_code', 'state_name', 'profile_source', 'match_status', 'match_score', 'match_query', 'openalex_author_id', 'openalex_display_name', 'openalex_orcid', 'openalex_last_institution', 'works_count', 'cited_by_count', 'h_index_approx', 'i10_index_approx', 'datasets_count', 'software_count', 'top_topics', 'top_keywords', 'top_methods', 'top_application_domains', 'orcid_keywords', 'orcid_affiliations', 'notable_works', 'product_hypotheses', 'product_evidence', 'confidence_score', 'source_urls'],
  researcherExternalOutputs: ['researcher_id', 'full_name', 'match_status', 'match_score', 'openalex_author_id', 'output_type', 'title', 'publication_year', 'doi', 'cited_by_count', 'primary_topic', 'top_topics', 'abstract_excerpt', 'source_url'],
  refinedLineMatch: ['refined_line_key', 'refined_line_label', 'matched_researchers', 'top_institutions', 'top_disciplines', 'resolution_status_mix', 'top_researchers', 'recommended_vehicle', 'top_municipalities', 'top_sectors', 'official_signal_count', 'enriched_institution_count', 'commercialization_institution_count', 'infrastructure_institution_count', 'official_category_mix', 'evidence_strength_avg', 'top_official_urls'],
  officialSignalAssessment: ['refined_line_label', 'institution_name', 'official_signal_count', 'official_signal_score', 'official_evidence_label', 'signal_categories', 'commercialization_ready', 'service_ready', 'missing_signal_types', 'next_actions', 'top_official_urls'],
  groundedCapabilityMatrix: ['refined_line_label', 'researcher_rank_in_line', 'researcher_id', 'full_name', 'institution_name', 'discipline', 'match_score', 'confidence_score', 'grounded_hypothesis', 'product_hypotheses_raw', 'product_evidence', 'investigation_focus', 'notable_works', 'grounded_service_direction', 'grounded_product_direction', 'source_urls', 'inference_boundary'],
  groundedCapabilityPackageMembers: ['package_id', 'refined_line_label', 'package_label', 'member_rank', 'full_name', 'institution_name', 'discipline', 'confidence_score', 'product_evidence', 'investigation_focus', 'notable_works', 'source_urls'],
  groundedPackagePortfolio: ['package_id', 'refined_line_label', 'package_label', 'researcher_count', 'anchor_institutions', 'anchor_disciplines', 'anchor_researchers', 'grounded_product_direction', 'evidence_boundary'],
  groundedPackageWeeklyBoard: ['package_id', 'package_label', 'week', 'stage', 'weekly_goal', 'owner_role', 'required_meeting', 'exit_criteria', 'technical_owner', 'commercial_owner', 'operations_owner', 'qa_owner', 'client_owner', 'pmo_owner'],
  groundedPackageNamedWeeklyBoard: ['package_id', 'package_label', 'week', 'stage', 'weekly_goal', 'owner_role', 'required_meeting', 'exit_criteria', 'technical_owner', 'commercial_owner', 'operations_owner', 'qa_owner', 'client_owner', 'pmo_owner', 'package_owner_name', 'technical_owner_name', 'commercial_owner_name', 'operations_owner_name', 'qa_owner_name'],
}

function trim(value) {
  return String(value ?? '').trim()
}

function csvEscape(value) {
  const text = String(value ?? '')
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function writeCsv(file, header, rows) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const body = [header.join(','), ...rows.map((row) => header.map((key) => csvEscape(row[key])).join(','))].join('\n')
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
  const json = await getJson(datasetUrl(table, entity, params))
  return json.value ?? []
}

async function fetchBusinessRows(cbsKey) {
  return fetchRows(cbsBusinessTable, 'TypedDataSet', {
    '$filter': `Perioden eq '${periodKey}' and BedrijfstakkenBranchesSBI2008 eq '${cbsKey}'`,
    '$top': '10000',
  })
}

function byRegion(rows) {
  const map = new Map()
  for (const row of rows) {
    map.set(trim(row.RegioS), Number(row.Vestigingen_1 ?? 0))
  }
  return map
}

function readiness(value, max) {
  if (!max) return 0
  return Math.max(40, Math.min(98, Math.round(45 + (value / max) * 53)))
}

function euroBand(rank, value) {
  const min = Math.max(1, Math.round(value / 12000) + rank)
  return `€${min}M-€${min + 4 + rank}M`
}

function makePublicRef(region, sector, rank) {
  return `Public capability ref ${region.prefix.toUpperCase()}-${sector.code}-${String(rank).padStart(2, '0')}`
}

function mapPoint(region, index, total) {
  const [lat, lon] = region.center
  const angle = (Math.PI * 2 * index) / Math.max(total, 1)
  const radius = 0.08 + (index % 4) * 0.035
  return {
    latitude: (lat + Math.sin(angle) * radius).toFixed(5),
    longitude: (lon + Math.cos(angle) * radius).toFixed(5),
  }
}

function buildRegionRows(region, totals, sectorMaps, municipalityMeta, maxProvinceTotal) {
  const municipalityRowsRaw = municipalityMeta
    .filter((row) => trim(row.Code_28) === region.cbsProvince)
    .map((row) => ({
      code: trim(row.Code_1),
      name: trim(row.Naam_2),
      population: Number(row.Inwonertal_56 ?? 0),
      density: Number(row.Omgevingsadressendichtheid_57 ?? 0),
      total: totals.get(trim(row.Code_1)) ?? 0,
    }))
    .filter((row) => row.total > 0)
    .sort((a, b) => b.total - a.total)

  const topMunicipalities = municipalityRowsRaw.slice(0, 12)
  const sectorRowsRaw = sectors
    .map((sector) => ({
      ...sector,
      establishments: sectorMaps.get(sector.code)?.get(region.cbsProvince) ?? 0,
    }))
    .sort((a, b) => b.establishments - a.establishments)

  const rowsBySectorAndMunicipality = sectorRowsRaw.flatMap((sector) => topMunicipalities.map((municipality) => ({
    sector,
    municipality,
    establishments: sectorMaps.get(sector.code)?.get(municipality.code) ?? 0,
  }))).filter((row) => row.establishments > 0)

  const maxSector = Math.max(...sectorRowsRaw.map((row) => row.establishments), 1)
  const provinceTotal = totals.get(region.cbsProvince) ?? 0
  const topMunicipalityNames = topMunicipalities.slice(0, 5).map((row) => row.name).join('; ')
  const topSectors = sectorRowsRaw.slice(0, 3)
  const officialUrls = `https://opendata.cbs.nl/ODataApi/OData/${cbsBusinessTable}; https://opendata.cbs.nl/ODataApi/OData/${cbsRegionTable}`

  const lines = sectorRowsRaw.map((sector, index) => ({
    sector,
    rank: index + 1,
    label: sector.line,
    score: readiness(sector.establishments, maxSector),
    packageId: `${region.prefix}-pkg-${String(index + 1).padStart(2, '0')}`,
    municipalities: rowsBySectorAndMunicipality
      .filter((row) => row.sector.code === sector.code)
      .sort((a, b) => b.establishments - a.establishments)
      .slice(0, 5)
      .map((row) => row.municipality.name),
  }))

  return {
    manifest: [
      { artifact: 'CBS business establishments', path: `https://opendata.cbs.nl/ODataApi/OData/${cbsBusinessTable}`, source_status: `official CBS OData ${periodKey}`, notes: 'Business establishment counts by SBI sector and CBS region; used for province, municipality, sector, market, and opportunity baselines.' },
      { artifact: 'CBS municipality-region mapping', path: `https://opendata.cbs.nl/ODataApi/OData/${cbsRegionTable}`, source_status: 'official CBS OData 2026 regional classification', notes: 'Municipality-to-province mapping, population, and address density.' },
      { artifact: 'Derived investor calculations', path: `/reports/${region.slug}`, source_status: 'derived from official CBS baseline', notes: 'Readiness, product-line, roadmap, package, and pilot-client fields are modelled from official establishment concentration. KVK/NWO/OpenAlex enrichment remains a next ingestion layer.' },
    ],
    sectorSummary: sectorRowsRaw.map((sector) => ({
      country: 'Netherlands',
      state_code: region.code,
      state_name: region.name,
      sector2: sector.code,
      sector2_label: sector.label,
      theme: sector.theme,
      establishments: sector.establishments,
      distinct_scian6: '',
      distinct_municipalities: municipalityRowsRaw.filter((municipality) => (sectorMaps.get(sector.code)?.get(municipality.code) ?? 0) > 0).length,
      top_municipalities: rowsBySectorAndMunicipality.filter((row) => row.sector.code === sector.code).sort((a, b) => b.establishments - a.establishments).slice(0, 5).map((row) => row.municipality.name).join('; '),
      top_offer_lines: sector.offer,
      top_strategic_vehicles: sector.vehicle,
      top_size_labels: 'CBS aggregate establishments; company-size split requires KVK or a dedicated CBS size-class table',
    })),
    municipalitySummary: municipalityRowsRaw.map((municipality) => ({
      country: 'Netherlands',
      state_code: region.code,
      state_name: region.name,
      municipality_code: municipality.code,
      municipality_name: municipality.name,
      establishments: municipality.total,
      population: municipality.population,
      address_density: municipality.density,
      distinct_sector2: sectors.filter((sector) => (sectorMaps.get(sector.code)?.get(municipality.code) ?? 0) > 0).length,
      distinct_scian6: '',
      top_themes: region.thesis,
      top_sector_labels: sectors.map((sector) => ({ sector, value: sectorMaps.get(sector.code)?.get(municipality.code) ?? 0 })).sort((a, b) => b.value - a.value).slice(0, 3).map((item) => item.sector.label).join('; '),
      top_offer_lines: sectors.map((sector) => ({ sector, value: sectorMaps.get(sector.code)?.get(municipality.code) ?? 0 })).sort((a, b) => b.value - a.value).slice(0, 3).map((item) => item.sector.offer).join('; '),
      top_strategic_vehicles: sectors.map((sector) => ({ sector, value: sectorMaps.get(sector.code)?.get(municipality.code) ?? 0 })).sort((a, b) => b.value - a.value).slice(0, 3).map((item) => item.sector.vehicle).join('; '),
    })),
    offerLineSummary: sectorRowsRaw.map((sector) => ({
      country: 'Netherlands',
      state_code: region.code,
      state_name: region.name,
      offer_line: sector.offer,
      establishments: sector.establishments,
      top_sectors: sector.label,
      top_municipalities: rowsBySectorAndMunicipality.filter((row) => row.sector.code === sector.code).sort((a, b) => b.establishments - a.establishments).slice(0, 5).map((row) => row.municipality.name).join('; '),
      top_themes: sector.theme,
    })),
    strategicVehicleSummary: sectorRowsRaw.map((sector) => ({
      country: 'Netherlands',
      state_code: region.code,
      state_name: region.name,
      strategic_vehicle: sector.vehicle,
      establishments: sector.establishments,
      top_sectors: sector.label,
      top_municipalities: rowsBySectorAndMunicipality.filter((row) => row.sector.code === sector.code).sort((a, b) => b.establishments - a.establishments).slice(0, 5).map((row) => row.municipality.name).join('; '),
      top_themes: sector.theme,
    })),
    lineOperatingProspective: lines.map((line) => ({
      refined_line_label: line.label,
      as_is: `${region.name} has ${line.sector.establishments.toLocaleString('en-US')} CBS-counted establishments in ${line.sector.label} for ${periodKey}.`,
      to_be: `Convert the ${line.sector.theme} concentration into an investable evidence-backed pilot line for international science and innovation capital.`,
      recommended_vehicle: line.sector.vehicle,
      establishments: line.sector.establishments,
      top_municipalities: line.municipalities.join('; '),
      top_sectors: line.sector.label,
      top_themes: line.sector.theme,
      trl_current_range: '4-6',
      trl_target_range: '7-8',
      mrl_target: 'pilot-ready',
      arl_current_range: '4-6',
      arl_target_range: '7-8',
      enriched_institution_count: '',
      official_signal_count: line.municipalities.length + 2,
      evidence_strength_avg: (line.score / 100).toFixed(2),
      official_evidence_mix: 'CBS establishments; CBS municipality classification',
      prospective_readiness: line.score,
      main_gap_pressure: 'Research grants, approved company identities, and institution capability evidence still require NWO, KVK, OpenAlex, and university-source ingestion.',
      operating_model: 'state investment desk plus sector pilot consortium',
      capex_band_mxn: euroBand(line.rank, line.sector.establishments),
      opex_annual_band_mxn: euroBand(line.rank, Math.round(line.sector.establishments / 3)),
      time_to_first_revenue_months: 4 + line.rank,
      time_to_repeatable_revenue_months: 10 + line.rank * 2,
      core_team: 'investment lead; sector analyst; data engineer; scientific scout; client lead',
      key_partner_types: 'province; municipality; university or applied university; sector company; public innovation fund',
      infra_mode: 'official data room plus pilot dashboard',
      revenue_model: 'pilot fee; investment memo; applied R&D contract; sector intelligence subscription',
      major_cost_drivers: 'data enrichment, buyer interviews, scientific validation, deal packaging',
      roadmap_risk_focus: 'approved-company identity validation and scientific capability matching',
      milestone_12m: `Launch the first ${line.sector.theme} pilot around ${line.municipalities[0] ?? region.name}.`,
      milestone_24m: 'Create a repeatable investor diligence package for the sector.',
      milestone_36m: 'Scale the line as a Netherlands-to-international science-investment product.',
    })),
    lineFinancialRoadmap: lines.flatMap((line) => [
      { phase: '0-6 months', objective: 'Validate demand concentration', delivery_focus: 'CBS evidence pack, buyer interviews, and pilot scope', cost_focus: 'data enrichment and field validation', risk_focus: 'weak approved-company fit' },
      { phase: '6-18 months', objective: 'Package investable pilots', delivery_focus: 'technical proof, procurement route, and investment memo', cost_focus: 'prototype delivery and partner coordination', risk_focus: 'scientific capability mismatch' },
      { phase: '18-36 months', objective: 'Scale repeatable product line', delivery_focus: 'multi-province deal flow and international investor reporting', cost_focus: 'sales, operations, and quality assurance', risk_focus: 'capital discipline and execution bandwidth' },
    ].map((row) => ({ ...row, refined_line_label: line.label, prospective_readiness: line.score, gap_pressure: line.rank <= 2 ? 'medium' : 'high' }))),
    priorityLineExecutionPortfolio: lines.slice(0, 4).map((line, index) => ({
      priority_tier: `Tier ${index + 1}`,
      refined_line_label: line.label,
      execution_thesis: `${line.sector.label} is a measurable ${region.name} market concentration with ${line.sector.establishments.toLocaleString('en-US')} establishments.`,
      recommended_vehicle: line.sector.vehicle,
      lead_institution: 'Institution matching pending NWO/OpenAlex ingestion',
      target_clients: `${line.sector.label} companies in ${line.municipalities.join('; ')}`,
      budget_band_mxn: euroBand(index + 1, line.sector.establishments),
      first_90d_move: 'Lock CBS baseline, validate approved company target profiles lawfully, match research capability, and run two buyer validation meetings.',
      commercial_gate: 'At least one qualified buyer and one fundable pilot use case.',
      technical_gate: 'Official baseline plus validated research-capability evidence.',
      risk_focus: 'approved-company identity and science-capability enrichment',
      score: line.score,
    })),
    priorityLineExecutionFichas: lines.slice(0, 4).map((line, index) => ({
      priority_tier: `Tier ${index + 1}`,
      refined_line_label: line.label,
      ficha_title: `${region.name} ${line.sector.theme} investment proof`,
      problem: 'International investors need a defensible route from Dutch regional demand to fundable science-backed pilots.',
      solution: 'Use CBS concentration evidence as the entry filter, then validate approved company identities, institutions, projects, and pilot economics.',
      buyer: line.sector.label,
      proof_asset: 'downloadable CBS-derived evidence table, investor memo, and pilot shortlist',
      first_meeting: `sector validation workshop in ${line.municipalities[0] ?? region.name}`,
      first_deliverable: '90-day pilot brief with official baseline and enrichment gaps',
      go_no_go_criterion: 'validated buyer, validated scientific owner, and credible pilot economics',
    })),
    groundedCapabilityPackages: lines.map((line) => ({
      package_id: line.packageId,
      refined_line_label: line.label,
      package_label: `${region.name} ${line.sector.theme} package`,
      grounded_service_direction: line.sector.offer,
      grounded_product_direction: `${line.sector.theme} investor diligence product`,
      researcher_count: '',
      anchor_institutions: 'Pending official research-source ingestion',
      anchor_disciplines: line.sector.theme,
      anchor_topics: region.thesis,
      anchor_researchers: 'Anonymized until NWO/OpenAlex/person-source validation',
      anchor_works: 'Pending NWO/OpenAlex ingestion',
      evidence_boundary: `Official CBS demand baseline only; not yet a full research-person package.`,
      line_evidence_status: 'CBS baseline active',
    })),
    groundedPackagePriorityTop4: lines.slice(0, 4).map((line, index) => ({
      priority_tier: `Top ${index + 1}`,
      package_id: line.packageId,
      refined_line_label: line.label,
      package_label: `${region.name} ${line.sector.theme} package`,
      researcher_count: '',
      selection_rationale: `${line.score}/100 readiness from official establishment concentration and municipality spread.`,
      pilot_client_profile: line.sector.label,
      pilot_municipalities: line.municipalities.join('; '),
      anchor_institutions: 'Pending official research-source ingestion',
      anchor_disciplines: line.sector.theme,
      anchor_researchers: makePublicRef(region, line.sector, 1),
      anchor_topics: region.thesis,
      anchor_works: 'Pending NWO/OpenAlex ingestion',
      grounded_service_direction: line.sector.offer,
      grounded_product_direction: `${line.sector.theme} investor diligence product`,
      evidence_boundary: 'CBS baseline active; named research evidence pending',
    })),
    groundedPackage90dPlans: lines.slice(0, 4).map((line, index) => ({
      priority_bucket: `Bucket ${index + 1}`,
      package_id: line.packageId,
      refined_line_label: line.label,
      package_label: `${region.name} ${line.sector.theme} package`,
      researcher_count: '',
      lead_institution: 'To be selected after NWO/OpenAlex ingestion',
      support_institutions: 'To be selected after NWO/OpenAlex ingestion',
      anchor_researchers: makePublicRef(region, line.sector, 1),
      anchor_disciplines: line.sector.theme,
      anchor_works: 'Pending NWO/OpenAlex ingestion',
      member_urls_sample: officialUrls,
      pilot_client_profile: line.sector.label,
      pilot_municipalities: line.municipalities.join('; '),
      budget_band_90d_mxn: euroBand(index + 1, Math.round(line.sector.establishments / 4)),
      vehicle_hint: line.sector.vehicle,
      week_1_2_goal: 'Lock official CBS tables and export investor baseline.',
      week_3_4_goal: 'Validate approved company target profiles and top municipalities.',
      week_5_8_goal: 'Match research projects, publications, and applied capability.',
      week_9_13_goal: 'Deliver pilot memo, partner list, and go/no-go recommendation.',
      first_deliverable: 'official evidence pack and investment thesis',
      commercial_deliverable: 'pilot proposal with buyer route',
      technical_gate: 'evidence completeness and capability match',
      commercial_gate: 'qualified client sponsor',
      go_no_go_criterion: 'fundable pilot with evidence-backed demand and delivery owner',
      meeting_cadence: 'weekly investment board',
      main_risk: 'source enrichment gap after CBS baseline',
      grounded_product_direction: `${line.sector.theme} investor diligence product`,
      evidence_boundary: 'CBS baseline active; public-safe target profiles active; named entities pending approval',
    })),
    groundedPackageWeeklyBoardSummary: lines.slice(0, 4).map((line) => ({
      priority_bucket: '90-day',
      package_id: line.packageId,
      package_label: `${region.name} ${line.sector.theme} package`,
      refined_line_label: line.label,
      package_owner: 'investment lead',
      technical_owner: 'data lead',
      commercial_owner: 'client lead',
      operations_owner: 'program lead',
      qa_owner: 'source QA',
      client_owner: 'buyer lead',
      pmo_owner: 'PMO',
      pilot_client_profile: line.sector.label,
      pilot_municipalities: line.municipalities.join('; '),
      day_45_checkpoint: 'official baseline and approved target-profile shortlist validated',
      day_90_deliverable: 'pilot-ready investor memo',
      day_90_decision: 'advance, rescope, or pause',
      main_risk: 'insufficient approved-company or research-capability validation',
      meeting_cadence: 'weekly',
    })),
    groundedPackageNamedSummary: lines.slice(0, 4).map((line) => ({
      priority_bucket: '90-day',
      package_id: line.packageId,
      package_label: `${region.name} ${line.sector.theme} package`,
      refined_line_label: line.label,
      package_owner_name: 'Public ref OPS-001',
      technical_owner_name: 'Public ref DATA-001',
      commercial_owner_name: 'Public ref COM-001',
      operations_owner_name: 'Public ref PMO-001',
      qa_owner_name: 'Public ref QA-001',
      lead_institution: 'Pending official research-source ingestion',
      support_institutions: 'Pending official research-source ingestion',
      pilot_client_1: `${line.municipalities[0] ?? region.name} ${line.sector.label} public-safe target profile`,
      pilot_client_2: `${line.municipalities[1] ?? region.name} ${line.sector.label} public-safe target profile`,
      pilot_client_3: `${line.municipalities[2] ?? region.name} ${line.sector.label} public-safe target profile`,
      pilot_municipalities: line.municipalities.join('; '),
      assignment_note: 'People are anonymized; pilot clients are KVK public-safe target profiles until approved company identity evidence exists.',
      day_90_decision: 'pilot decision',
    })),
    groundedPackagePilotClients: lines.slice(0, 4).flatMap((line) => line.municipalities.slice(0, 3).map((municipalityName, index) => ({
      package_id: line.packageId,
      package_label: `${region.name} ${line.sector.theme} package`,
      client_rank: index + 1,
      establishment_name: `${municipalityName} ${line.sector.label} public-safe pilot target`,
      legal_name: 'Public anonymized KVK target profile',
      municipality_name: municipalityName,
      scian_name: line.sector.label,
      sector2_label: line.sector.label,
      size_label: 'Unknown from CBS establishment aggregate',
      website: '',
      phone: '',
      email: '',
      street: '',
      score: Math.max(45, line.score - index * 5),
    }))),
    opportunityGraph: rowsBySectorAndMunicipality.slice(0, 72).map((item, index) => {
      const point = mapPoint(region, index, 72)
      return {
        country: 'Netherlands',
        state_code: region.code,
        state_name: region.name,
        denue_id: `${region.prefix}-${item.municipality.code}-${item.sector.code}`,
        establishment_name: `${item.municipality.name} ${item.sector.label} aggregate cluster`,
        legal_name: 'CBS aggregate, no named entity',
        unit_type: 'official aggregate cluster',
        size_label: 'Aggregate establishments',
        scian_code: item.sector.code,
        scian_sector4: item.sector.code,
        scian_sector6: item.sector.code,
        scian_name: item.sector.label,
        sector2: item.sector.code,
        sector2_label: item.sector.label,
        theme: item.sector.theme,
        offer_line_candidates: item.sector.offer,
        strategic_vehicle_candidates: item.sector.vehicle,
        municipality_code: item.municipality.code,
        municipality_name: item.municipality.name,
        locality_code: item.municipality.code,
        locality_name: item.municipality.name,
        settlement_type: 'municipality',
        settlement_name: item.municipality.name,
        postal_code: '',
        street: '',
        ext_number: '',
        int_number: '',
        phone: '',
        email: '',
        website: '',
        latitude: point.latitude,
        longitude: point.longitude,
        locality_territory_units: 1,
        locality_population: item.municipality.population,
        locality_households: '',
        locality_scientist_signal: '',
        locality_denue_signal: item.establishments,
        municipality_territory_units: 1,
        municipality_population: item.municipality.population,
        municipality_households: '',
        municipality_scientist_signal: '',
        municipality_denue_signal: item.municipality.total,
        locality_sector_establishments: item.establishments,
        municipality_sector_establishments: item.establishments,
        cluster_label: `${item.municipality.name} ${item.sector.theme}`,
        locality_sector_density: item.municipality.density,
      }
    }),
    sectorCandidates: sectorRowsRaw.map((sector, index) => ({
      country: 'Netherlands',
      state_code: region.code,
      state_name: region.name,
      sector2: sector.code,
      sector_label: sector.label,
      theme: sector.theme,
      candidate_rank: index + 1,
      researcher_id: `${region.prefix}-public-capability-${sector.code}`,
      full_name: makePublicRef(region, sector, 1),
      institution_name: 'Pending NWO/OpenAlex ingestion',
      discipline: sector.theme,
      area: region.thesis,
      fit: readiness(sector.establishments, maxSector) >= 75 ? 'high' : 'medium',
      top_domain: sector.theme,
      top_domain_label: sector.offer,
      has_orcid: 'pending',
    })),
    researcherProductIntelligence: sectorRowsRaw.map((sector, index) => ({
      researcher_id: `${region.prefix}-public-capability-${sector.code}`,
      full_name: makePublicRef(region, sector, 1),
      institution_name: 'Pending NWO/OpenAlex ingestion',
      discipline: sector.theme,
      area: region.thesis,
      state_code: region.code,
      state_name: region.name,
      profile_source: 'CBS baseline; research-person enrichment pending',
      match_status: 'aggregate capability placeholder',
      match_score: readiness(sector.establishments, maxSector),
      match_query: `${region.name} ${sector.theme} NWO OpenAlex`,
      openalex_author_id: '',
      openalex_display_name: '',
      openalex_orcid: '',
      openalex_last_institution: '',
      works_count: '',
      cited_by_count: '',
      h_index_approx: '',
      i10_index_approx: '',
      datasets_count: '',
      software_count: '',
      top_topics: region.thesis,
      top_keywords: sector.theme,
      top_methods: 'official data baseline; entity matching pending',
      top_application_domains: sector.label,
      orcid_keywords: '',
      orcid_affiliations: '',
      notable_works: 'Pending official/public research-source ingestion',
      product_hypotheses: `${sector.theme} investor diligence product`,
      product_evidence: `${sector.establishments} CBS-counted establishments in ${periodKey}`,
      confidence_score: (readiness(sector.establishments, maxSector) / 100).toFixed(2),
      source_urls: officialUrls,
    })),
    researcherExternalOutputs: sectorRowsRaw.map((sector) => ({
      researcher_id: `${region.prefix}-public-capability-${sector.code}`,
      full_name: makePublicRef(region, sector, 1),
      match_status: 'pending research-source ingestion',
      match_score: readiness(sector.establishments, maxSector),
      openalex_author_id: '',
      output_type: 'official economic baseline',
      title: `${region.name} ${sector.label} establishment baseline ${periodKey}`,
      publication_year: periodKey.slice(0, 4),
      doi: '',
      cited_by_count: '',
      primary_topic: sector.theme,
      top_topics: region.thesis,
      abstract_excerpt: `CBS reports ${sector.establishments} establishments for this sector-region combination.`,
      source_url: `https://opendata.cbs.nl/ODataApi/OData/${cbsBusinessTable}`,
    })),
    refinedLineMatch: lines.map((line) => ({
      refined_line_key: line.label.toLowerCase().replaceAll(' ', '-'),
      refined_line_label: line.label,
      matched_researchers: '',
      top_institutions: 'Pending NWO/OpenAlex ingestion',
      top_disciplines: line.sector.theme,
      resolution_status_mix: 'CBS baseline active; research matching pending',
      top_researchers: makePublicRef(region, line.sector, 1),
      recommended_vehicle: line.sector.vehicle,
      top_municipalities: line.municipalities.join('; '),
      top_sectors: line.sector.label,
      official_signal_count: line.municipalities.length + 2,
      enriched_institution_count: '',
      commercialization_institution_count: '',
      infrastructure_institution_count: '',
      official_category_mix: 'CBS establishments; CBS regional classification',
      evidence_strength_avg: (line.score / 100).toFixed(2),
      top_official_urls: officialUrls,
    })),
    officialSignalAssessment: lines.map((line) => ({
      refined_line_label: line.label,
      institution_name: 'Pending institution enrichment',
      official_signal_count: line.municipalities.length + 2,
      official_signal_score: line.score,
      official_evidence_label: 'CBS demand baseline',
      signal_categories: 'CBS establishments; CBS municipality classification',
      commercialization_ready: line.score >= 75 ? 'partial' : 'no',
      service_ready: 'partial',
      missing_signal_types: 'NWO projects, OpenAlex publications, KVK named companies, patents, procurement signals',
      next_actions: 'Run research and company enrichment after CBS baseline validation.',
      top_official_urls: officialUrls,
    })),
    groundedCapabilityMatrix: lines.map((line) => ({
      refined_line_label: line.label,
      researcher_rank_in_line: 1,
      researcher_id: `${region.prefix}-public-capability-${line.sector.code}`,
      full_name: makePublicRef(region, line.sector, 1),
      institution_name: 'Pending NWO/OpenAlex ingestion',
      discipline: line.sector.theme,
      match_score: line.score,
      confidence_score: (line.score / 100).toFixed(2),
      grounded_hypothesis: `${line.sector.theme} is investable if the CBS concentration can be matched to named companies and scientific delivery owners.`,
      product_hypotheses_raw: line.sector.offer,
      product_evidence: `${line.sector.establishments} CBS-counted establishments in ${periodKey}`,
      investigation_focus: line.sector.theme,
      notable_works: 'Pending research-source ingestion',
      grounded_service_direction: line.sector.offer,
      grounded_product_direction: `${line.sector.theme} investor diligence product`,
      source_urls: officialUrls,
      inference_boundary: 'aggregate demand evidence only',
    })),
    groundedCapabilityPackageMembers: lines.map((line) => ({
      package_id: line.packageId,
      refined_line_label: line.label,
      package_label: `${region.name} ${line.sector.theme} package`,
      member_rank: 1,
      full_name: makePublicRef(region, line.sector, 1),
      institution_name: 'Pending NWO/OpenAlex ingestion',
      discipline: line.sector.theme,
      confidence_score: (line.score / 100).toFixed(2),
      product_evidence: `${line.sector.establishments} CBS-counted establishments`,
      investigation_focus: line.sector.theme,
      notable_works: 'Pending research-source ingestion',
      source_urls: officialUrls,
    })),
    groundedPackagePortfolio: lines.map((line) => ({
      package_id: line.packageId,
      refined_line_label: line.label,
      package_label: `${region.name} ${line.sector.theme} package`,
      researcher_count: '',
      anchor_institutions: 'Pending NWO/OpenAlex ingestion',
      anchor_disciplines: line.sector.theme,
      anchor_researchers: makePublicRef(region, line.sector, 1),
      grounded_product_direction: `${line.sector.theme} investor diligence product`,
      evidence_boundary: 'CBS baseline active; named research evidence pending',
    })),
    groundedPackageWeeklyBoard: lines.slice(0, 4).flatMap((line) => [1, 2, 3, 4].map((week) => ({
      package_id: line.packageId,
      package_label: `${region.name} ${line.sector.theme} package`,
      week,
      stage: ['baseline', 'enrich', 'validate', 'decide'][week - 1],
      weekly_goal: ['lock CBS tables', 'match companies and research', 'validate buyer and capability', 'issue go/no-go memo'][week - 1],
      owner_role: 'PMO',
      required_meeting: 'weekly investment board',
      exit_criteria: 'source, buyer, and capability gates are explicit',
      technical_owner: 'data lead',
      commercial_owner: 'client lead',
      operations_owner: 'program lead',
      qa_owner: 'source QA',
      client_owner: 'buyer lead',
      pmo_owner: 'PMO',
    }))),
    groundedPackageNamedWeeklyBoard: lines.slice(0, 4).flatMap((line) => [1, 2, 3, 4].map((week) => ({
      package_id: line.packageId,
      package_label: `${region.name} ${line.sector.theme} package`,
      week,
      stage: ['baseline', 'enrich', 'validate', 'decide'][week - 1],
      weekly_goal: ['lock CBS tables', 'match companies and research', 'validate buyer and capability', 'issue go/no-go memo'][week - 1],
      owner_role: 'PMO',
      required_meeting: 'weekly investment board',
      exit_criteria: 'source, buyer, and capability gates are explicit',
      technical_owner: 'data lead',
      commercial_owner: 'client lead',
      operations_owner: 'program lead',
      qa_owner: 'source QA',
      client_owner: 'buyer lead',
      pmo_owner: 'PMO',
      package_owner_name: 'Public ref OPS-001',
      technical_owner_name: 'Public ref DATA-001',
      commercial_owner_name: 'Public ref COM-001',
      operations_owner_name: 'Public ref PMO-001',
      qa_owner_name: 'Public ref QA-001',
    }))),
  }
}

function writeRegion(region, rows) {
  const base = path.join(root, region.slug)
  const core = path.join(base, '03_csv_core')
  const detail = path.join(base, '04_csv_detail')
  const p = region.prefix

  writeCsv(path.join(base, '00_overview/manifest.csv'), headers.manifest, rows.manifest)
  fs.mkdirSync(path.join(base, '00_overview'), { recursive: true })
  fs.writeFileSync(path.join(base, '00_overview/README.md'), `# ${region.name} Scientific Intelligence package\n\nGenerated ${buildDate} from CBS OData tables ${cbsBusinessTable} and ${cbsRegionTable}. The economic baseline is official CBS data for period ${periodKey}. Product, roadmap, package, and pilot fields are derived investor-intelligence calculations and must be enriched with NWO, OpenAlex, KVK, patent, procurement, and university sources before being treated as complete due diligence.\n`)
  fs.mkdirSync(path.join(base, '01_final_report'), { recursive: true })

  writeCsv(path.join(core, `${p}_sector_summary.csv`), headers.sectorSummary, rows.sectorSummary)
  writeCsv(path.join(core, `${p}_municipality_summary.csv`), headers.municipalitySummary, rows.municipalitySummary)
  writeCsv(path.join(core, `${p}_offer_line_summary.csv`), headers.offerLineSummary, rows.offerLineSummary)
  writeCsv(path.join(core, `${p}_strategic_vehicle_summary.csv`), headers.strategicVehicleSummary, rows.strategicVehicleSummary)
  writeCsv(path.join(core, `${p}_line_operating_prospective.csv`), headers.lineOperatingProspective, rows.lineOperatingProspective)
  writeCsv(path.join(core, `${p}_line_financial_roadmap.csv`), headers.lineFinancialRoadmap, rows.lineFinancialRoadmap)
  writeCsv(path.join(core, `${p}_priority_line_execution_portfolio.csv`), headers.priorityLineExecutionPortfolio, rows.priorityLineExecutionPortfolio)
  writeCsv(path.join(core, `${p}_priority_line_execution_fichas.csv`), headers.priorityLineExecutionFichas, rows.priorityLineExecutionFichas)
  writeCsv(path.join(core, `${p}_grounded_capability_packages.csv`), headers.groundedCapabilityPackages, rows.groundedCapabilityPackages)
  writeCsv(path.join(core, `${p}_grounded_package_priority_top4.csv`), headers.groundedPackagePriorityTop4, rows.groundedPackagePriorityTop4)
  writeCsv(path.join(core, `${p}_grounded_package_90d_plans.csv`), headers.groundedPackage90dPlans, rows.groundedPackage90dPlans)
  writeCsv(path.join(core, `${p}_grounded_package_weekly_board_summary.csv`), headers.groundedPackageWeeklyBoardSummary, rows.groundedPackageWeeklyBoardSummary)
  writeCsv(path.join(core, `${p}_grounded_package_named_summary.csv`), headers.groundedPackageNamedSummary, rows.groundedPackageNamedSummary)
  writeCsv(path.join(core, `${p}_grounded_package_pilot_clients_concrete.csv`), headers.groundedPackagePilotClients, rows.groundedPackagePilotClients)

  writeCsv(path.join(detail, `${p}_opportunity_graph.csv`), headers.opportunityGraph, rows.opportunityGraph)
  writeCsv(path.join(detail, `${p}_sector_candidates.csv`), headers.sectorCandidates, rows.sectorCandidates)
  writeCsv(path.join(detail, `${p}_researcher_product_intelligence_clean.csv`), headers.researcherProductIntelligence, rows.researcherProductIntelligence)
  writeCsv(path.join(detail, `${p}_researcher_external_outputs_clean.csv`), headers.researcherExternalOutputs, rows.researcherExternalOutputs)
  writeCsv(path.join(detail, `${p}_refined_line_match_enriched.csv`), headers.refinedLineMatch, rows.refinedLineMatch)
  writeCsv(path.join(detail, `${p}_official_signal_assessment.csv`), headers.officialSignalAssessment, rows.officialSignalAssessment)
  writeCsv(path.join(detail, `${p}_grounded_capability_matrix.csv`), headers.groundedCapabilityMatrix, rows.groundedCapabilityMatrix)
  writeCsv(path.join(detail, `${p}_grounded_capability_package_members.csv`), headers.groundedCapabilityPackageMembers, rows.groundedCapabilityPackageMembers)
  writeCsv(path.join(detail, `${p}_grounded_package_portfolio.csv`), headers.groundedPackagePortfolio, rows.groundedPackagePortfolio)
  writeCsv(path.join(detail, `${p}_grounded_package_weekly_board.csv`), headers.groundedPackageWeeklyBoard, rows.groundedPackageWeeklyBoard)
  writeCsv(path.join(detail, `${p}_grounded_package_named_weekly_board.csv`), headers.groundedPackageNamedWeeklyBoard, rows.groundedPackageNamedWeeklyBoard)
}

async function main() {
  console.log(`Fetching CBS ${cbsBusinessTable} establishment baseline for ${periodKey}`)
  const [totalRows, municipalityMetaRows, ...sectorRows] = await Promise.all([
    fetchBusinessRows(totalKey),
    fetchRows(cbsRegionTable, 'TypedDataSet', { '$top': '10000' }),
    ...sectors.map((sector) => fetchBusinessRows(sector.cbsKey)),
  ])

  const totals = byRegion(totalRows)
  const sectorMaps = new Map()
  sectors.forEach((sector, index) => {
    sectorMaps.set(sector.code, byRegion(sectorRows[index]))
  })

  const maxProvinceTotal = Math.max(...regions.map((region) => totals.get(region.cbsProvince) ?? 0), 1)
  fs.mkdirSync(root, { recursive: true })

  for (const region of regions) {
    const rows = buildRegionRows(region, totals, sectorMaps, municipalityMetaRows, maxProvinceTotal)
    writeRegion(region, rows)
    console.log(`Wrote ${region.name}: ${totals.get(region.cbsProvince)?.toLocaleString('en-US') ?? 0} total establishments`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})

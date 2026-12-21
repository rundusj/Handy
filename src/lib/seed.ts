import type { Asset, MaintenanceItem } from '../types'

const NOW = '2026-01-01T00:00:00.000Z'

function asset(
  id: string,
  name: string,
  type: Asset['type'],
  specs: string,
  notes: string,
  currentMileage: number | null = null,
): Asset {
  return {
    id,
    name,
    type,
    location: 'Lutz, FL',
    specs,
    notes,
    currentMileage,
    createdAt: NOW,
    updatedAt: NOW,
  }
}

function item(
  id: string,
  assetId: string,
  name: string,
  intervalValue: number,
  intervalUnit: MaintenanceItem['intervalUnit'],
  notes: string,
  intervalMax: number | null = null,
  intervalKind: MaintenanceItem['intervalKind'] = 'time',
): MaintenanceItem {
  return {
    id,
    assetId,
    name,
    intervalKind,
    intervalValue,
    intervalMax,
    intervalUnit,
    lastServiceDate: null,
    lastServiceMileage: null,
    parts: '',
    notes,
    createdAt: NOW,
    updatedAt: NOW,
  }
}

export function starterData(): { assets: Asset[]; items: MaintenanceItem[] } {
  const assets: Asset[] = [
    asset(
      'seed-hvac',
      'HVAC',
      'house',
      'Filter size: (record size). MERV: (record rating).',
      'Write the filter size and MERV rating on the air filter item after the next change.',
    ),
    asset(
      'seed-model-3',
      'Tesla Model 3',
      'vehicle',
      'Tesla Model 3. Record current mileage on this asset.',
      'Cabin filter and 12V battery intervals can be edited.',
    ),
    asset(
      'seed-model-y',
      'Tesla Model Y',
      'vehicle',
      'Tesla Model Y. Record current mileage on this asset.',
      'Cabin filter and 12V battery intervals can be edited.',
    ),
    asset(
      'seed-ro',
      'RO system',
      'house',
      'Record feed TDS, product TDS, and rejection %.',
      'Replace the membrane every 2 to 3 years, or sooner if TDS rejection falls below 75%.',
    ),
    asset(
      'seed-well',
      'Private well',
      'house',
      'Record bacteria, nitrate, and hardness results here.',
      'Keep lab reports with the service log photos.',
    ),
    asset(
      'seed-locks',
      'Smart locks',
      'house',
      'Note battery type for each lock.',
      'Replace batteries every 6 to 12 months, or when a lock reports low battery.',
    ),
    asset(
      'seed-septic',
      'Septic system',
      'house',
      'Record tank size and last pump company if known.',
      'Pump-out every 3 to 5 years, depending on household use.',
    ),
  ]

  const items: MaintenanceItem[] = [
    item(
      'seed-hvac-filter',
      'seed-hvac',
      'Air filter',
      1,
      'months',
      'Record size and MERV rating. Change every 1 to 3 months.',
      3,
    ),
    item(
      'seed-m3-cabin',
      'seed-model-3',
      'Cabin air filter',
      24,
      'months',
      'Tesla cabin filter. Edit the interval if you prefer mileage.',
    ),
    item(
      'seed-m3-12v',
      'seed-model-3',
      '12V battery',
      4,
      'years',
      'Inspect or replace the 12V battery. Edit this interval as needed.',
    ),
    item(
      'seed-my-cabin',
      'seed-model-y',
      'Cabin air filter',
      24,
      'months',
      'Tesla cabin filter. Edit the interval if you prefer mileage.',
    ),
    item(
      'seed-my-12v',
      'seed-model-y',
      '12V battery',
      4,
      'years',
      'Inspect or replace the 12V battery. Edit this interval as needed.',
    ),
    item(
      'seed-ro-membrane',
      'seed-ro',
      'Membrane',
      2,
      'years',
      'Replace every 2 to 3 years, or when TDS rejection falls below 75%.',
      3,
    ),
    item(
      'seed-ro-prefilters',
      'seed-ro',
      'Prefilters',
      6,
      'months',
      'Replace prefilters every 6 to 12 months.',
      12,
    ),
    item(
      'seed-well-bacteria',
      'seed-well',
      'Bacteria and nitrate test',
      1,
      'years',
      'Test yearly. Attach the lab report photo to the service log.',
    ),
    item(
      'seed-well-hardness',
      'seed-well',
      'Hardness test',
      1,
      'years',
      'Periodic hardness test. Default interval is yearly and can be edited.',
    ),
    item(
      'seed-locks-batteries',
      'seed-locks',
      'Batteries',
      6,
      'months',
      'Replace lock batteries every 6 to 12 months.',
      12,
    ),
    item(
      'seed-septic-pump',
      'seed-septic',
      'Pump-out',
      3,
      'years',
      'Pump every 3 to 5 years.',
      5,
    ),
  ]

  return { assets, items }
}

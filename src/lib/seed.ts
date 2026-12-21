import type { Asset, CustomField, MaintenanceItem, Place } from '../types'
import { STARTER_PLACES } from './hierarchy'

const NOW = '2026-01-01T00:00:00.000Z'

function field(id: string, name: string, value = ''): CustomField {
  return { id, name, value }
}

function asset(
  id: string,
  placeId: string,
  sortOrder: number,
  name: string,
  type: string,
  specs: string,
  notes: string,
  fields: CustomField[] = [],
): Asset {
  return {
    id,
    placeId,
    sortOrder,
    name,
    type,
    location: 'Lutz, FL',
    specs,
    fields,
    notes,
    currentMileage: null,
    createdAt: NOW,
    updatedAt: NOW,
  }
}

function item(
  id: string,
  assetId: string,
  name: string,
  sortOrder: number,
  timeIntervalValue: number,
  timeIntervalUnit: MaintenanceItem['timeIntervalUnit'],
  notes: string,
  timeIntervalMax: number | null = null,
  fields: CustomField[] = [],
): MaintenanceItem {
  return {
    id,
    assetId,
    name,
    sortOrder,
    timeIntervalValue,
    timeIntervalMax,
    timeIntervalUnit,
    mileageInterval: null,
    baselineServiceDate: null,
    baselineServiceMileage: null,
    lastServiceDate: null,
    lastServiceMileage: null,
    parts: '',
    fields,
    notes,
    createdAt: NOW,
    updatedAt: NOW,
  }
}

export function starterData(): { places: Place[]; assets: Asset[]; items: MaintenanceItem[]; categories: string[] } {
  const assets: Asset[] = [
    asset('seed-hvac', 'place-home', 0, 'HVAC', 'house', '', 'Write the filter size and MERV rating after the next change.', [
      field('seed-hvac-size', 'Filter size'),
      field('seed-hvac-merv', 'MERV'),
    ]),
    asset('seed-model-3', 'place-car-1', 0, 'Tesla Model 3', 'vehicle', 'Tesla Model 3', 'Cabin filter and 12V battery intervals can be edited.'),
    asset('seed-model-y', 'place-car-2', 0, 'Tesla Model Y', 'vehicle', 'Tesla Model Y', 'Cabin filter and 12V battery intervals can be edited.'),
    asset(
      'seed-ro',
      'place-home',
      1,
      'RO system',
      'house',
      '',
      'Replace the membrane every 2 to 3 years, or sooner if TDS rejection falls below 75%.',
      [field('seed-ro-feed', 'Feed TDS'), field('seed-ro-product', 'Product TDS'), field('seed-ro-reject', 'Rejection %')],
    ),
    asset('seed-well', 'place-home', 2, 'Private well', 'house', '', 'Keep lab reports with the service log photos.', [
      field('seed-well-bacteria', 'Bacteria'),
      field('seed-well-nitrate', 'Nitrate'),
      field('seed-well-hardness', 'Hardness'),
    ]),
    asset('seed-locks', 'place-home', 3, 'Smart locks', 'house', '', 'Replace batteries every 6 to 12 months, or when a lock reports low battery.', [
      field('seed-locks-battery', 'Battery type'),
    ]),
    asset('seed-septic', 'place-home', 4, 'Septic system', 'house', '', 'Pump-out every 3 to 5 years, depending on household use.', [
      field('seed-septic-size', 'Tank size'),
    ]),
  ]

  const items: MaintenanceItem[] = [
    item('seed-hvac-filter', 'seed-hvac', 'Air filter', 0, 1, 'months', 'Record size and MERV rating. Change every 1 to 3 months.', 3, [
      field('seed-hvac-filter-size', 'Filter size'),
      field('seed-hvac-filter-merv', 'MERV'),
    ]),
    item('seed-m3-cabin', 'seed-model-3', 'Cabin air filter', 0, 24, 'months', 'Tesla cabin filter. Add a mileage interval if you prefer.'),
    item('seed-m3-12v', 'seed-model-3', '12V battery', 1, 4, 'years', 'Inspect or replace the 12V battery. Edit this interval as needed.'),
    item('seed-my-cabin', 'seed-model-y', 'Cabin air filter', 0, 24, 'months', 'Tesla cabin filter. Add a mileage interval if you prefer.'),
    item('seed-my-12v', 'seed-model-y', '12V battery', 1, 4, 'years', 'Inspect or replace the 12V battery. Edit this interval as needed.'),
    item('seed-ro-membrane', 'seed-ro', 'Membrane', 0, 2, 'years', 'Replace every 2 to 3 years, or when TDS rejection falls below 75%.', 3),
    item('seed-ro-prefilters', 'seed-ro', 'Prefilters', 1, 6, 'months', 'Replace prefilters every 6 to 12 months.', 12),
    item('seed-well-bacteria', 'seed-well', 'Bacteria and nitrate test', 0, 1, 'years', 'Test yearly. Attach the lab report photo to the service log.'),
    item('seed-well-hardness', 'seed-well', 'Hardness test', 1, 1, 'years', 'Periodic hardness test. Default interval is yearly and can be edited.'),
    item('seed-locks-batteries', 'seed-locks', 'Batteries', 0, 6, 'months', 'Replace lock batteries every 6 to 12 months.', 12),
    item('seed-septic-pump', 'seed-septic', 'Pump-out', 0, 3, 'years', 'Pump every 3 to 5 years.', 5),
  ]

  return { places: STARTER_PLACES.map((place) => ({ ...place })), assets, items, categories: ['house', 'vehicle'] }
}

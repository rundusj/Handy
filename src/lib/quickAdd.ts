import type { Asset, MaintenanceItem, QuickAddDraft } from '../types'
import { todayISO } from './dates'

const MONTHS: Record<string, number> = {
  january: 1,
  jan: 1,
  february: 2,
  feb: 2,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  jun: 6,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sep: 9,
  sept: 9,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,
}

export function parseQuickAdd(
  text: string,
  assets: Asset[],
  items: MaintenanceItem[],
  today = todayISO(),
): QuickAddDraft {
  const original = text.trim()
  let remaining = original
  const draft: QuickAddDraft = {
    placeId: null,
    assetId: null,
    itemId: null,
    itemIds: [],
    date: today,
    mileage: null,
    workDone: '',
    parts: '',
    measurements: '',
    notes: '',
    cost: null,
    ocrText: original,
  }

  const costMatch =
    remaining.match(/\$\s*([0-9]+(?:,[0-9]{3})*(?:\.[0-9]{1,2})?)/) ||
    remaining.match(/\b(?:USD|total|cost)\s*\$?\s*([0-9]+(?:,[0-9]{3})*(?:\.[0-9]{1,2})?)/i)
  if (costMatch) {
    draft.cost = Number(costMatch[1].replace(/,/g, ''))
    remaining = remaining.replace(costMatch[0], ' ')
  }

  const mileageMatch = remaining.match(
    /\b([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{3,7})\s*(?:mi|mile|miles)\b/i,
  )
  if (mileageMatch) {
    draft.mileage = Number(mileageMatch[1].replace(/,/g, ''))
    remaining = remaining.replace(mileageMatch[0], ' ')
  }

  const isoMatch = remaining.match(/\b(20[0-9]{2}-[01][0-9]-[0-3][0-9])\b/)
  if (isoMatch) {
    draft.date = isoMatch[1]
    remaining = remaining.replace(isoMatch[0], ' ')
  } else if (/\btoday\b/i.test(remaining)) {
    draft.date = today
    remaining = remaining.replace(/\btoday\b/i, ' ')
  } else if (/\byesterday\b/i.test(remaining)) {
    const date = new Date(`${today}T12:00:00`)
    date.setDate(date.getDate() - 1)
    draft.date = todayISO(date)
    remaining = remaining.replace(/\byesterday\b/i, ' ')
  } else {
    const usMatch = remaining.match(/\b([01]?[0-9])\/([0-3]?[0-9])\/(20[0-9]{2})\b/)
    if (usMatch) {
      draft.date = `${usMatch[3]}-${usMatch[1].padStart(2, '0')}-${usMatch[2].padStart(2, '0')}`
      remaining = remaining.replace(usMatch[0], ' ')
    } else {
      const named = remaining.match(
        /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+([0-3]?[0-9])(?:,?\s*(20[0-9]{2}))?\b/i,
      )
      if (named) {
        const month = MONTHS[named[1].toLowerCase()]
        const year = named[3] ?? today.slice(0, 4)
        draft.date = `${year}-${String(month).padStart(2, '0')}-${named[2].padStart(2, '0')}`
        remaining = remaining.replace(named[0], ' ')
      }
    }
  }

  const measurementBits: string[] = []
  const merv = remaining.match(/\bMERV\s*([0-9]{1,2})\b/i)
  if (merv) {
    measurementBits.push(`MERV ${merv[1]}`)
    remaining = remaining.replace(merv[0], ' ')
  }
  const size = remaining.match(/\b([0-9]{1,2}\s*[x×]\s*[0-9]{1,2}\s*[x×]\s*[0-9]{1,2})\b/i)
  if (size) {
    measurementBits.push(size[1].replace(/\s+/g, ''))
    remaining = remaining.replace(size[0], ' ')
  }
  const tds = remaining.match(/\b(?:tds|rejection)\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)\s*%?/gi)
  if (tds) {
    measurementBits.push(...tds)
    for (const bit of tds) remaining = remaining.replace(bit, ' ')
  }
  draft.measurements = measurementBits.join(', ')

  const rankedAssets = [...assets].sort((a, b) => b.name.length - a.name.length)
  for (const asset of rankedAssets) {
    const pattern = new RegExp(escapeRegExp(asset.name), 'i')
    if (pattern.test(remaining) || pattern.test(original)) {
      draft.assetId = asset.id
      remaining = remaining.replace(pattern, ' ')
      break
    }
  }
  if (!draft.assetId) {
    if (/\bmodel\s*3\b/i.test(original)) {
      draft.assetId = assets.find((asset) => /model 3/i.test(asset.name))?.id ?? null
    } else if (/\bmodel\s*y\b/i.test(original)) {
      draft.assetId = assets.find((asset) => /model y/i.test(asset.name))?.id ?? null
    } else if (/\bhvac|air filter|furnace\b/i.test(original)) {
      draft.assetId = assets.find((asset) => /hvac/i.test(asset.name))?.id ?? null
    } else if (/\bro\b|reverse osmosis|membrane|prefilter/i.test(original)) {
      draft.assetId = assets.find((asset) => /ro system/i.test(asset.name))?.id ?? null
    } else if (/\bwell|nitrate|bacteria|hardness\b/i.test(original)) {
      draft.assetId = assets.find((asset) => /well/i.test(asset.name))?.id ?? null
    } else if (/\block\b/i.test(original)) {
      draft.assetId = assets.find((asset) => /lock/i.test(asset.name))?.id ?? null
    } else if (/\bseptic|pump[- ]?out\b/i.test(original)) {
      draft.assetId = assets.find((asset) => /septic/i.test(asset.name))?.id ?? null
    }
  }

  const candidateItems = items.filter((item) => !draft.assetId || item.assetId === draft.assetId)
  const rankedItems = [...candidateItems].sort((a, b) => b.name.length - a.name.length)
  for (const item of rankedItems) {
    const pattern = new RegExp(escapeRegExp(item.name), 'i')
    if (pattern.test(original)) {
      draft.itemId = item.id
      draft.itemIds = [item.id]
      draft.assetId = item.assetId
      remaining = remaining.replace(pattern, ' ')
      break
    }
  }

  if (draft.assetId) {
    draft.placeId = assets.find((asset) => asset.id === draft.assetId)?.placeId ?? null
  }

  const cleaned = remaining.replace(/\s+/g, ' ').trim()
  if (original.includes('\n') && draft.itemId) {
    const item = items.find((entry) => entry.id === draft.itemId)
    draft.workDone = item ? `Serviced ${item.name}` : cleaned || original
  } else {
    draft.workDone = cleaned || original
  }
  return draft
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

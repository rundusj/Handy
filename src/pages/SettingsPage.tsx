import { useState } from 'react'
import { backupToRecords, buildBackup, downloadFile, logsToCsv } from '../lib/backup'
import { todayISO } from '../lib/dates'
import { useStore } from '../store'
import type { HandyBackup } from '../types'

export function SettingsPage() {
  const { places, assets, items, logs, photos, categories, importBackup } = useStore()
  const [message, setMessage] = useState('')

  async function exportJson() {
    const backup = await buildBackup(places, assets, items, logs, photos, categories)
    downloadFile(`handy-backup-${todayISO()}.json`, JSON.stringify(backup, null, 2), 'application/json')
    setMessage('JSON backup downloaded, including photos.')
  }

  function exportCsv() {
    downloadFile(`handy-logs-${todayISO()}.csv`, logsToCsv(logs, assets, items, places), 'text/csv')
    setMessage('CSV log export downloaded.')
  }

  async function onImport(file: File | undefined) {
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text()) as HandyBackup
      const records = backupToRecords(parsed)
      if (!confirm('Import replaces the data currently stored in this browser. Continue?')) return
      await importBackup(records)
      setMessage('Backup imported.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not import that file.')
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Data</h1>
          <p className="lede">Everything stays in this browser. Export a backup before clearing site data.</p>
        </div>
      </div>
      <section className="card stack">
        <button type="button" className="btn btn-primary" onClick={() => void exportJson()}>
          Export JSON backup
        </button>
        <button type="button" className="btn" onClick={exportCsv}>
          Export logs as CSV
        </button>
        <label className="btn">
          Import JSON backup
          <input
            hidden
            type="file"
            accept="application/json"
            onChange={(event) => void onImport(event.target.files?.[0])}
          />
        </label>
        {message ? <p className="banner">{message}</p> : null}
      </section>
    </div>
  )
}

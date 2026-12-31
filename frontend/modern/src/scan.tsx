/** Modern scan page header; the sections below it come from BoardLab's ScanPage. */
import type { ScanHeaderProps } from 'boardlab/ui'

export function ScanHeader({ sub }: ScanHeaderProps) {
  return (
    <header className="modern-page-head modern-scan-head">
      <div className="modern-page-title">
        <h1>扫描</h1>
        {sub && <span>{sub}</span>}
      </div>
    </header>
  )
}

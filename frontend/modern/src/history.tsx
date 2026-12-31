/** Modern history: a title, a toolbar of pill filters, a person and board picker, and dense rows. */
import {
  Button,
  EntryAvatar,
  HISTORY_KIND_LABELS,
  HistoryEmpty,
  HistoryEntryDetail,
  HistoryLoadMore,
  HistoryRecoveryNotice,
  HistoryStatus,
  IconChevronDown,
  IconChevronRight,
  IconSearch,
  useHistoryPage,
  type HistoryDayProps,
  type HistoryEntryRowProps,
  type HistoryHeaderProps,
  type HistoryPageProps,
} from 'boardlab/ui'

const KINDS: Array<{ key: '' | 'lease' | 'action' | 'scan', label: string }> = [
  { key: '', label: '全部' },
  ...HISTORY_KIND_LABELS.map(([key, label]) => ({ key, label })),
]

export function HistoryHeader(_props: HistoryHeaderProps) {
  return (
    <header className="modern-page-head modern-history-head">
      <div className="modern-page-title">
        <h1>历史</h1>
        <span>谁、什么时候、对哪块板子做了什么。</span>
      </div>
    </header>
  )
}

export function HistoryEntryRow({ entry, expanded, onToggle }: HistoryEntryRowProps) {
  return (
    <div className={`modern-hist-row${entry.active ? ' is-active' : ''}`} data-entry-id={entry.id}>
      <button type="button" className="modern-hist-head" aria-expanded={expanded} onClick={onToggle}>
        <time className="modern-hist-time">{entry.clock}</time>
        <span className="modern-hist-avatar"><EntryAvatar entry={entry} /></span>
        <span className="modern-hist-main">
          <span className="modern-hist-title">{entry.title}</span>
          {(entry.summary || entry.errorSummary) && (
            <span className="modern-hist-sub">
              {entry.summary}
              {entry.errorSummary && <em>{entry.summary ? `，${entry.errorSummary}` : entry.errorSummary}</em>}
            </span>
          )}
        </span>
        {entry.rightLabel && <span className="modern-hist-right">{entry.rightLabel}</span>}
        <span className="modern-hist-chevron">{expanded ? <IconChevronDown size={14} /> : <IconChevronRight size={14} />}</span>
      </button>
      {expanded && <div className="modern-hist-detail"><HistoryEntryDetail entry={entry} /></div>}
    </div>
  )
}

export function HistoryDay({ group, isExpanded, onToggle }: HistoryDayProps) {
  return (
    <section className="modern-hist-day">
      <h2 className="modern-hist-day-label">{group.label}</h2>
      <div className="modern-hist-panel">
        {group.entries.map(entry => (
          <HistoryEntryRow
            key={entry.id}
            entry={entry}
            expanded={isExpanded(entry.id)}
            onToggle={() => onToggle(entry.id)}
          />
        ))}
      </div>
    </section>
  )
}

export function HistoryPage(_props: HistoryPageProps) {
  const page = useHistoryPage()
  const kind = page.filters.kind

  return (
    <div className="modern-history-page">
      <HistoryHeader />

      <div className="modern-history-bar">
        <div className="modern-segment" role="group" aria-label="记录类型">
          {KINDS.map(item => (
            <button
              key={item.key || 'all'}
              type="button"
              className={kind === item.key ? 'is-active' : ''}
              aria-pressed={kind === item.key}
              onClick={() => page.setFilters({ kind: item.key })}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="modern-segment" role="group" aria-label="状态">
          <button
            type="button"
            className={page.filters.failed ? 'is-active' : ''}
            aria-pressed={page.filters.failed}
            onClick={() => page.setFilters({ failed: !page.filters.failed })}
          >
            失败
          </button>
        </div>

        <label className="modern-select-wrap">
          <select
            className="modern-select"
            value={page.filters.board}
            aria-label="按板子筛选"
            onChange={event => page.setFilters({ board: event.target.value })}
          >
            <option value="">全部板子</option>
            {page.boardOptions.map(name => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>

        <label className="modern-select-wrap">
          <select
            className="modern-select"
            value={page.filters.actor}
            aria-label="按人筛选"
            onChange={event => page.setFilters({ actor: event.target.value })}
          >
            <option value="">全部的人</option>
            {page.actorOptions.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>

        <label className="modern-search modern-history-search">
          <IconSearch size={15} />
          <input
            value={page.filters.query}
            onChange={event => page.setQuery(event.target.value)}
            placeholder="人、板子、操作、消息"
            aria-label="搜索历史记录"
          />
        </label>
      </div>

      {page.activeFilters.length > 0 && (
        <div className="modern-history-active">
          <span>已筛选：{page.activeFilters.join('、')}</span>
          <Button variant="plain" onClick={page.resetFilters}>重置搜索和筛选</Button>
        </div>
      )}

      {!page.loaded ? (
        <HistoryStatus error={page.loadError} retrying={page.retrying} onRetry={page.retry} />
      ) : page.groups.length === 0 ? (
        <HistoryEmpty filtering={page.filtering} onReset={page.resetFilters} />
      ) : (
        <div className="modern-hist-days">
          {page.loadError && <HistoryRecoveryNotice retrying={page.retrying} onRetry={page.retry} />}
          {page.groups.map(group => (
            <HistoryDay key={group.key} group={group} isExpanded={page.isExpanded} onToggle={page.toggleEntry} />
          ))}
          {page.hasMore && <HistoryLoadMore loading={page.loadingMore} onLoadMore={page.loadMore} />}
        </div>
      )}
    </div>
  )
}

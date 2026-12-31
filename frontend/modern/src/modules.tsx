/** Modern module parts: the page head, the actions on the right, the pill tabs and the module tile. */
import {
  Button,
  IconRefresh,
  Switch,
  isOwnActivationKey,
  moduleIcon,
  type ModuleCardProps,
  type ModulesActionsProps,
  type ModulesHeaderProps,
  type ModulesTabsProps,
} from 'boardlab/ui'

export function ModulesHeader({ enabledCount, children }: ModulesHeaderProps) {
  return (
    <header className="modern-page-head">
      <div className="modern-page-title">
        <h1>模块</h1>
        {enabledCount !== null && <span>{enabledCount} 个已启用</span>}
      </div>
      {children}
    </header>
  )
}

export function ModulesActions(props: ModulesActionsProps) {
  const { busy, pendingUpdates } = props
  return (
    <div className="modern-module-actions">
      {props.tab === 'sources' ? (
        <>
          <Button disabled={busy} onClick={props.onSync}>同步全部</Button>
          <Button variant="primary" disabled={busy} onClick={props.onAddSource}>添加来源</Button>
        </>
      ) : (
        <>
          {pendingUpdates > 1 && (
            <Button variant="primary" disabled={busy} onClick={props.onUpdateAll}>全部更新（{pendingUpdates}）</Button>
          )}
          {pendingUpdates > 0 && (
            <Button disabled={busy} onClick={props.onIgnoreAll}>忽略本次所有更新</Button>
          )}
          <Button disabled={busy} onClick={props.onSync}>
            <IconRefresh size={14} />
            同步
          </Button>
          <Button disabled={busy} onClick={props.onLocalInstall}>本地安装</Button>
        </>
      )}
    </div>
  )
}

export function ModulesTabs({ tabs, value, onChange }: ModulesTabsProps) {
  return (
    <div className="modern-segment modern-module-tabs" role="group" aria-label="模块视图">
      {tabs.map(tab => (
        <button
          key={tab.key}
          type="button"
          className={tab.key === value ? 'is-active' : ''}
          aria-pressed={tab.key === value}
          onClick={() => onChange(tab.key)}
        >
          {tab.label}{tab.count !== undefined ? <span>{tab.count}</span> : null}
        </button>
      ))}
    </div>
  )
}

export function ModuleCard({ module: mod, update, localBadge, busy, onOpen, onToggle }: ModuleCardProps) {
  const m = mod.manifest
  return (
    <article
      className={`modern-module-card${mod.enabled ? '' : ' is-disabled'}`}
      data-module-id={m.id}
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={event => {
        if (isOwnActivationKey(event)) {
          event.preventDefault()
          onOpen()
        }
      }}
    >
      <div className="modern-module-card-top">
        <span className="modern-module-icon" aria-hidden="true">{moduleIcon(m.category, m)}</span>
        <div className="modern-module-ident">
          <span className="modern-module-name">{m.name}</span>
          {localBadge && <span className="modern-tag" title={localBadge.title}>{localBadge.label}</span>}
          {update && <span className="modern-tag modern-tag-warn" title={`可更新到 v${update.latestVersion}`}>可更新</span>}
        </div>
        <Switch
          checked={mod.enabled}
          disabled={busy}
          label={mod.enabled ? `停用 ${m.name}` : `启用 ${m.name}`}
          onChange={onToggle}
        />
      </div>
      <p className="modern-module-desc">{m.description || '暂无说明。'}</p>
    </article>
  )
}

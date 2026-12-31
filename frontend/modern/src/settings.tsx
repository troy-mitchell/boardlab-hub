/** Modern settings: the section list on the left and BoardLab's section overrides as cards on the right. */
import {
  Button,
  Field,
  IconRefresh,
  KvList,
  Segmented,
  StatusDot,
  Switch,
  useBoardlabUpdate,
  useFrontends,
  useModuleSync,
  type BoardlabUpdateSectionProps,
  type FrontendRowProps,
  type FrontendSectionProps,
  type ModuleSyncSectionProps,
  type SettingsPageProps,
} from 'boardlab/ui'

const SECTIONS = [
  { id: 'modern-s-appearance', label: '外观' },
  { id: 'modern-s-version', label: '版本与更新' },
  { id: 'modern-s-sync', label: '模块源同步' },
]

export function FrontendRow({ frontend }: FrontendRowProps) {
  return (
    <div className="modern-setting-row" data-frontend-id={frontend.id}>
      <div className="modern-setting-row-main">
        <span className="modern-setting-row-name">{frontend.name}</span>
        <span className="modern-setting-row-sub">{frontend.builtin ? 'BoardLab 自带' : '由模块提供'}</span>
      </div>
      {frontend.current ? (
        <StatusDot tone="mine" label="正在使用" />
      ) : (
        <a className="modern-pill modern-pill-sm" href={frontend.href}>切换</a>
      )}
    </div>
  )
}

export function FrontendSection({ frontends }: FrontendSectionProps) {
  return (
    <section className="modern-card" id="modern-s-appearance" aria-labelledby="modern-h-appearance">
      <header className="modern-card-head">
        <div>
          <h2 id="modern-h-appearance">工作台外观</h2>
          <p>选择打开哪个工作台。切换只影响这次打开，不改变 boardd 的默认设置。</p>
        </div>
      </header>
      <div className="modern-settings-rows">
        {frontends.map(frontend => <FrontendRow key={frontend.id} frontend={frontend} />)}
      </div>
    </section>
  )
}

export function SettingsHeader() {
  return (
    <header className="modern-page-head">
      <div className="modern-page-title">
        <h1>设置</h1>
        <span>外观、版本更新与同步策略</span>
      </div>
    </header>
  )
}

export function BoardlabUpdateSection({ update }: BoardlabUpdateSectionProps) {
  const { info, busy, blockedReason } = update
  return (
    <section className="modern-card" id="modern-s-version" aria-labelledby="modern-h-version">
      <header className="modern-card-head">
        <div>
          <h2 id="modern-h-version">BoardLab 版本与更新</h2>
          <p>{update.channelHint}</p>
        </div>
        <Segmented
          label="更新通道"
          options={update.channelOptions}
          value={info.channel}
          onChange={update.setChannel}
        />
      </header>
      <KvList items={update.versionItems} />
      {info.updateAvailable && blockedReason && <div className="modern-note modern-note-warn">{blockedReason}</div>}
      <div className="modern-card-actions">
        {info.updateAvailable && (
          <>
            <Button
              variant="primary"
              disabled={busy || info.upgrading || Boolean(blockedReason)}
              title={blockedReason ?? undefined}
              onClick={update.upgrade}
            >
              {update.upgradeLabel}
            </Button>
            {info.ignored ? (
              <Button disabled={busy} onClick={update.restoreReminder}>恢复提醒</Button>
            ) : (
              <Button disabled={busy} onClick={update.ignore}>忽略此次更新</Button>
            )}
          </>
        )}
        {update.offerPreview && (
          <Button variant="primary" disabled={busy} onClick={() => update.setChannel('preview')}>
            切换到预览版 (main)
          </Button>
        )}
        <Button disabled={busy} onClick={update.check}>
          <IconRefresh size={14} />
          检查更新
        </Button>
      </div>
    </section>
  )
}

export function ModuleSyncSection({ sync }: ModuleSyncSectionProps) {
  const { busy: syncBusy, enabled, minutesValid } = sync
  return (
    <section className="modern-card" id="modern-s-sync" aria-labelledby="modern-h-sync">
      <form
        className="modern-settings-form"
        onSubmit={event => {
          event.preventDefault()
          sync.save()
        }}
      >
        <header className="modern-card-head">
          <div>
            <h2 id="modern-h-sync">模块源定时同步</h2>
            <p>后台按设定间隔自动同步所有已启用的模块源并检查更新。</p>
          </div>
          <Switch checked={enabled} disabled={syncBusy} label="启用模块源定时同步" onChange={sync.setEnabled} />
        </header>
        <Field label="同步间隔" htmlFor="modern-sync-minutes">
          <div className="modern-minutes-row">
            <input
              id="modern-sync-minutes"
              className="modern-input mono"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              aria-invalid={(enabled && !minutesValid) || undefined}
              autoComplete="off"
              disabled={syncBusy || !enabled}
              value={sync.minutesText}
              placeholder="10"
              onChange={event => sync.setMinutesText(event.target.value)}
            />
            <span className="modern-minutes-unit">分钟</span>
          </div>
          {enabled && !minutesValid && <span className="modern-error">请输入 1 到 43200 之间的整数分钟</span>}
        </Field>
        <KvList items={sync.statusItems} />
        <div className="modern-card-actions">
          <Button type="submit" variant="primary" disabled={!sync.canSave}>保存</Button>
          {sync.dirty && <Button disabled={syncBusy} onClick={sync.reset}>取消</Button>}
          <Button disabled={syncBusy} onClick={sync.syncNow}>
            <IconRefresh size={14} />
            立即同步
          </Button>
        </div>
      </form>
    </section>
  )
}

export function SettingsPage(_props: SettingsPageProps) {
  const frontends = useFrontends()
  const update = useBoardlabUpdate()
  const sync = useModuleSync()

  const jump = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="modern-settings-page">
      <SettingsHeader />
      <div className="modern-settings-layout">
        <nav className="modern-settings-nav" aria-label="设置分区">
          {SECTIONS.map(section => (
            <button key={section.id} type="button" onClick={() => jump(section.id)}>{section.label}</button>
          ))}
        </nav>

        <div className="modern-settings-main">
          {frontends && <FrontendSection frontends={frontends} />}
          <BoardlabUpdateSection update={update} />
          <ModuleSyncSection sync={sync} />
        </div>
      </div>
    </div>
  )
}

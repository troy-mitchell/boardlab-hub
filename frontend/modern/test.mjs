import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { boardArtwork } from './src/artwork.ts'
import { filterCounts, hostOf, isSearchShortcut, matchesQuery, noticesOf } from './src/model.ts'
import { elements, loadModern, textOf } from './test-harness.mjs'

const root = fileURLToPath(new URL('.', import.meta.url))
const source = path => readFileSync(join(root, path), 'utf8')
const manifest = JSON.parse(source('manifest.json'))
const bundle = () => source('ui/frontend.js')
const css = () => source('ui/frontend.css')

function filesUnder(dir) {
  const out = []
  for (const entry of readdirSync(join(root, dir))) {
    const rel = `${dir}/${entry}`
    if (statSync(join(root, rel)).isDirectory()) out.push(...filesUnder(rel))
    else out.push(rel)
  }
  return out
}

test('manifest declares a version 2 frontend with its entry and styles inside ui/', () => {
  assert.equal(manifest.id, 'modern-workbench')
  assert.equal(manifest.category, 'frontend')
  assert.equal(manifest.ui.frontend.version, 2)
  assert.equal(manifest.ui.frontend.entry, 'frontend.js')
  assert.deepEqual(manifest.ui.frontend.styles, ['frontend.css'])
  assert.ok(statSync(join(root, 'ui', manifest.ui.frontend.entry)).size > 0)
  for (const style of manifest.ui.frontend.styles) assert.ok(statSync(join(root, 'ui', style)).size > 0)
})

const OVERRIDES = [
  'Shell', 'BoardCard', 'BoardsPage', 'BoardSheet',
  'HistoryHeader', 'HistoryPage', 'HistoryDay', 'HistoryEntryRow',
  'ModulesHeader', 'ModulesActions', 'ModulesTabs', 'ModuleCard',
  'ScanHeader', 'BoardlabUpdateSection', 'ModuleSyncSection',
  'SettingsHeader', 'SettingsPage', 'FrontendSection', 'FrontendRow',
]

test('the bundle overrides only the frame and workbench pages this module styles, and stays small', () => {
  const code = bundle()
  assert.deepEqual([...code.matchAll(/components:\{([^}]*)\}/g)].map(match => match[1]).flatMap(body => body.split(',').map(part => part.split(':')[0])), OVERRIDES)
  // React and boardlab/ui come from the page; a bundle that carries them is a copy of the page.
  const imports = [...new Set([...code.matchAll(/from"([^"]+)"/g)].map(match => match[1]))].sort()
  for (const specifier of imports) assert.ok(['boardlab/ui', 'react', 'react/jsx-runtime'].includes(specifier), `unexpected import ${specifier}`)
  assert.ok(code.length < 45_000, `bundle is ${code.length} bytes`)
})

test('no SimpleUI source is copied into the module', () => {
  const files = filesUnder('src')
  assert.deepEqual(files.filter(file => file.endsWith('.ts') || file.endsWith('.tsx')), [
    'src/artwork.ts', 'src/board-sheet.tsx', 'src/boards.tsx', 'src/frontend.tsx', 'src/history.tsx', 'src/model.ts',
    'src/modules.tsx', 'src/scan.tsx', 'src/settings.tsx', 'src/shell.tsx',
  ])
  for (const file of files.filter(file => file.endsWith('.tsx'))) {
    const text = source(file)
    assert.doesNotMatch(text, /from ['"]\.\.\/(components|features|app)\//, `${file} must not copy page modules`)
  }
  assert.doesNotMatch(bundle(), /useShell must be used inside|boardlab:request-refresh|serviceWorker/)
})

test('the overrides use the version 2 hooks and parts', () => {
  assert.match(source('src/boards.tsx'), /useBoardsPage\(\)/)
  assert.match(source('src/boards.tsx'), /matchesBoardFilter\(/)
  // The filter buttons count the boards of the tab on screen.
  assert.match(source('src/boards.tsx'), /filterCounts\(cards, matchesBoardFilter\)/)
  assert.doesNotMatch(source('src/boards.tsx'), /state\.boards/)
  assert.match(source('src/board-sheet.tsx'), /useBoardSheet\(\{/)
  assert.match(source('src/board-sheet.tsx'), /BoardConsolePane/)
  assert.match(source('src/board-sheet.tsx'), /BoardSheetFrame/)
  assert.match(source('src/shell.tsx'), /TopBarStatus/)
  assert.match(source('src/shell.tsx'), /TopBarThemeSwitch/)
  assert.match(source('src/shell.tsx'), /TopBarUserMenu/)
  // Shell frames the page before boardd's state exists, so it must not call useShell.
  assert.doesNotMatch(source('src/shell.tsx'), /useShell\(/)
  assert.match(source('src/history.tsx'), /useHistoryPage\(\)/)
  assert.match(source('src/history.tsx'), /HISTORY_KIND_LABELS/)
  assert.match(source('src/history.tsx'), /page\.filters\.kind/)
  assert.match(source('src/history.tsx'), /page\.actorOptions/)
  assert.doesNotMatch(source('src/history.tsx'), /useState/, 'the kind lives in page.filters')
  assert.match(source('src/modules.tsx'), /Switch,/)
  assert.match(source('src/modules.tsx'), /isOwnActivationKey/)
  assert.doesNotMatch(source('src/modules.tsx'), /role="switch"/)
  assert.doesNotMatch(source('src/modules.tsx'), /useModulesPage/, 'BoardLab renders ModulesPage; Modern supplies its parts')
  assert.match(source('src/scan.tsx'), /<h1>扫描<\/h1>/)
  assert.doesNotMatch(source('src/scan.tsx'), /useScanPage/, 'BoardLab renders ScanPage; Modern only styles the head')
  assert.match(source('src/settings.tsx'), /useFrontends\(\)/)
  assert.match(source('src/settings.tsx'), /useBoardlabUpdate\(\)/)
  assert.match(source('src/settings.tsx'), /useModuleSync\(\)/)
  assert.match(source('src/settings.tsx'), /href=\{frontend\.href\}/)
  assert.doesNotMatch(source('src/settings.tsx'), /fetch\(|\/api\/frontends|POST/)
  // The pages never read the state object themselves; they go through BoardLab's hooks.
  for (const file of ['src/history.tsx', 'src/modules.tsx', 'src/scan.tsx', 'src/settings.tsx']) {
    assert.doesNotMatch(source(file), /state\.(boards|history|modules)/, `${file} must use the page hook`)
  }
})

test('a console or the log takes the full width of the sheet, without the side column', () => {
  const sheet = source('src/board-sheet.tsx')
  // Rendered only off the console tabs and 日志; hiding it with CSS would still lay it out.
  assert.match(sheet, /\{!sheet\.consoleMode && \(\s*<aside className="modern-sheet-side"/)
  assert.match(sheet, /sheet\.consoleMode \? 'modern-sheet modern-sheet-full' : 'modern-sheet'/)
  const styles = css()
  assert.match(styles, /\.modern-sheet-full \{\s*grid-template-columns: minmax\(0, 1fr\);\s*\}/)
  // On narrow screens .modern-sheet has height: auto for the stacked column; the console must still fill the sheet.
  const narrow = styles.slice(styles.indexOf('@media (max-width: 820px)'))
  assert.match(narrow, /\.modern-sheet\.modern-sheet-full \{\s*height: 100%;\s*\}/)
})

test('the style sheet sets BoardLab tokens and styles only its own modern- classes', () => {
  const sheet = css()
  assert.match(sheet, /:root,\s*\[data-theme="light"\]/)
  assert.match(sheet, /\[data-theme="dark"\]/)
  for (const token of ['--accent', '--board-art-start', '--board-art-problem-end', '--topbar-h']) {
    assert.match(sheet, new RegExp(`${token}:`), `sets ${token}`)
  }
  assert.doesNotMatch(sheet, /@font-face/)
  assert.doesNotMatch(sheet, /url\(/)
  const stripped = sheet.replace(/\/\*[\s\S]*?\*\//g, '')
  const selectors = [...stripped.matchAll(/([^{}]+)\{/g)].map(match => match[1].trim())
    .filter(selector => !selector.startsWith('@') && !/^\d+%$/.test(selector) && !/^from|^to$/.test(selector))
    .flatMap(selector => selector.split(',').map(part => part.trim()))
  for (const selector of selectors) {
    assert.ok(/^(?::root|\[data-theme="(?:light|dark)"\])$/.test(selector) || selector.includes('.modern-'), `unexpected selector ${selector}`)
  }
})

test('board artwork picks a picture for known boards and a generic one otherwise', () => {
  const asset = path => path.endsWith('/board-generic.svg')
  assert.match(boardArtwork('k3_com260', 'k3'), /\/board-carrier\.svg$/)
  assert.match(boardArtwork('k3_evb', 'k3'), /\/board-evb\.svg$/)
  assert.match(boardArtwork('musecard', 'k1'), /\/board-compute\.svg$/)
  assert.match(boardArtwork('bpi-f3', 'k1'), /\/board-compact\.svg$/)
  assert.ok(asset(boardArtwork(null)))
  assert.ok(asset(boardArtwork('unknown-board')))
})

// BoardLab's matchesBoardFilter, as boardsView.ts defines it; the page passes the real one in.
const matchesBoardFilter = (meta, filter) => filter === 'all' || (filter === 'attention' ? meta.tone === 'problem' : meta.tone === filter)
const board = (name, extra = {}) => ({ name, product: 'k3_evb', notes: null, lease: null, remote: null, ...extra })

test('the filter counts count the cards on screen, not every board', () => {
  const local = [{ meta: { tone: 'free' } }, { meta: { tone: 'mine' } }, { meta: { tone: 'problem' } }, { meta: { tone: 'busy' } }]
  assert.deepEqual(filterCounts(local, matchesBoardFilter), { all: 4, free: 1, mine: 1, attention: 1 })
  assert.deepEqual(filterCounts([{ meta: { tone: 'free' } }], matchesBoardFilter), { all: 1, free: 1, mine: 0, attention: 0 })
  assert.deepEqual(filterCounts([], matchesBoardFilter), { all: 0, free: 0, mine: 0, attention: 0 })
})

test('the search matches name, product, holder, purpose and peer, ignoring case and spaces around', () => {
  const leased = board('k3-pico-itx-slot2', { lease: { holder: 'agent:troy:claude/abac95e5', purpose: '调试主线内核' } })
  const remote = board('ext-s1', { remote: { peerLabel: 'Fake Lab', remoteBoard: 'pico-1' } })
  assert.ok(matchesQuery(leased, ''))
  assert.ok(matchesQuery(leased, '  PICO '))
  assert.ok(matchesQuery(leased, 'claude'))
  assert.ok(matchesQuery(leased, '主线'))
  assert.ok(matchesQuery(remote, 'fake lab'))
  assert.ok(!matchesQuery(leased, 'fake lab'))
  assert.equal(hostOf(remote), 'Fake Lab')
  assert.equal(hostOf(leased), '本机工作台')
})

test('`/` focuses the search only outside fields and dialogs and without modifiers', () => {
  const key = (target, extra = {}) => ({ key: '/', ctrlKey: false, metaKey: false, altKey: false, target, ...extra })
  assert.ok(isSearchShortcut(key({ tagName: 'BODY' }), false))
  assert.ok(isSearchShortcut(key({ tagName: 'DIV' }), false))
  assert.ok(!isSearchShortcut(key({ tagName: 'BODY' }), true))
  assert.ok(!isSearchShortcut(key({ tagName: 'INPUT' }), false))
  assert.ok(!isSearchShortcut(key({ tagName: 'TEXTAREA' }), false))
  assert.ok(!isSearchShortcut(key({ tagName: 'DIV', isContentEditable: true }), false))
  assert.ok(!isSearchShortcut(key({ tagName: 'BODY' }, { ctrlKey: true }), false))
  assert.ok(!isSearchShortcut(key({ tagName: 'BODY' }, { key: '?' }), false))
})

test('the notices come only from what the shell knows', () => {
  const nav = badge => [{ id: 'boards', badge: null }, { id: 'scan', badge }]
  assert.deepEqual(noticesOf({ connected: true, loaded: true, nav: nav(null) }), [])
  assert.deepEqual(noticesOf({ connected: false, loaded: false, nav: nav(null) }), [], 'no notice before the first load')
  assert.deepEqual(noticesOf({ connected: false, loaded: true, nav: nav(2) }).map(n => [n.id, n.section]), [['connection', undefined], ['proposals', 'scan']])
  assert.match(noticesOf({ connected: true, loaded: true, nav: nav(2) })[0].body, /有 2 项/)
})

test('the committed ui/ output matches the module assets', () => {
  const files = filesUnder('ui')
  assert.deepEqual(files.filter(file => file.endsWith('.svg')).map(file => file.split('/').pop()).sort(), [
    'board-carrier.svg', 'board-compact.svg', 'board-compute.svg', 'board-evb.svg', 'board-generic.svg',
  ])
  for (const svg of files.filter(file => file.endsWith('.svg'))) assert.match(source(svg), /^<svg /)
  const readme = source('README.md')
  assert.match(readme, /version 2/)
  assert.match(readme, /GNU General Public License v3\.0/)
  assert.doesNotMatch(readme, /PR #36/)
  assert.match(source('LICENSE'), /GNU GENERAL PUBLIC LICENSE/)
  assert.equal(JSON.parse(source('package.json')).license, 'GPL-3.0-only')
})

// The tests below call the committed bundle: React and boardlab/ui are replaced by small stand-ins.

test('the module switch is BoardLab\'s Switch and keys on the card do not fire from the switch', async () => {
  const modern = await loadModern()
  try {
    const { components, ui } = modern
    globalThis.__modernStubs = { moduleIcon: () => 'icon' }
    const opened = []
    const toggled = []
    const mod = { enabled: true, manifest: { id: 'demo', name: 'Demo', category: 'tools', description: '说明' } }
    const tree = components.ModuleCard({
      module: mod, update: null, localBadge: null, busy: false,
      onOpen: () => opened.push(true),
      onToggle: value => toggled.push(value),
    })
    const nodes = elements(tree)
    const switches = nodes.filter(node => node.type === ui.Switch)
    assert.equal(switches.length, 1, 'the card uses Switch from boardlab/ui')
    assert.equal(nodes.some(node => node.props?.role === 'switch'), false, 'no hand-made switch span')
    const control = switches[0].props
    assert.equal(control.checked, true)
    assert.equal(control.disabled, false)
    assert.equal(control.label, '停用 Demo')
    assert.equal(typeof control.onChange, 'function')
    control.onChange(!control.checked)
    assert.deepEqual(toggled, [false])

    const card = nodes.find(node => node.props?.role === 'button')
    assert.equal(typeof card.props.onKeyDown, 'function')
    const key = (name, target, currentTarget) => ({ key: name, target, currentTarget, prevented: false, preventDefault() { this.prevented = true } })
    const onCard = key('Enter', card, card)
    card.props.onKeyDown(onCard)
    assert.equal(onCard.prevented, true)
    assert.equal(opened.length, 1)
    card.props.onKeyDown(key(' ', card, card))
    assert.equal(opened.length, 2)
    // Enter and Space on the switch belong to the switch, not to opening the card.
    const fromSwitch = key('Enter', switches[0], card)
    card.props.onKeyDown(fromSwitch)
    assert.equal(fromSwitch.prevented, false)
    assert.equal(opened.length, 2)

    const busyTree = components.ModuleCard({
      module: mod, update: null, localBadge: null, busy: true,
      onOpen: () => {}, onToggle: () => {},
    })
    const busySwitch = elements(busyTree).find(node => node.type === ui.Switch)
    assert.equal(busySwitch.props.disabled, true)
  } finally {
    globalThis.__modernStubs = undefined
    modern.cleanup()
  }
})

test('history tabs and person filter drive page.filters and read the kind labels from BoardLab', async () => {
  const modern = await loadModern()
  try {
    const { components } = modern
    const calls = []
    const model = {
      loaded: true, loadError: null, retrying: false, retry: () => {},
      filters: { query: '', kind: '', board: '', actor: '', failed: false },
      setFilters: patch => calls.push(['filters', patch]),
      setQuery: query => calls.push(['query', query]),
      resetFilters: () => calls.push(['reset']),
      filterMenu: [], filterLabel: '筛选', activeFilters: [], filtering: false,
      boardOptions: ['k3-evb'],
      actorOptions: [['user:alice', 'Alice'], ['agent:bob', 'Bob']],
      entries: [], groups: [], isExpanded: () => false, toggleEntry: () => {},
      hasMore: false, loadingMore: false, loadMore: () => {},
    }
    globalThis.__modernStubs = { useHistoryPage: () => model }

    let nodes = elements(components.HistoryPage({}))
    const kindGroup = nodes.find(node => node.props?.['aria-label'] === '记录类型')
    const kindButtons = elements(kindGroup.props.children).filter(node => node.type === 'button')
    assert.deepEqual(kindButtons.map(button => textOf(button)), ['全部', '使用板子', '其他操作', '扫描'])
    assert.deepEqual(kindButtons.filter(button => button.props['aria-pressed']).map(textOf), ['全部'])
    kindButtons[2].props.onClick()
    assert.deepEqual(calls.pop(), ['filters', { kind: 'action' }])

    // The chosen kind is read from page.filters.kind.
    model.filters = { ...model.filters, kind: 'scan' }
    nodes = elements(components.HistoryPage({}))
    const pressed = elements(nodes.find(node => node.props?.['aria-label'] === '记录类型').props.children)
      .filter(node => node.type === 'button' && node.props['aria-pressed'])
    assert.deepEqual(pressed.map(button => textOf(button)), ['扫描'])

    model.filters = { ...model.filters, kind: '' }
    nodes = elements(components.HistoryPage({}))
    const actor = nodes.find(node => node.props?.['aria-label'] === '按人筛选')
    assert.ok(actor, 'history offers a filter by person')
    const options = elements(actor.props.children).filter(node => node.type === 'option')
    assert.deepEqual(options.map(option => [option.props.value, textOf(option)]), [['', '全部的人'], ['user:alice', 'Alice'], ['agent:bob', 'Bob']])
    actor.props.onChange({ target: { value: 'agent:bob' } })
    assert.deepEqual(calls.pop(), ['filters', { actor: 'agent:bob' }])

    model.activeFilters = ['扫描']
    nodes = elements(components.HistoryPage({}))
    const reset = nodes.find(node => node.type?.name === 'Button' && textOf(node) === '重置搜索和筛选')
    assert.ok(reset)
    reset.props.onClick()
    assert.deepEqual(calls.pop(), ['reset'])
  } finally {
    globalThis.__modernStubs = undefined
    modern.cleanup()
  }
})

test('a history row leaves the board and the person to the title, without a chip each', async () => {
  const modern = await loadModern()
  try {
    globalThis.__modernStubs = {}
    const tree = modern.components.HistoryEntryRow({
      entry: {
        id: '1', clock: '12:00', title: 'Alice 使用了 k3-evb', summary: '内存启动 1 次', errorSummary: '',
        rightLabel: '进行中', active: true, actorLabel: 'Alice', board: 'k3-evb',
      },
      expanded: false, onToggle: () => {},
    })
    const nodes = elements(tree)
    const classes = nodes.map(node => node.props?.className ?? '').join(' ')
    assert.doesNotMatch(classes, /modern-hist-board|modern-hist-actor/)
    assert.match(classes, /modern-hist-row is-active/)
    assert.ok(nodes.some(node => node.props?.className === 'modern-hist-title' && textOf(node) === 'Alice 使用了 k3-evb'))
  } finally {
    globalThis.__modernStubs = undefined
    modern.cleanup()
  }
})

test('settings frontends link to frontend.href without a request or a promise of remembering', async () => {
  const modern = await loadModern()
  try {
    let fetched = false
    globalThis.fetch = () => { fetched = true; throw new Error('no request expected') }
    globalThis.__modernStubs = {}
    const section = modern.components.FrontendSection({ frontends: [] })
    const text = textOf(section)
    assert.doesNotMatch(text, /记住/)
    assert.match(text, /切换只影响这次打开/)
    const row = modern.components.FrontendRow({
      frontend: { id: 'modern-workbench', name: 'Modern 工作台', builtin: false, current: false, href: '/?frontend=modern-workbench' },
    })
    const links = elements(row).filter(node => node.type === 'a')
    assert.equal(links.length, 1)
    assert.equal(links[0].props.href, '/?frontend=modern-workbench')
    assert.equal(links[0].props.onClick, undefined)
    assert.equal(textOf(links[0]), '切换')
    const current = modern.components.FrontendRow({
      frontend: { id: 'simple-ui', name: 'SimpleUI', builtin: true, current: true, href: '/' },
    })
    assert.equal(elements(current).some(node => node.type === 'a'), false)
    assert.equal(fetched, false)
  } finally {
    globalThis.__modernStubs = undefined
    modern.cleanup()
  }
})

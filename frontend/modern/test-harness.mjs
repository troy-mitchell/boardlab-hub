/** Loads the committed Modern bundle with tiny React and boardlab/ui stand-ins so the tests can call its components. */
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

const REACT = `
export function useState(initial) { return [typeof initial === 'function' ? initial() : initial, () => {}] }
export function useRef(value) { return { current: value } }
export function useEffect() {}
export function useLayoutEffect() {}
export function useCallback(fn) { return fn }
export function useMemo(fn) { return fn() }
export function useId() { return 'test-id' }
export function useContext() { return {} }
export function createContext() { return {} }
export default { useState, useRef, useEffect, useCallback, useMemo, useId }
`

const JSX_RUNTIME = `
export function jsx(type, props, key) { return { type, props: props ?? {}, key } }
export const jsxs = jsx
export const jsxDEV = jsx
export const Fragment = 'Fragment'
`

function boardlabStub(names) {
  const lines = [
    `export function defineFrontend(definition) { return definition }`,
    `export const HISTORY_KIND_LABELS = [['lease', '使用板子'], ['action', '其他操作'], ['scan', '扫描']]`,
    `export function isOwnActivationKey(event) { return event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ') }`,
    `export function Switch(props) { return { stub: 'Switch', props } }`,
  ]
  for (const name of names) {
    if (name === 'defineFrontend' || name === 'HISTORY_KIND_LABELS' || name === 'isOwnActivationKey' || name === 'Switch') continue
    lines.push(`export function ${name}(...args) { const stub = globalThis.__modernStubs?.[${JSON.stringify(name)}]; return typeof stub === 'function' ? stub(...args) : ${name.startsWith('use') ? 'undefined' : 'null'} }`)
  }
  return lines.join('\n') + '\n'
}

export async function loadModern() {
  const here = dirname(new URL(import.meta.url).pathname)
  const bundle = readFileSync(join(here, 'ui', 'frontend.js'), 'utf8')
  const names = new Set()
  for (const match of bundle.matchAll(/import\{([^}]*)\}from"boardlab\/ui"/g)) {
    for (const part of match[1].split(',')) names.add(part.split(/\s+as\s+/)[0].trim())
  }

  const dir = mkdtempSync(join(tmpdir(), 'modern-test-'))
  cpSync(join(here, 'ui', 'frontend.js'), join(dir, 'frontend.js'))

  const writePackage = (path, files) => {
    mkdirSync(path, { recursive: true })
    for (const [name, text] of Object.entries(files)) writeFileSync(join(path, name), text)
  }
  writePackage(join(dir, 'node_modules', 'react'), {
    'package.json': JSON.stringify({ name: 'react', type: 'module', exports: { '.': './index.js', './jsx-runtime': './jsx-runtime.js' } }),
    'index.js': REACT,
    'jsx-runtime.js': JSX_RUNTIME,
  })
  writePackage(join(dir, 'node_modules', 'boardlab'), {
    'package.json': JSON.stringify({ name: 'boardlab', type: 'module', exports: { './ui': './ui/index.js' } }),
  })
  writePackage(join(dir, 'node_modules', 'boardlab', 'ui'), {
    'index.js': boardlabStub([...names].sort()),
  })

  const [bundleModule, ui] = await Promise.all([
    import(pathToFileURL(join(dir, 'frontend.js')).href),
    import(pathToFileURL(join(dir, 'node_modules', 'boardlab', 'ui', 'index.js')).href),
  ])
  return {
    components: bundleModule.default.components,
    ui,
    cleanup: () => rmSync(dir, { recursive: true, force: true }),
  }
}

/** Every element of a component's returned tree, depth first. */
export function elements(node, out = []) {
  if (Array.isArray(node)) {
    for (const child of node) elements(child, out)
    return out
  }
  if (!node || typeof node !== 'object') return out
  if ('type' in node && 'props' in node) {
    out.push(node)
    elements(node.props?.children, out)
  }
  return out
}

export function textOf(node) {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (typeof node === 'object' && node.props) return textOf(node.props.children)
  return ''
}

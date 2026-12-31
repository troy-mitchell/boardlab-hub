# Modern

An optional BoardLab workbench frontend built on BoardLab's version 2 frontend interface. It overrides only what makes it Modern:

- `Shell`: navigation along the top, a notice drawer and the top bar controls, without the sidebar.
- `BoardCard`: a card with board artwork, host and state.
- `BoardsPage`: filters, search and three layouts (cards, hosts, list) laid out from `useBoardsPage()` and `matchesBoardFilter()`.
- `BoardSheet`: the board details with a side column on 概览 and 连接, laid out from `useBoardSheet()` and `BoardConsolePane`; a console or the log takes the full width of the sheet.
- `HistoryHeader`, `HistoryPage`, `HistoryDay`, `HistoryEntryRow`: pill kind/状态 filters, a board picker, search, and dense rows with an actor chip and expandable steps, from `useHistoryPage()`.
- `ModulesHeader`, `ModulesTabs`, `ModulesPage`, `ModuleCard`: the actions on the right, pill tabs and tiles with a Modern switch, from `useModulesPage()`; the installed/market/source lists, sheet and dialogs remain BoardLab's own parts.
- `ScanHeader`, `ScanPage`: the 发现 page frame around BoardLab's proposal, slot and result sections.
- `SettingsHeader`, `SettingsPage`, `FrontendSection`, `FrontendRow`: a section list on the left and cards for 工作台外观 (saving the choice with `POST /api/frontends` when boardd supports it), 版本与更新 and 模块源同步, from `useFrontends()`, `useBoardlabUpdate()` and `useModuleSync()`.

The board sheet's inner parts, dialogs, menus and the console stay BoardLab's own. The style sheet sets BoardLab's tokens and styles this module's own classes.

Install and enable the module, then open BoardLab with `?frontend=modern-workbench` or select Modern under 设置 → 工作台外观. It needs BoardLab with the version 2 frontend interface (`docs/frontend.md`), where `manifest.json` declares `ui.frontend.version: 2`, boardd lists it at `GET /api/frontends`, and the files under `ui/` are served from `/api/modules/<id>/ui/`.

## Build

Run `pnpm install --frozen-lockfile && pnpm run build` from this directory with Node.js 24. `ui/` holds the committed build output and assets. To typecheck, `pnpm run typecheck` uses the BoardLab `boardlab/ui` types pinned in `package.json`.

## License

Modern is part of boardlab-hub and is licensed under the GNU General Public License v3.0; see [LICENSE](LICENSE).

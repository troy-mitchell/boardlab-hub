/** Modern: a version 2 frontend that overrides the frame and the workbench pages with Modern's look. */
import { defineFrontend } from 'boardlab/ui'
import { BoardSheet } from './board-sheet.tsx'
import { BoardCard, BoardsPage } from './boards.tsx'
import { HistoryDay, HistoryEntryRow, HistoryHeader, HistoryPage } from './history.tsx'
import { ModuleCard, ModulesActions, ModulesHeader, ModulesTabs } from './modules.tsx'
import { ScanHeader } from './scan.tsx'
import { BoardlabUpdateSection, FrontendRow, FrontendSection, ModuleSyncSection, SettingsHeader, SettingsPage } from './settings.tsx'
import { Shell } from './shell.tsx'

export default defineFrontend({
  components: {
    Shell,
    BoardCard,
    BoardsPage,
    BoardSheet,
    HistoryHeader,
    HistoryPage,
    HistoryDay,
    HistoryEntryRow,
    ModulesHeader,
    ModulesActions,
    ModulesTabs,
    ModuleCard,
    ScanHeader,
    BoardlabUpdateSection,
    ModuleSyncSection,
    SettingsHeader,
    SettingsPage,
    FrontendSection,
    FrontendRow,
  },
})

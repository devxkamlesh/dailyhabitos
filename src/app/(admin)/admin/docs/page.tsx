'use client'

import { useState, useMemo } from 'react'
import { 
  FileText, 
  FolderOpen, 
  ChevronRight, 
  ChevronDown,
  Search,
  Book,
  RefreshCw,
  Home,
  Copy,
  Check,
  Database,
  Shield,
  Rocket,
  Server,
  Code,
  FileCode,
  Archive,
  Layout,
  List,
  X,
  Maximize2,
  Minimize2,
  Type,
  Minus,
  Plus
} from 'lucide-react'
import { MarkdownRenderer } from '@/components/admin/MarkdownRenderer'

const FOLDER_CONFIG: Record<string, { icon: React.ComponentType<{ className?: string }>, color: string, label: string }> = {
  '01-architecture': { icon: Layout, color: 'text-blue-400 bg-blue-400/10', label: 'Architecture' },
  '02-infrastructure': { icon: Server, color: 'text-green-400 bg-green-400/10', label: 'Infrastructure' },
  '03-apis': { icon: Code, color: 'text-purple-400 bg-purple-400/10', label: 'APIs' },
  '04-page-audits': { icon: FileCode, color: 'text-orange-400 bg-orange-400/10', label: 'Page Audits' },
  '05-security': { icon: Shield, color: 'text-red-400 bg-red-400/10', label: 'Security' },
  '06-launch': { icon: Rocket, color: 'text-yellow-400 bg-yellow-400/10', label: 'Launch' },
  'admin': { icon: Shield, color: 'text-pink-400 bg-pink-400/10', label: 'Admin' },
  'data-model': { icon: Database, color: 'text-cyan-400 bg-cyan-400/10', label: 'Data Model' },
  '_archive': { icon: Archive, color: 'text-gray-400 bg-gray-400/10', label: 'Archive' },
}

interface DocFolder {
  name: string
  path: string
  files: string[]
}

const DOC_STRUCTURE: DocFolder[] = [
  { name: '01-architecture', path: '01-architecture', files: ['analytics-system-design.md', 'backend.md', 'data-ownership.md', 'database-design-v2.md', 'database.md', 'final-website.md', 'system-boundaries.md', 'ui-design-system.md'] },
  { name: '02-infrastructure', path: '02-infrastructure', files: ['docker-compose.md', 'gcp-india-deployment.md', 'monitoring.md', 'notifications-system.md', 'oracle-cloud.md', 'push-notification-design.md', 'rate-limiting.md'] },
  { name: '03-apis', path: '03-apis', files: ['api-map.md', 'auth.md', 'habits.md', 'focus.md', 'rewards.md', 'shop.md', 'billing.md', 'social.md', 'admin.md', 'profile.md', 'notifications.md', 'achievements.md', 'calendar.md', 'streaks.md', 'levels.md', 'leaderboard.md'] },
  { name: '04-page-audits', path: '04-page-audits', files: ['dashboard.md', 'habits.md', 'focus.md', 'billing.md', 'shop.md', 'analytics.md', 'admin.md', 'profile.md', 'settings.md', 'friends.md', 'leaderboard.md', 'journal.md'] },
  { name: '05-security', path: '05-security', files: ['checklist.md', 'vulnerabilities.md', 'rls-policies.md', 'risk-register.md'] },
  { name: '06-launch', path: '06-launch', files: ['critical-paths.md', 'checklist.md', 'readiness.md', 'rollback.md'] },
  { name: 'admin', path: 'admin', files: ['overview.md'] },
  { name: 'data-model', path: 'data-model', files: ['README.md'] },
  { name: '_archive', path: '_archive', files: ['issue-report.md', 'README.md'] }
]

function extractHeadings(content: string): { level: number; text: string; id: string }[] {
  const headingRegex = /^(#{1,6})\s+(.+)$/gm
  const headings: { level: number; text: string; id: string }[] = []
  let match
  while ((match = headingRegex.exec(content)) !== null) {
    const level = match[1].length
    const text = match[2].trim()
    const id = text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')
    headings.push({ level, text, id })
  }
  return headings
}

export default function AdminDocsPage() {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['01-architecture']))
  const [selectedFile, setSelectedFile] = useState<string | null>(null)
  const [fileContent, setFileContent] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [copied, setCopied] = useState(false)
  const [showToc, setShowToc] = useState(true)
  const [fontSize, setFontSize] = useState(16)
  const [zenMode, setZenMode] = useState(false)

  const tableOfContents = useMemo(() => extractHeadings(fileContent), [fileContent])
  const totalFiles = DOC_STRUCTURE.reduce((acc, f) => acc + f.files.length, 0)

  const toggleFolder = (folder: string) => {
    const newExpanded = new Set(expandedFolders)
    if (newExpanded.has(folder)) newExpanded.delete(folder)
    else newExpanded.add(folder)
    setExpandedFolders(newExpanded)
  }

  const loadFile = async (fullPath: string) => {
    setSelectedFile(fullPath)
    setLoading(true)
    try {
      const response = await fetch(`/api/admin/docs?path=${encodeURIComponent(fullPath)}`)
      const data = await response.json()
      if (response.ok && data.content) {
        setFileContent(data.content)
      } else {
        setFileContent(`# Error\n\n\`${data.error || 'Failed to load'}\``)
      }
    } catch (err) {
      setFileContent(`# Error\n\n\`${err}\``)
    } finally {
      setLoading(false)
    }
  }

  const handleWikiNavigate = (wikiPath: string) => {
    // Handle wiki links like "01-architecture/system-boundaries.md" or "data-model/01-user-core/user.md"
    const cleanPath = wikiPath.replace(/^\//, '')
    loadFile(cleanPath)
    // Expand the root folder (first segment)
    const rootFolder = cleanPath.split('/')[0]
    if (rootFolder) setExpandedFolders(prev => new Set([...prev, rootFolder]))
  }

  const copyContent = async () => {
    await navigator.clipboard.writeText(fileContent)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const scrollToHeading = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const filteredFolders = DOC_STRUCTURE.filter(folder => {
    if (!searchQuery) return true
    const q = searchQuery.toLowerCase()
    return folder.name.includes(q) || folder.files.some(f => f.toLowerCase().includes(q))
  })

  const getFolderConfig = (name: string) => FOLDER_CONFIG[name] || { icon: Archive, color: 'text-gray-400 bg-gray-400/10', label: name }

  if (zenMode && selectedFile) {
    return (
      <div className="min-h-screen bg-background p-8">
        <div className="max-w-4xl mx-auto">
          <button onClick={() => setZenMode(false)} className="fixed top-4 right-4 p-2 rounded-xl bg-surface border border-border hover:bg-card-hover z-50">
            <Minimize2 className="h-5 w-5 text-foreground-muted" />
          </button>
          <div style={{ fontSize: `${fontSize}px` }}>
            <MarkdownRenderer content={fileContent} onNavigate={handleWikiNavigate} />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full -m-6">
      {/* Sidebar */}
      <div className="w-72 border-r border-border bg-card/30 flex flex-col">
        {/* Mini Header */}
        <div className="px-4 py-3 border-b border-border flex items-center gap-2">
          <Book className="h-4 w-4 text-primary" />
          <span className="font-medium text-foreground text-sm">Docs</span>
          <span className="text-xs text-foreground-muted">({totalFiles})</span>
        </div>

        {/* Search */}
        <div className="p-3 border-b border-border">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground-muted" />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-border bg-surface text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-1 focus:ring-primary/30"
            />
          </div>
        </div>

        {/* Index */}
        <div className="px-3 py-2">
          <button
            onClick={() => loadFile('00-index.md')}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all ${
              selectedFile === '00-index.md' ? 'bg-primary text-white' : 'text-foreground hover:bg-surface'
            }`}
          >
            <Home className="h-3.5 w-3.5" />
            Index
          </button>
        </div>

        {/* Folders */}
        <div className="flex-1 overflow-y-auto px-3 pb-3">
          {filteredFolders.map((folder) => {
            const config = getFolderConfig(folder.path)
            const Icon = config.icon
            const isExpanded = expandedFolders.has(folder.path)
            
            return (
              <div key={folder.path} className="mb-0.5">
                <button
                  onClick={() => toggleFolder(folder.path)}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm hover:bg-surface transition-all"
                >
                  {isExpanded ? <ChevronDown className="h-3.5 w-3.5 text-foreground-muted" /> : <ChevronRight className="h-3.5 w-3.5 text-foreground-muted" />}
                  <span className={`p-1 rounded ${config.color}`}>
                    {isExpanded ? <FolderOpen className="h-3 w-3" /> : <Icon className="h-3 w-3" />}
                  </span>
                  <span className="font-medium text-foreground text-xs">{config.label}</span>
                  <span className="text-[10px] text-foreground-muted ml-auto">{folder.files.length}</span>
                </button>

                {isExpanded && (
                  <div className="ml-4 mt-0.5 space-y-0.5 border-l border-border pl-2">
                    {folder.files.filter(f => !searchQuery || f.toLowerCase().includes(searchQuery.toLowerCase())).map((file) => {
                      const fullPath = `${folder.path}/${file}`
                      const isSelected = selectedFile === fullPath
                      return (
                        <button
                          key={file}
                          onClick={() => loadFile(fullPath)}
                          className={`w-full flex items-center gap-2 px-2 py-1 rounded text-xs transition-all ${
                            isSelected ? 'bg-primary/10 text-primary font-medium' : 'text-foreground-muted hover:text-foreground hover:bg-surface'
                          }`}
                        >
                          <FileText className="h-3 w-3 flex-shrink-0" />
                          <span className="truncate">{file.replace('.md', '')}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {selectedFile ? (
          <>
            {/* Toolbar */}
            <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-card/30">
              <div className="flex items-center gap-1.5 text-xs text-foreground-muted">
                <span>docs</span>
                {selectedFile.split('/').map((part, i, arr) => (
                  <span key={i} className="flex items-center gap-1.5">
                    <ChevronRight className="h-3 w-3" />
                    <span className={i === arr.length - 1 ? 'text-foreground font-medium' : ''}>{part.replace('.md', '')}</span>
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-1">
                <div className="flex items-center border border-border rounded-lg mr-2">
                  <button onClick={() => setFontSize(Math.max(12, fontSize - 2))} className="p-1.5 hover:bg-surface rounded-l-lg"><Minus className="h-3 w-3 text-foreground-muted" /></button>
                  <Type className="h-3 w-3 text-foreground-muted mx-1" />
                  <button onClick={() => setFontSize(Math.min(24, fontSize + 2))} className="p-1.5 hover:bg-surface rounded-r-lg"><Plus className="h-3 w-3 text-foreground-muted" /></button>
                </div>
                <button onClick={() => setShowToc(!showToc)} className={`p-1.5 rounded-lg ${showToc ? 'bg-primary/10 text-primary' : 'text-foreground-muted hover:bg-surface'}`}><List className="h-4 w-4" /></button>
                <button onClick={copyContent} className="p-1.5 rounded-lg text-foreground-muted hover:bg-surface">{copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}</button>
                <button onClick={() => loadFile(selectedFile)} className="p-1.5 rounded-lg text-foreground-muted hover:bg-surface"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /></button>
                <button onClick={() => setZenMode(true)} className="p-1.5 rounded-lg text-foreground-muted hover:bg-surface"><Maximize2 className="h-4 w-4" /></button>
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 flex overflow-hidden">
              <div className="flex-1 overflow-y-auto p-6">
                {loading ? (
                  <div className="flex items-center justify-center py-20"><RefreshCw className="h-6 w-6 animate-spin text-primary" /></div>
                ) : (
                  <div className="max-w-4xl mx-auto" style={{ fontSize: `${fontSize}px` }}>
                    <MarkdownRenderer content={fileContent} onNavigate={handleWikiNavigate} />
                  </div>
                )}
              </div>

              {/* TOC */}
              {showToc && tableOfContents.length > 0 && (
                <div className="w-56 border-l border-border bg-card/30 overflow-y-auto">
                  <div className="p-3 border-b border-border flex items-center justify-between">
                    <span className="text-xs font-medium text-foreground">On this page</span>
                    <button onClick={() => setShowToc(false)} className="p-1 rounded hover:bg-surface"><X className="h-3 w-3 text-foreground-muted" /></button>
                  </div>
                  <nav className="p-3">
                    <ul className="space-y-0.5">
                      {tableOfContents.map((h, i) => (
                        <li key={i}>
                          <button
                            onClick={() => scrollToHeading(h.id)}
                            className={`w-full text-left px-2 py-1 rounded text-xs transition-colors hover:bg-surface truncate ${
                              h.level === 1 ? 'font-semibold text-foreground' :
                              h.level === 2 ? 'font-medium text-foreground/90 pl-3' :
                              'text-foreground-muted pl-5'
                            }`}
                          >
                            {h.text}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </nav>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-6">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-500/10 to-purple-500/10 mb-4">
              <Book className="h-12 w-12 text-indigo-400" />
            </div>
            <h2 className="text-xl font-semibold text-foreground mb-1">Documentation</h2>
            <p className="text-foreground-muted text-sm mb-6">Select a file to view</p>
            
            <div className="grid grid-cols-3 gap-3 max-w-lg">
              {DOC_STRUCTURE.slice(0, 6).map((folder) => {
                const config = getFolderConfig(folder.path)
                const Icon = config.icon
                return (
                  <button
                    key={folder.path}
                    onClick={() => { setExpandedFolders(new Set([folder.path])); if (folder.files[0]) loadFile(`${folder.path}/${folder.files[0]}`) }}
                    className="flex flex-col items-center gap-2 p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-all group"
                  >
                    <span className={`p-2 rounded-lg ${config.color} group-hover:scale-110 transition-transform`}><Icon className="h-5 w-5" /></span>
                    <span className="text-xs font-medium text-foreground">{config.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

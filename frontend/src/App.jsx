import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  ChevronRight,
  ChevronUp,
  House,
  Download,
  RotateCcw,
  Trash2,
  AtSign,
  Clock,
  FileText,
  Paperclip,
  Sparkles,
  Star,
  UserRound,
  ChevronsUpDown,
  BadgeCheck,
  Bell,
  CircleCheck,
  Languages,
  LayoutGrid,
  SlidersHorizontal,
  TriangleAlert,
  EllipsisVertical,
  ExternalLink,
  Eye,
  EyeOff,
  FolderOpen,
  GraduationCap,
  History,
  Loader2,
  LogOut,
  Menu,
  MessageSquareText,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react'
import Finding from './components/Finding.jsx'
import ReadingRoom, { ReadingRoomSkeleton } from './components/ReadingRoom.jsx'
import LangSwitch from './components/LangSwitch.jsx'
import Wordmark from './components/Wordmark.jsx'
import LearnPage from './components/learn/LearnPage.jsx'
import { AboutPage, Badge, GetToKnowPage, PublicNav, TechStrip } from './components/public/PublicPages.jsx'
import { CountUp, RevealObserver } from './lib/motion.jsx'
import { learnText } from './content/lessons.js'
import { policyContent, policyList } from './content/policies.js'
import { useI18n } from './i18n/context.js'
import { formatDay, formatTime, highlightKeywords } from './lib/text.jsx'
import { useHashPage } from './lib/useHashPage.js'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

const inputClass =
  'w-full rounded-xl border border-[#e5e5e5] bg-white px-4 py-3 text-base text-[#1a1a1a] transition-colors placeholder:text-[#888] focus:border-[#2f6df6] focus:outline-none'
/* on paper */
const primaryButton =
  'inline-flex h-[46px] items-center justify-center gap-2 rounded-full bg-[#2f6df6] px-5 text-base text-white transition-colors hover:bg-[#2158d6] disabled:bg-[#e5e5e5] disabled:text-[#888]'
const textButton =
  'inline-flex min-h-8 items-center gap-1.5 text-sm text-[#2f6df6] transition-colors hover:underline disabled:opacity-50'
const monoLabel = 'font-mono text-xs uppercase tracking-widest text-faint'
/* on night */
const textButtonNight =
  'inline-flex min-h-8 items-center gap-1.5 text-sm text-[#2f6df6] transition-colors hover:underline disabled:opacity-50'

const navGroups = [
  ['shell.menu', ['ask', 'documents', 'history']],
  ['shell.general', ['policies', 'learn', 'settings']],
]
const navIcons = {
  ask: MessageSquareText,
  documents: FolderOpen,
  history: History,
  policies: ShieldCheck,
  learn: GraduationCap,
  settings: Settings,
}

function formatSize(bytes) {
  if (!bytes) return ''
  return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

const homeCard = 'rounded-[20px] border border-[#ececec] bg-white p-5'
const rowIcon = 'grid size-9 place-items-center rounded-lg text-[#555] transition-colors hover:bg-[#f1f3f5] hover:text-[#1a1a1a]'
const HIST_PAGE = 10
const chip = 'inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-sm'


function buildSample(t) {
  return {
    id: 'sample',
    provider: 'openai',
    question: t('sample.question'),
    answer: t('sample.answer'),
    citations: [
      { document_id: 0, document_title: 'Pekeliling Perkhidmatan 04/2025', page: 3, chunk_index: 0, chunk: t('sample.chunk1') },
      { document_id: 0, document_title: 'Pekeliling Perkhidmatan 04/2025', page: 4, chunk_index: 1, chunk: t('sample.chunk2') },
    ],
  }
}

/*
  Parse a JSON body. PHP's dev server on Windows can print an HTML "Notice" before the JSON
  (file_put_contents ... errno=22), so fall back to the JSON that starts at the first { or [.
*/
function parseJson(text) {
  try {
    return JSON.parse(text)
  } catch {
    const start = text.search(/[{[]/)
    if (start < 0) return null
    try {
      return JSON.parse(text.slice(start))
    } catch {
      return null
    }
  }
}

const statusMeta = {
  ready: { key: 'status.ready', glyph: '●', tone: 'text-ok' },
  processing: { key: 'status.processing', glyph: '◌', tone: 'text-warn' },
  needs_review: { key: 'status.needs_review', glyph: '▲', tone: 'text-warn' },
  failed: { key: 'status.failed', glyph: '✕', tone: 'text-stamp-deep' },
}

/* File glyphs drawn like the reference: a solid PDF tile, or a page with a coloured badge. */
function FileGlyph({ document, small = false }) {
  const name = (document.original_name || '').toLowerCase()
  const isPdf = document.mime_type === 'application/pdf' || name.endsWith('.pdf')
  if (isPdf) {
    return (
      <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-[6px] bg-[#e5252a] font-bold tracking-tight text-white ${small ? 'size-6 text-[9px]' : 'size-10 text-base'}`}>
        PDF
      </span>
    )
  }
  const word = name.endsWith('.docx') || name.endsWith('.doc')
  return (
    <span aria-hidden="true" className={`relative block shrink-0 ${small ? 'h-7 w-6' : 'h-11 w-10'}`}>
      <svg viewBox="0 0 40 44" className="absolute inset-0 size-full" fill="none">
        <path d="M8 1.5h17l9.5 9.5v30A1.5 1.5 0 0 1 33 42.5H8A1.5 1.5 0 0 1 6.5 41V3A1.5 1.5 0 0 1 8 1.5Z" fill="#fff" stroke="#b9b9b9" />
        <path d="M25 1.5V11h9.5" stroke="#b9b9b9" />
        <path d="M21 20h9M21 25h9M21 30h9M21 35h9" stroke="#d4d4d4" strokeWidth="1.6" />
      </svg>
      <span className={`absolute left-0 grid place-items-center rounded-[3px] font-bold text-white ${small ? 'bottom-1 size-3 text-[8px]' : 'bottom-[7px] size-[19px] text-[12px]'} ${word ? 'bg-[#1f5fcc]' : 'bg-[#6b7280]'}`}>
        {word ? 'W' : 'T'}
      </span>
    </span>
  )
}

const avatarTones = ['bg-[#f59f00]', 'bg-[#2f6df6]', 'bg-[#e8590c]', 'bg-[#2f9e44]', 'bg-[#7048e8]', 'bg-[#495057]']
function fileTypeLabel(document) {
  const name = (document.original_name || '').toLowerCase()
  if (document.mime_type === 'application/pdf' || name.endsWith('.pdf')) return 'PDF'
  if (name.endsWith('.docx') || name.endsWith('.doc')) return 'Word'
  return 'Text'
}

function avatarTone(name = '') {
  let sum = 0
  for (const char of name) sum += char.charCodeAt(0)
  return avatarTones[sum % avatarTones.length]
}

function App() {
  const { t, lang, setLang } = useI18n()
  const locale = lang === 'ms' ? 'ms-MY' : 'en-GB'
  const formatDate = (value) => new Date(value).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })
  /* "2 hours ago", "yesterday", then a date after a week. */
  const relativeTime = (value) => {
    const seconds = (new Date(value).getTime() - Date.now()) / 1000
    if (Number.isNaN(seconds)) return ''
    const rtf = new Intl.RelativeTimeFormat(lang === 'ms' ? 'ms' : 'en', { numeric: 'auto' })
    const abs = Math.abs(seconds)
    if (abs < 60) return rtf.format(0, 'second')
    if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute')
    if (abs < 86400) return rtf.format(Math.round(seconds / 3600), 'hour')
    if (abs < 604800) return rtf.format(Math.round(seconds / 86400), 'day')
    return formatDate(value)
  }
  const publicPage = useHashPage()
  const [token, setToken] = useState(() => localStorage.getItem('asal_token') || '')
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('asal_user') || 'null'))
  const [documents, setDocuments] = useState([])
  const [chats, setChats] = useState([])
  const [booting, setBooting] = useState(Boolean(localStorage.getItem('asal_token')))
  const [selectedIds, setSelectedIds] = useState([])
  const [scopeOpen, setScopeOpen] = useState(false)
  const [question, setQuestion] = useState('')
  // The seeded demo admin is pre-filled in local development only; production has no such account.
  const [auth, setAuth] = useState(() =>
    import.meta.env.DEV ? { email: 'admin@asal.test', password: 'password' } : { email: '', password: '' },
  )
  const [showLogin, setShowLogin] = useState(false)
  // Public demo: the backend says so (GET /config); sign-in offers a guest button and uploads are read-only.
  const [demo, setDemo] = useState(false)
  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [signup, setSignup] = useState({ name: '', organisation: '' })
  const [workspace, setWorkspace] = useState(null) // { organisation, usage }
  const [members, setMembers] = useState([])
  const [newMember, setNewMember] = useState({ name: '', email: '', password: '' })
  const [walkthroughFormat, setWalkthroughFormat] = useState('webm')
  const [uploadTitle, setUploadTitle] = useState('')
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState('')
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState('')
  const [source, setSource] = useState(null)
  const [sourceFileUrl, setSourceFileUrl] = useState('')
  const [activeView, setActiveView] = useState('ask')
  const [documentFilter, setDocumentFilter] = useState('all')
  const [showPassword, setShowPassword] = useState(false)
  const [policyKey, setPolicyKey] = useState('privacy')
  const [policyChecks, setPolicyChecks] = useState({})
  const [confirmId, setConfirmId] = useState(null)
  const [freshId, setFreshId] = useState(null)
  const [openChatId, setOpenChatId] = useState(null)
  const [docQuery, setDocQuery] = useState('')
  const [menuId, setMenuId] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [sortOpen, setSortOpen] = useState(false)
  const [docSort, setDocSort] = useState('newest')
  const [answerId, setAnswerId] = useState(null)
  const [pendingQuestion, setPendingQuestion] = useState('')
  const [toolsOpen, setToolsOpen] = useState(false)
  const [sourceQuery, setSourceQuery] = useState('')
  const [sourceType, setSourceType] = useState('all')
  const [memberQuery, setMemberQuery] = useState('')
  const [memberOpen, setMemberOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [histQuery, setHistQuery] = useState('')
  const [histRange, setHistRange] = useState('all')
  const [histSort, setHistSort] = useState({ key: 'asked', dir: 'desc' })
  const [histPage, setHistPage] = useState(0)
  const [histSelected, setHistSelected] = useState([])
  const [histConfirm, setHistConfirm] = useState(false)
  const [histRowConfirm, setHistRowConfirm] = useState(null)
  const [profileOpen, setProfileOpen] = useState(false)
  const [profileForm, setProfileForm] = useState({ name: '', email: '', current_password: '', password: '', password_confirmation: '' })
  const [profileError, setProfileError] = useState('')
  const [profileNotice, setProfileNotice] = useState('')
  const sourceOpener = useRef(null)
  const closeSourceRef = useRef(null)

  const readyDocuments = useMemo(() => documents.filter((document) => document.status === 'ready'), [documents])
  const needsAttention = useMemo(
    // Not ready yet, or ready but waiting for an admin to approve it.
    () => documents.filter((document) => document.status !== 'ready' || !document.is_approved),
    [documents],
  )
  // Only approved, ready documents can be asked about; a member's upload is held until approved.
  const askableDocuments = useMemo(
    () => documents.filter((document) => document.status === 'ready' && document.is_approved),
    [documents],
  )
  const filteredDocuments = useMemo(() => {
    let list = documents
    if (documentFilter === 'ready') list = readyDocuments
    if (documentFilter === 'approved') list = documents.filter((document) => document.is_approved)
    if (documentFilter === 'attention') list = needsAttention
    const needle = docQuery.trim().toLowerCase()
    if (!needle) return list
    return list.filter((document) => `${document.title} ${document.original_name}`.toLowerCase().includes(needle))
  }, [documentFilter, documents, readyDocuments, needsAttention, docQuery])

  const sortedDocuments = useMemo(() => {
    const list = [...filteredDocuments]
    if (docSort === 'name') return list.sort((a, b) => a.title.localeCompare(b.title))
    const time = (d) => new Date(d.created_at).getTime() || 0
    return list.sort((a, b) => (docSort === 'oldest' ? time(a) - time(b) : time(b) - time(a)))
  }, [filteredDocuments, docSort])

  const histRows = useMemo(() => {
    const needle = histQuery.trim().toLowerCase()
    const start = new Date()
    start.setHours(0, 0, 0, 0)
    const weekAgo = start.getTime() - 6 * 86400000
    const rows = chats.filter((chat) => {
      const time = new Date(chat.created_at).getTime()
      if (histRange === 'today' && time < start.getTime()) return false
      if (histRange === 'week' && time < weekAgo) return false
      if (histRange === 'older' && time >= weekAgo) return false
      if (!needle) return true
      const haystack = [chat.question, chat.answer, ...(chat.citations || []).map((citation) => citation.document_title)].join(' ').toLowerCase()
      return haystack.includes(needle)
    })
    const value = (chat) =>
      histSort.key === 'question' ? chat.question.toLowerCase() : histSort.key === 'sources' ? (chat.citations || []).length : new Date(chat.created_at).getTime()
    return rows.sort((a, b) => {
      const x = value(a)
      const y = value(b)
      const order = x < y ? -1 : x > y ? 1 : 0
      return histSort.dir === 'asc' ? order : -order
    })
  }, [chats, histQuery, histRange, histSort])
  const histPages = Math.max(1, Math.ceil(histRows.length / HIST_PAGE))
  const histPageSafe = Math.min(histPage, histPages - 1)
  const histPageRows = histRows.slice(histPageSafe * HIST_PAGE, (histPageSafe + 1) * HIST_PAGE)

  const api = useCallback(
    async (path, options = {}) => {
      const headers = {
        Accept: 'application/json',
        ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      }

      let response
      try {
        response = await fetch(`${API_URL}${path}`, { ...options, headers })
      } catch {
        throw new Error(t('err.network'))
      }

      const payload = response.status === 204 ? null : parseJson(await response.text().catch(() => ''))

      if (response.status === 401 && token) {
        localStorage.removeItem('asal_token')
        localStorage.removeItem('asal_user')
        setToken('')
        setUser(null)
        setDocuments([])
        setChats([])
        setSelectedIds([])
        throw new Error(t('err.session'))
      }

      if (payload?.code === 'demo_read_only') throw new Error(t('err.demo'))
      if (!response.ok) throw new Error(payload?.message || t('err.request'))

      return payload
    },
    [token, t],
  )

  useEffect(() => {
    if (!token) return undefined

    let cancelled = false

    async function loadData() {
      try {
        const [documentPayload, chatPayload, workspacePayload] = await Promise.all([
          api('/documents'),
          api('/chats'),
          api('/organisation'),
        ])
        const memberPayload = JSON.parse(localStorage.getItem('asal_user') || 'null')?.role === 'admin' ? await api('/members') : null

        if (!cancelled) {
          setDocuments(documentPayload.documents)
          setChats(chatPayload.chats)
          setWorkspace(workspacePayload)
          setMembers(memberPayload?.members || [])
        }
      } catch (exception) {
        if (!cancelled) setError({ message: exception.message })
      } finally {
        if (!cancelled) setBooting(false)
      }
    }

    loadData()

    return () => {
      cancelled = true
    }
  }, [api, token])

  useEffect(() => {
    if (!source) return undefined

    closeSourceRef.current?.focus()

    function onKeyDown(event) {
      if (event.key === 'Escape') closeSource()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source])

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(''), 4500)
    return () => clearTimeout(timer)
  }, [toast])

  /* Menus close on a click outside them or on Escape. Each menu's wrapper carries data-popover. */
  useEffect(() => {
    if (!userMenuOpen && menuId === null && !sortOpen) return undefined
    function onPointerDown(event) {
      const host = event.target.closest?.('[data-popover]')?.dataset.popover
      if (host !== 'user') setUserMenuOpen(false)
      if (host !== 'sort') setSortOpen(false)
      if (host !== `card-${menuId}`) setMenuId(null)
    }
    function onKeyDown(event) {
      if (event.key !== 'Escape') return
      setUserMenuOpen(false)
      setSortOpen(false)
      setMenuId(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [userMenuOpen, menuId, sortOpen])

  function fail(exception, retry) {
    setError({ message: exception.message, retry })
  }

  async function login(event, asGuest = false) {
    event?.preventDefault?.()
    setLoading('login')
    setError(null)

    try {
      const payload =
        asGuest
          ? await api('/auth/demo', { method: 'POST' })
          : mode === 'signup'
          ? await api('/register', { method: 'POST', body: JSON.stringify({ ...auth, ...signup }) })
          : await api('/login', { method: 'POST', body: JSON.stringify(auth) })
      if (!payload?.token) throw new Error(t('err.request'))
      localStorage.setItem('asal_token', payload.token)
      localStorage.setItem('asal_user', JSON.stringify(payload.user))
      setBooting(true)
      setToken(payload.token)
      setUser(payload.user)
      // One sign-in, and everyone starts on Ask (Home). Admins see waiting approvals there as the top priority.
      setActiveView('ask')
      setShowLogin(false)
    } catch (exception) {
      fail(exception)
    } finally {
      setLoading('')
    }
  }

  useEffect(() => {
    fetch(`${API_URL}/config`, { headers: { Accept: 'application/json' } })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => setDemo(Boolean(payload?.demo)))
      .catch(() => null)
  }, [])

  /* Admin: add the five sample circulars to this workspace (nothing is added automatically in production). */
  async function addSampleData() {
    setLoading('sample')
    setError(null)
    setNotice('')

    try {
      const result = await api('/sample-data', { method: 'POST' })
      if (result.added > 0) {
        const payload = await api('/documents')
        setDocuments(payload.documents)
        setWorkspace((current) => (current ? { ...current, usage: result.usage } : current))
      }
      setNotice(result.added > 0 ? t('lib.sampleDone', { n: result.added }) : t('lib.sampleNone'))
    } catch (exception) {
      fail(exception, addSampleData)
    } finally {
      setLoading('')
    }
  }

  async function refreshWorkspace() {
    const [workspacePayload, memberPayload] = await Promise.all([api('/organisation'), api('/members')])
    setWorkspace(workspacePayload)
    setMembers(memberPayload.members)
  }

  async function addMember(event) {
    event.preventDefault()
    setLoading('member')
    setError(null)

    try {
      await api('/members', { method: 'POST', body: JSON.stringify(newMember) })
      const added = newMember.name
      setNewMember({ name: '', email: '', password: '' })
      await refreshWorkspace()
      setMemberOpen(false)
      setToast(t('team.added', { name: added }))
    } catch (exception) {
      fail(exception)
    } finally {
      setLoading('')
    }
  }

  function togglePolicyAction(key, index) {
    const id = `${key}-${index}`
    setPolicyChecks((current) => ({ ...current, [id]: !current[id] }))
  }

  async function logout() {
    if (token) await api('/logout', { method: 'POST' }).catch(() => null)

    localStorage.removeItem('asal_token')
    localStorage.removeItem('asal_user')
    setToken('')
    setUser(null)
    setUserMenuOpen(false)
    setMenuId(null)
    setSortOpen(false)
    setDocuments([])
    setChats([])
    setWorkspace(null)
    setMembers([])
    setActiveView('ask')
  }

  async function uploadDocument(event) {
    event.preventDefault()
    if (!file) return

    const formElement = event.currentTarget
    setLoading('upload')
    setError(null)

    const form = new FormData()
    form.append('document', file)
    if (uploadTitle) form.append('title', uploadTitle)

    try {
      const payload = await api('/documents', { method: 'POST', body: form })
      setDocuments((current) => [payload.document, ...current])
      api('/organisation').then(setWorkspace).catch(() => null)
      setUploadTitle('')
      setFile(null)
      formElement.reset()
      setUploadOpen(false)
    } catch (exception) {
      fail(exception)
    } finally {
      setLoading('')
    }
  }

  async function updateDocument(document, request, key) {
    setLoading(`${key}-${document.id}`)
    setError(null)

    try {
      const payload = await api(...request)
      setDocuments((current) => current.map((item) => (item.id === document.id ? payload.document : item)))
    } catch (exception) {
      fail(exception, () => updateDocument(document, request, key))
    } finally {
      setLoading('')
    }
  }

  function toggleApproval(document) {
    return updateDocument(
      document,
      [`/documents/${document.id}/approval`, { method: 'PATCH', body: JSON.stringify({ is_approved: !document.is_approved }) }],
      'approval',
    )
  }

  function requestApproval(document) {
    return updateDocument(document, [`/documents/${document.id}/request-approval`, { method: 'POST' }], 'request')
  }

  function reprocessDocument(document) {
    return updateDocument(document, [`/documents/${document.id}/reprocess`, { method: 'POST' }], 'reprocess')
  }

  async function deleteDocument(document) {
    setLoading(`delete-${document.id}`)
    setError(null)

    try {
      await api(`/documents/${document.id}`, { method: 'DELETE' })
      setDocuments((current) => current.filter((item) => item.id !== document.id))
      setSelectedIds((current) => current.filter((id) => id !== document.id))
      setConfirmId(null)
    } catch (exception) {
      fail(exception, () => deleteDocument(document))
    } finally {
      setLoading('')
    }
  }

  async function viewSource(citation, asked = '') {
    sourceOpener.current = window.document.activeElement
    setLoading(`source-${citation.document_id}`)
    setError(null)

    try {
      const [payload, fileResponse] = await Promise.all([
        api(`/documents/${citation.document_id}`),
        fetch(`${API_URL}/documents/${citation.document_id}/file`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ])

      if (!fileResponse.ok) throw new Error(t('err.original'))

      if (sourceFileUrl) URL.revokeObjectURL(sourceFileUrl)
      setSourceFileUrl(URL.createObjectURL(await fileResponse.blob()))
      setSource({ citation, document: payload.document, question: asked })
    } catch (exception) {
      fail(exception)
    } finally {
      setLoading('')
    }
  }

  function previewDocument(document) {
    return viewSource({
      document_id: document.id,
      document_title: document.title,
      chunk: document.summary || t('lib.preview.chunk'),
      chunk_index: 0,
      page: document.mime_type === 'application/pdf' ? 1 : null,
    })
  }

  function openOriginal() {
    if (!source) return
    window.open(`${sourceFileUrl}${source.citation.page ? `#page=${source.citation.page}` : ''}`, '_blank')
  }

  function closeSource() {
    if (sourceFileUrl) URL.revokeObjectURL(sourceFileUrl)
    setSourceFileUrl('')
    setSource(null)
    sourceOpener.current?.focus?.()
  }

  async function askQuestion(event, override) {
    event?.preventDefault?.()
    const text = typeof override === 'string' ? override : question
    if (!text.trim() || loading === 'ask') return

    setLoading('ask')
    setError(null)
    setPendingQuestion(text)
    setScopeOpen(false)

    try {
      const payload = await api('/questions', {
        method: 'POST',
        body: JSON.stringify({ question: text, document_ids: selectedIds.length ? selectedIds : undefined }),
      })
      setChats((current) => [payload.chat, ...current])
      setFreshId(payload.chat.id)
      setAnswerId(payload.chat.id)
      setQuestion('')
    } catch (exception) {
      if (/select one document/i.test(exception.message)) setScopeOpen(true)
      fail(exception, askQuestion)
    } finally {
      setLoading('')
    }
  }

  /* "Did you mean": swap the misspelt word for the suggestion and ask again. */
  function askWithCorrection(chat, term, suggestion) {
    const corrected = chat.question.replace(new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), suggestion)
    setQuestion(corrected)
    askQuestion(null, corrected)
  }

  function toggleSelected(id) {
    setSelectedIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]))
  }

  function applyStarter(text, ids = []) {
    setQuestion(text)
    setSelectedIds(ids)
    setError(null)
    document.getElementById('question')?.focus()
  }

  async function deleteChats(ids) {
    setLoading('hist-delete')
    setError(null)
    try {
      await api('/chats', { method: 'DELETE', body: JSON.stringify({ ids }) })
      setChats((current) => current.filter((chat) => !ids.includes(chat.id)))
      setHistSelected((current) => current.filter((id) => !ids.includes(id)))
      setHistConfirm(false)
      setHistRowConfirm(null)
      if (ids.includes(answerId)) setAnswerId(null)
      if (ids.includes(openChatId)) setOpenChatId(null)
    } catch (exception) {
      fail(exception, () => deleteChats(ids))
    } finally {
      setLoading('')
    }
  }

  /* Download the rows in view as CSV, for audit or reporting. */
  function exportHistory(rows) {
    const cell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`
    const lines = [
      ['asked_at', 'question', 'answer', 'answer_type', 'sources', 'documents'].join(','),
      ...rows.map((chat) =>
        [
          chat.created_at,
          chat.question,
          chat.answer,
          chat.provider === 'openai' ? 'ai' : 'extracted',
          (chat.citations || []).length,
          [...new Set((chat.citations || []).map((citation) => citation.document_title))].join('; '),
        ]
          .map(cell)
          .join(','),
      ),
    ]
    const url = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `asal-history-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  function openProfile() {
    setProfileForm({ name: user?.name || '', email: user?.email || '', current_password: '', password: '', password_confirmation: '' })
    setProfileError('')
    setProfileNotice('')
    setUserMenuOpen(false)
    setSidebarOpen(false)
    setProfileOpen(true)
  }

  async function saveProfile(event) {
    event.preventDefault()
    setLoading('profile')
    setProfileError('')
    setProfileNotice('')

    const body = { name: profileForm.name, email: profileForm.email }
    if (profileForm.password) Object.assign(body, {
      password: profileForm.password,
      password_confirmation: profileForm.password_confirmation,
      current_password: profileForm.current_password,
    })

    try {
      const payload = await api('/me', { method: 'PATCH', body: JSON.stringify(body) })
      setUser(payload.user)
      localStorage.setItem('asal_user', JSON.stringify(payload.user))
      setProfileForm((current) => ({ ...current, current_password: '', password: '', password_confirmation: '' }))
      setProfileNotice(t('prof.saved'))
      setToast(t('prof.saved'))
      if (user?.role === 'admin') api('/members').then((payload) => setMembers(payload.members || [])).catch(() => null)
    } catch (exception) {
      setProfileError(exception.message)
    } finally {
      setLoading('')
    }
  }

  function go(view, filter) {
    if (filter) setDocumentFilter(filter)
    setActiveView(view)
    setError(null)
    setUserMenuOpen(false)
    setMenuId(null)
    setSortOpen(false)
    window.scrollTo({ top: 0 })
    document.getElementById('app-main')?.scrollTo({ top: 0 })
  }

  /* ---------- shared pieces ---------- */

  function renderError(night = false) {
    if (!error) return null

    const link = night ? textButtonNight : textButton

    return (
      <div
        role="alert"
        className={`mb-6 flex flex-wrap items-start gap-x-4 gap-y-2 rounded-xl border-l-4 border-flame py-3 pl-4 pr-3 ${
          night ? 'bg-flame/15 text-bone' : 'bg-sheet text-ink'
        }`}
      >
        <p className="min-w-0 flex-1 text-sm">
          <strong className={`font-semibold ${night ? 'text-flame' : 'text-stamp-deep'}`}>{t('err.title')}</strong>
          {error.message}
        </p>
        <div className="flex items-center gap-4">
          {error.retry && (
            <button type="button" className={link} onClick={() => error.retry()}>
              {t('common.tryAgain')}
            </button>
          )}
          <button type="button" className={link} onClick={() => setError(null)}>
            {t('common.dismiss')}
          </button>
        </div>
      </div>
    )
  }

  function renderDocumentCard(document, index) {
    const status = statusMeta[document.status] || statusMeta.processing
    const canManage = user?.role === 'admin' || document.owner?.id === user?.id
    const busy = (key) => loading === `${key}-${document.id}`
    const confirming = confirmId === document.id
    const menuOpen = menuId === document.id
    const size = formatSize(document.size)
    const date = document.created_at
      ? new Date(document.created_at).toLocaleDateString(lang === 'ms' ? 'ms-MY' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
      : ''
    const menuItem = 'flex min-h-9 w-full items-center rounded-lg px-3 text-left text-sm text-[#1a1a1a] hover:bg-[#f5f5f5]'
    const act = (fn) => () => {
      setMenuId(null)
      fn()
    }

    return (
      <li key={document.id} style={{ '--i': index }} className="rounded-[20px] border border-[#ececec] bg-white">
        <div className="relative h-full px-4">
          <div className="flex items-center gap-3 pb-4 pt-4 pr-11">
            <FileGlyph document={document} />
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-base text-[#1a1a1a]" title={document.title}>
                {document.title}
              </h3>
              <p className="mt-1 flex items-center gap-2 text-sm text-[#555]">
                {size && <span>{size}</span>}
                {size && <span aria-hidden="true" className="size-[5px] rounded-full bg-[#2f6df6]" />}
                {document.status !== 'ready' && (
                  <>
                    <span className={status.tone}>{t(status.key)}</span>
                    <span aria-hidden="true" className="size-[5px] rounded-full bg-[#2f6df6]" />
                  </>
                )}
                <button
                  type="button"
                  className="text-[#2f6df6] hover:underline disabled:opacity-50"
                  onClick={() => previewDocument(document)}
                  disabled={busy('source')}
                >
                  {t('lib.preview')}
                </button>
              </p>
            </div>
          </div>

          <div className="absolute right-3 top-3" data-popover={`card-${document.id}`}>
            <button
              type="button"
              className="grid size-9 place-items-center rounded-lg text-[#1a1a1a] hover:bg-[#f5f5f5]"
              aria-label={`${t('shell.more')}: ${document.title}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuId(menuOpen ? null : document.id)}
            >
              <EllipsisVertical size={18} aria-hidden="true" />
            </button>
            {menuOpen && (
              <div role="menu" className="absolute right-0 top-11 z-20 w-52 rounded-xl border border-[#ececec] bg-white p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.18)]">
                <button type="button" role="menuitem" className={menuItem} onClick={act(() => previewDocument(document))}>
                  {t('lib.preview')}
                </button>
                {canManage && ['processing', 'needs_review', 'failed'].includes(document.status) && (
                  <button type="button" role="menuitem" className={menuItem} onClick={act(() => reprocessDocument(document))}>
                    {t('lib.retry')}
                  </button>
                )}
                {user?.role !== 'admin' && document.owner?.id === user?.id && document.status === 'ready' && !document.is_approved && !document.approval_requested_at && (
                  <button type="button" role="menuitem" className={menuItem} onClick={act(() => requestApproval(document))}>
                    {t('lib.request')}
                  </button>
                )}
                {user?.role === 'admin' && (
                  <button type="button" role="menuitem" className={menuItem} onClick={act(() => toggleApproval(document))}>
                    {document.is_approved ? t('lib.revoke') : t('lib.approve')}
                  </button>
                )}
                {canManage && (
                  <button type="button" role="menuitem" className={`${menuItem} text-stamp-deep`} onClick={act(() => setConfirmId(document.id))}>
                    {t('lib.remove')}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="border-t border-[#ececec]" />

          {confirming ? (
            <div className="flex min-h-[52px] flex-wrap items-center gap-x-4 gap-y-1 py-2 text-sm">
              <span className="text-[#1a1a1a]">{t('lib.removeAsk')}</span>
              <button type="button" className="font-medium text-stamp-deep hover:underline" onClick={() => deleteDocument(document)} disabled={busy('delete')}>
                {busy('delete') && <Loader2 className="mr-1 inline animate-spin" size={13} aria-hidden="true" />}
                {t('lib.removeYes')}
              </button>
              <button type="button" className="text-[#555] hover:underline" onClick={() => setConfirmId(null)}>
                {t('common.cancel')}
              </button>
            </div>
          ) : (
            <div className="flex min-h-[52px] items-center justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-2 text-[#1a1a1a]">
                <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-full text-[11px] font-semibold text-white ${avatarTone(document.owner?.name)}`}>
                  {initials(document.owner?.name) || '·'}
                </span>
                <span className="truncate">{document.owner?.name || document.original_name}</span>
              </span>
              {document.is_approved ? (
                <span className="shrink-0 text-[#555]">{date}</span>
              ) : user?.role === 'admin' && document.status === 'ready' ? (
                <button
                  type="button"
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#2f6df6] px-3 text-sm text-white hover:bg-[#2158d6] disabled:opacity-60"
                  onClick={() => toggleApproval(document)}
                  disabled={busy('approval')}
                >
                  {busy('approval') ? <Loader2 className="animate-spin" size={13} aria-hidden="true" /> : <BadgeCheck size={14} strokeWidth={1.8} aria-hidden="true" />}
                  {t('lib.approve')}
                </button>
              ) : (
                <span className={`${chip} shrink-0 border-[#ffd8a8] bg-[#fff4e6] text-[#d9480f]`}>
                  <Clock size={13} strokeWidth={1.8} aria-hidden="true" />
                  {t('lib.awaiting')}
                </span>
              )}
            </div>
          )}
        </div>
      </li>
    )
  }

  /* Open the signup form on the landing page, from wherever the visitor is. */
  function openSignup() {
    setMode('signup')
    setAuth({ email: '', password: '' })
    setShowLogin(true)
    window.location.hash = '#/'
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  /* ---------- signed out ---------- */

  if (!token) {
    const sampleChat = buildSample(t)

    return (
      <main className="app-flat landing min-h-screen text-ink lg:p-4">
        <RevealObserver page={publicPage} />
        <div className="mx-auto flex min-h-screen max-w-[1360px] flex-col border border-[#e8e8ec] bg-white px-5 py-5 sm:px-10 lg:min-h-[calc(100vh-2rem)] lg:rounded-[28px] lg:px-12 lg:shadow-[0_24px_60px_-30px_rgba(16,24,40,0.25)]">
          <header className="anim-rise flex flex-wrap items-center justify-between gap-x-6 gap-y-4 pb-5">
            <a href="#/" className="no-underline">
              <Wordmark />
            </a>
            <div className="order-3 flex w-full justify-center sm:order-none sm:w-auto">
              <PublicNav page={publicPage} />
            </div>
            <div className="flex items-center gap-4">
              <LangSwitch />
              <button
                type="button"
                className="inline-flex h-10 items-center rounded-full bg-[#2f6df6] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#2158d6]"
                onClick={() => { setMode('login'); setShowLogin(true); window.location.hash = '#/'; window.scrollTo({ top: 0, behavior: 'smooth' }) }}
              >
                {t('login.open')}
              </button>
            </div>
          </header>

          {publicPage === 'about' && <AboutPage />}
          {publicPage === 'start' && <GetToKnowPage onSignup={openSignup} />}
          {publicPage === 'home' && (
            <>
              <div className="mt-8 grid flex-1 grid-cols-1 content-start gap-x-12 gap-y-10 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_420px]">
                <div className="order-1 min-w-0 lg:col-start-1 lg:row-start-1">
                  <div className="anim-rise mb-5" style={{ "--d": "0.15s" }}>
                    <Badge />
                  </div>
                  <h1 className="t-hero text-ink">
                    <span className="hl"><span className="hl-in" style={{ '--d': '0.25s' }}>{t('login.l1')}</span></span>
                    <span className="hl"><span className="hl-in" style={{ '--d': '0.4s' }}>{t('login.l2a')}<span className="em">{t('login.l2em')}</span>{t('login.l2b')}</span></span>
                    <span className="hl"><span className="hl-in" style={{ '--d': '0.55s' }}><span className="em">{t('login.l3')}</span></span></span>
                  </h1>

                  <p className="anim-rise mt-6 max-w-md t-body text-bone/75" style={{ '--d': '0.7s' }}>
                    {t('login.blurb')}
                  </p>
                  <div className="anim-rise mt-8 flex flex-wrap gap-3" style={{ "--d": "0.85s" }}>
                    <button
                      type="button"
                      className="inline-flex h-12 items-center gap-2 rounded-full bg-[#2f6df6] px-7 text-sm font-semibold text-white transition-colors hover:bg-[#2158d6]"
                      onClick={() => { setMode('login'); setShowLogin(true) }}
                    >
                      {t('land.start')}
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="inline-flex h-12 items-center rounded-full border border-[#2f6df6] px-7 text-sm font-semibold text-[#2f6df6] transition-colors hover:bg-[#eef3ff]"
                      onClick={() => document.getElementById('tut-title')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                    >
                      {t('land.watch')}
                    </button>
                  </div>
                  <dl className="anim-rise mt-10 flex flex-wrap gap-x-10 gap-y-4" style={{ "--d": "1s" }}>
                    {[[24, 1], [2, 2], [5, 3]].map(([value, n]) => (
                      <div key={n}>
                        <dd className="text-3xl font-semibold tracking-tight text-ink"><CountUp to={value} delay={1100} /></dd>
                        <dt className="mt-1 text-sm text-faint">{t(`land.stat.${n}`)}</dt>
                      </div>
                    ))}
                  </dl>
                </div>

                <section className="anim-pop order-2 min-w-0 self-start landing-card rounded-[28px] p-5 text-ink sm:p-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-3" aria-labelledby="signin-title">
                  <p className="eyebrow mb-2">{t('login.eyebrow').replace(/^\/\s*/, '')}</p>
                  <h2 id="signin-title" className="t-h2 text-ink">
                    {t('login.title')}
                  </h2>
                  <p className="mt-2 text-sm text-ink-soft">{t('login.hint')}</p>

                  {!showLogin ? (
                    <div className="mt-6 grid gap-3">
                      <button type="button" className={`${primaryButton} landing-primary min-h-12 w-full`} onClick={() => { setMode('login'); setShowLogin(true) }} aria-expanded="false" aria-controls="signin-form">
                        {t('login.open')}
                        <ArrowRight size={18} aria-hidden="true" />
                      </button>
                      {demo && (
                        <button type="button" className={`${textButton} justify-self-center`} onClick={() => login(null, true)} disabled={loading === 'login'}>
                          {t('demo.try')}
                        </button>
                      )}
                      <button type="button" className={`${textButton} justify-self-center`} onClick={() => { setMode('signup'); setAuth({ email: '', password: '' }); setShowLogin(true) }}>
                        {t('signup.open')}
                      </button>
                    </div>
                  ) : (
                  <form id="signin-form" onSubmit={login} className="mt-6 grid gap-4">
                    {mode === 'signup' && (
                      <>
                        <p className="rounded-xl bg-sheet p-3 text-sm text-ink-soft">{t('signup.note')}</p>
                        <label className="grid gap-1.5 text-sm font-semibold text-ink">
                          {t('signup.org')}
                          <input className={inputClass} type="text" value={signup.organisation} required maxLength={255} autoFocus
                            onChange={(event) => setSignup({ ...signup, organisation: event.target.value })} />
                        </label>
                        <label className="grid gap-1.5 text-sm font-semibold text-ink">
                          {t('signup.name')}
                          <input className={inputClass} type="text" value={signup.name} required maxLength={255} autoComplete="name"
                            onChange={(event) => setSignup({ ...signup, name: event.target.value })} />
                        </label>
                      </>
                    )}
                    <label className="grid gap-1.5 text-sm font-semibold text-ink">
                      {t('login.email')}
                      <input
                        className={inputClass}
                        type="email"
                        value={auth.email}
                        autoComplete="email"
                        autoFocus={mode === 'login'}
                        required
                        onChange={(event) => {
                          setAuth({ ...auth, email: event.target.value })
                          setError(null)
                        }}
                      />
                    </label>
                    <label className="grid gap-1.5 text-sm font-semibold text-ink">
                      {t('login.password')}
                      <span className="relative">
                        <input
                          className={`${inputClass} pr-12`}
                          type={showPassword ? 'text' : 'password'}
                          value={auth.password}
                          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                          minLength={mode === 'signup' ? 8 : undefined}
                          required
                          onChange={(event) => {
                            setAuth({ ...auth, password: event.target.value })
                            setError(null)
                          }}
                        />
                        <button
                          type="button"
                          className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center text-ink-soft transition-colors hover:text-ink"
                          onClick={() => setShowPassword((current) => !current)}
                          aria-label={showPassword ? t('login.hidePassword') : t('login.showPassword')}
                        >
                          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </span>
                    </label>

                    {error && (
                      <p role="alert" className="rounded-xl border-l-4 border-flame bg-sheet py-3 pl-4 pr-3 text-sm text-ink">
                        <strong className="font-semibold text-stamp-deep">{t('err.signin')}</strong>
                        {error.message}
                        {t('err.signinHint')}
                        {mode === 'login' && (
                          <>
                            {' '}
                            <button
                              type="button"
                              className={textButton}
                              onClick={() => {
                                setMode('signup')
                                setAuth({ email: '', password: '' })
                                setError(null)
                              }}
                            >
                              {t('signup.open')}
                            </button>
                          </>
                        )}
                      </p>
                    )}

                    <button type="submit" className={`${primaryButton} landing-primary mt-1 min-h-12 w-full`} disabled={loading === 'login'}>
                      {loading === 'login' ? <Loader2 className="animate-spin" size={18} aria-hidden="true" /> : null}
                      {loading === 'login' ? t('login.submitting') : mode === 'signup' ? t('signup.submit') : t('login.submit')}
                      {loading !== 'login' && <ArrowRight size={18} aria-hidden="true" />}
                    </button>
                    {demo && (
                      <button type="button" className={`${textButton} min-h-12 w-full justify-center`} onClick={() => login(null, true)} disabled={loading === 'login'}>
                        {t('demo.try')}
                      </button>
                    )}
                    <button type="button" className={`${textButton} justify-self-center`} onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setError(null) }}>
                      {mode === 'signup' ? t('signup.haveAccount') : t('signup.open')}
                    </button>
                    <button type="button" className={`${textButton} justify-self-center`} onClick={() => { setShowLogin(false); setError(null) }}>
                      {t('login.close')}
                    </button>
                  </form>
                  )}
                </section>

                <div className="anim-float relative order-3 min-w-0 max-w-2xl lg:col-start-1 lg:row-start-2 lg:mt-4" style={{ "--d": "1.15s" }}>
                  <p className={`eyebrow mb-4`}>{t('login.example').replace(/^\/\s*/, '')}</p>
                  <div className="folio-stack" data-sheets="3">
                    <div className="landing-card rounded-[24px] p-5 text-ink sm:p-8">
                      <p className="mb-5 t-lead text-ink-soft">{sampleChat.question}</p>
                      <Finding chat={sampleChat} readOnly stacked />
                    </div>
                  </div>
                </div>
              </div>

              <TechStrip />

              <section data-reveal className="mt-16 grid items-center gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]" aria-labelledby="tut-title">
                <div>
                  <p className={`eyebrow mb-2`}>{t('tut.eyebrow').replace(/^\/\s*/, '')}</p>
                  <h2 id="tut-title" className="t-title text-bone">{t('tut.title')}</h2>
                  <p className="mt-4 max-w-md t-body text-bone/75">{t('tut.body')}</p>
                </div>
                {walkthroughFormat === null ? (
                  <p className="glass grid aspect-video place-items-center rounded-3xl p-6 text-center text-sm text-ink-soft">{t('tut.fallback')}</p>
                ) : (
                  <video
                    className="aspect-video w-full rounded-3xl bg-black"
                    src={`/learn/ask-1.${walkthroughFormat}`}
                    controls
                    preload="metadata"
                    playsInline
                    onError={() => setWalkthroughFormat(walkthroughFormat === 'webm' ? 'mp4' : null)}
                  >
                    <track kind="captions" src="/learn/ask-1.en.vtt" srcLang="en" label="English" default={lang === 'en'} />
                    <track kind="captions" src="/learn/ask-1.ms.vtt" srcLang="ms" label="Bahasa Melayu" default={lang === 'ms'} />
                  </video>
                )}
              </section>

              <section data-reveal className="mt-16 grid items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]" aria-labelledby="sem-title">
                <div>
                  <p className={`eyebrow mb-2`}>{t('sem.eyebrow').replace(/^\/\s*/, '')}</p>
                  <h2 id="sem-title" className="t-title text-bone">{t('sem.title')}</h2>
                  <p className="mt-4 max-w-md t-body text-bone/75">{t('sem.body')}</p>
                </div>
                <ul data-stagger className="grid gap-4">
                  {[1, 2].map((n) => (
                    <li key={n} className="glass rounded-3xl p-5 text-ink sm:p-6">
                      <p className="font-mono text-xs uppercase tracking-widest text-faint">{t(`sem.${n}.label`)}</p>
                      <p className="mt-2 t-lead text-ink">“{t(`sem.${n}.q`)}”</p>
                      <p className="mt-3 flex items-start gap-2 text-sm text-ink-soft">
                        <ArrowRight size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-stamp" />
                        <span>{t(`sem.${n}.a`)}</span>
                      </p>
                    </li>
                  ))}
                </ul>
              </section>

              <section data-reveal className="mt-16" aria-labelledby="saas-title">
                <p className="eyebrow mb-2 text-center">{t('saas.eyebrow').replace(/^\/\s*/, '')}</p>
                <h2 id="saas-title" className="t-title mx-auto max-w-[24ch] text-center text-bone">{t('saas.title')}</h2>
                <p className="mx-auto mt-4 max-w-2xl text-center t-body text-bone/75">{t('saas.body')}</p>
                <ul data-stagger className="mt-8 grid gap-4 md:grid-cols-3">
                  {[
                    ['free', 5, 3, 100],
                    ['team', 100, 25, 5000],
                    ['agency', 1000, 500, 100000],
                  ].map(([plan, docs, members, questions]) => (
                    <li key={plan} className={`landing-card rounded-3xl p-6 text-ink ${plan === 'team' ? 'plan-featured' : ''}`}>
                      <h3 className="t-h3 capitalize text-ink">{plan}</h3>
                      <dl className="mt-4 grid gap-2 text-sm">
                        <div className="flex justify-between gap-4 border-t border-rule pt-2">
                          <dt className="text-ink-soft">{t('ws.documents')}</dt>
                          <dd className="font-mono text-ink">{docs.toLocaleString()}</dd>
                        </div>
                        <div className="flex justify-between gap-4 border-t border-rule pt-2">
                          <dt className="text-ink-soft">{t('ws.members')}</dt>
                          <dd className="font-mono text-ink">{members.toLocaleString()}</dd>
                        </div>
                        <div className="flex justify-between gap-4 border-t border-rule pt-2">
                          <dt className="text-ink-soft">{t('saas.perMonth')}</dt>
                          <dd className="font-mono text-ink">{questions.toLocaleString()}</dd>
                        </div>
                      </dl>
                    </li>
                  ))}
                </ul>
                <p className="mx-auto mt-4 max-w-2xl text-center text-sm text-bone/60">{t('saas.note')}</p>
                <button
                  type="button"
                  className="mx-auto mt-6 flex h-12 items-center gap-2 rounded-full bg-[#2f6df6] px-7 text-sm font-semibold text-white transition-colors hover:bg-[#2158d6]"
                  onClick={openSignup}
                >
                  {t('signup.open')} <ArrowRight size={18} aria-hidden="true" />
                </button>
              </section>

              <section data-reveal className="mt-16" aria-labelledby="new-title">
                <p className="eyebrow mb-2 text-center">{t('new.eyebrow').replace(/^\/\s*/, '')}</p>
                <h2 id="new-title" className="t-title mx-auto max-w-[24ch] text-center text-bone">{t('new.title')}</h2>
                <ul data-stagger className="mt-8 grid gap-x-10 gap-y-5 sm:grid-cols-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <li key={n} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-2 border-t border-bone/20 pt-4">
                      <span className="font-mono text-xs text-acid">+{n}</span>
                      <div>
                        <h3 className="t-h3 text-bone">{t(`new.${n}.t`)}</h3>
                        <p className="mt-1 text-sm text-bone/70">{t(`new.${n}.b`)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <section data-reveal className="mt-16 pb-6" aria-labelledby="feat-title">
                <p className="eyebrow mb-2 text-center">{t('feat.eyebrow').replace(/^\/\s*/, '')}</p>
                <h2 id="feat-title" className="t-title mx-auto max-w-[24ch] text-center text-bone">{t('feat.title')}</h2>
                <ul data-stagger className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <li key={n} className="glass rounded-3xl p-6 text-ink">
                      <h3 className="t-h3 text-ink">{t(`feat.${n}.t`)}</h3>
                      <p className="mt-2 text-sm text-ink-soft">{t(`feat.${n}.b`)}</p>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}
        </div>
      </main>
    )
  }

  /* ---------- signed in ---------- */

  const latest = chats[0]
  const firstName = user?.name?.split(' ')[0]
  const scopeLabel = selectedIds.length
    ? t('ask.scopeSome', { n: selectedIds.length, m: askableDocuments.length })
    : askableDocuments.length ? t('ask.scopeAll', { n: askableDocuments.length }) : t('ask.scopeNone')
  const checks = policyContent[lang][policyKey]
  const answerChat = answerId ? chats.find((chat) => chat.id === answerId) || null : null

  /* ---- home ---- */
  const hour = new Date().getHours()
  const dayPart = hour < 12 ? 'morning' : hour < 14 ? 'midday' : hour < 19 ? 'afternoon' : 'evening'
  const todayLabel = new Date().toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const pendingApprovals = documents
    .filter((document) => document.status === 'ready' && !document.is_approved)
    .sort((a, b) => new Date(a.approval_requested_at || a.created_at) - new Date(b.approval_requested_at || b.created_at))
  const myPending = pendingApprovals.filter((document) => document.owner?.id === user?.id)
  const attentionLine =
    user?.role === 'admin'
      ? needsAttention.length ? t('home.att.admin', { n: needsAttention.length }) : t('home.att.none')
      : myPending.length ? t('home.att.member', { n: myPending.length }) : t('home.att.none')
  const homeStats = [
    [FileText, documents.length, t('home.stat.docs'), () => go('documents', 'all')],
    [CircleCheck, askableDocuments.length, t('home.stat.ready'), () => go('documents', 'approved')],
    [Clock, needsAttention.length, t('home.stat.waiting'), () => go('documents', 'attention')],
    [MessageSquareText, chats.length, t('home.stat.asked'), () => go('history')],
  ]
  let priority = null
  if (user?.role === 'admin' && pendingApprovals.length) {
    const document = pendingApprovals[0]
    priority = {
      Icon: Star,
      label: t('home.pri.admin'),
      title: t('home.pri.approve', { title: document.title }),
      meta: [
        document.owner?.name && t('home.pri.uploadedBy', { name: document.owner.name }),
        relativeTime(document.approval_requested_at || document.created_at),
        pendingApprovals.length > 1 && t('home.pri.more', { n: pendingApprovals.length - 1 }),
      ].filter(Boolean).join(' · '),
      action: t('home.pri.review'),
      onClick: () => go('documents', 'attention'),
    }
  } else if (myPending.length) {
    priority = {
      Icon: Clock,
      label: t('home.pri.held'),
      title: t('home.pri.heldTitle', { title: myPending[0].title }),
      meta: t('home.pri.heldMeta'),
      action: t('home.pri.view'),
      onClick: () => go('documents', 'attention'),
    }
  } else if (latest) {
    priority = {
      Icon: Sparkles,
      label: t('home.pri.last'),
      title: latest.question,
      meta: `${t('ask.answeredFrom', { n: (latest.citations || []).length })} · ${relativeTime(latest.created_at)}`,
      action: t('home.pri.open'),
      onClick: () => setAnswerId(latest.id),
    }
  }
  const activity = documents
    .flatMap((document) => {
      const items = [{ key: `u${document.id}`, who: document.owner?.name || 'Asal', verb: t('home.act.uploaded'), title: document.title, at: document.created_at }]
      // Admin uploads are approved on upload; only list approvals that came later.
      if (document.is_approved && document.approved_at && new Date(document.approved_at) - new Date(document.created_at) > 60000) {
        items.push({ key: `a${document.id}`, who: t('home.act.admin'), verb: t('home.act.approved'), title: document.title, at: document.approved_at })
      }
      return items
    })
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, 5)

  /* ---- settings ---- */
  const memberNeedle = memberQuery.trim().toLowerCase()
  const visibleMembers = members.filter((member) => !memberNeedle || `${member.name} ${member.email}`.toLowerCase().includes(memberNeedle))
  const sourceNeedle = sourceQuery.trim().toLowerCase()
  const pickerDocuments = askableDocuments.filter((document) => {
    const name = (document.original_name || '').toLowerCase()
    const type = document.mime_type === 'application/pdf' || name.endsWith('.pdf') ? 'pdf' : name.endsWith('.docx') ? 'word' : 'text'
    return (sourceType === 'all' || sourceType === type) && (!sourceNeedle || document.title.toLowerCase().includes(sourceNeedle))
  })

  const orgName = workspace?.organisation?.name || user?.organisation?.name

  function pageHead(label, title, aside = null) {
    return (
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <h2 className="text-2xl text-[#1a1a1a]">{title}</h2>
        {aside && <div className="text-sm text-[#555]">{aside}</div>}
      </div>
    )
  }

  const navButton = (id) => {
    const Icon = navIcons[id]
    const active = activeView === id
    return (
      <li key={id}>
        <button
          type="button"
          onClick={() => {
            go(id)
            setSidebarOpen(false)
          }}
          aria-current={active ? 'page' : undefined}
          className={`flex h-[50px] w-full items-center gap-2.5 rounded-xl px-4 text-base transition-colors ${
            active ? 'bg-[#2f6df6] text-white' : 'text-[#333] hover:bg-white'
          }`}
        >
          <Icon size={19} strokeWidth={1.6} aria-hidden="true" />
          {t(`nav.${id}`)}
        </button>
      </li>
    )
  }

  const shelves = [
    ['ready', t('lib.filterReady'), 'bg-[#9775fa]'],
    ['approved', t('lib.filterApproved'), 'bg-[#69db7c]'],
  ]

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 pt-1">
        <Wordmark tone="ink" />
      </div>

      <nav aria-label={t('nav.main')} className="mt-10 flex-1 overflow-y-auto">
        {navGroups.map(([labelKey, ids]) => (
          <div key={labelKey} className="border-b border-[#e3e3e3] pb-4 [&+div]:mt-5">
            <p className="eyebrow-side pb-2.5">{t(labelKey)}</p>
            <ul className="grid gap-1">{ids.map(navButton)}</ul>
          </div>
        ))}
        <div className="mt-5">
          <p className="flex items-center justify-between eyebrow-side pb-2.5">
            {t('nav.documents')}
            <button
              type="button"
              className="grid size-8 place-items-center rounded-lg text-[#333] hover:bg-white"
              aria-label={t('shell.addNew')}
              onClick={() => {
                go('documents')
                setUploadOpen(true)
                setSidebarOpen(false)
              }}
            >
              <Plus size={18} strokeWidth={1.6} aria-hidden="true" />
            </button>
          </p>
          <ul className="grid gap-1">
            {shelves.map(([filter, label, tone]) => (
              <li key={filter}>
                <button
                  type="button"
                  className="flex h-11 w-full items-center gap-3 rounded-xl px-4 text-base text-[#333] hover:bg-white"
                  onClick={() => {
                    go('documents', filter)
                    setSidebarOpen(false)
                  }}
                >
                  <span aria-hidden="true" className={`size-4 rounded-[4px] ${tone}`} />
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <div className="relative mt-4" data-popover="user">
        {userMenuOpen && (
          <div className="absolute inset-x-0 bottom-[calc(100%+8px)] z-30 rounded-xl border border-[#e5e5e5] bg-white p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.18)]">
            {orgName && <p className="truncate px-3 py-2 text-xs text-[#777]">{orgName}</p>}
            <button
              type="button"
              className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-[#1a1a1a] hover:bg-[#f5f5f5]"
              onClick={openProfile}
            >
              <UserRound size={16} strokeWidth={1.6} aria-hidden="true" />
              {t('prof.title')}
            </button>
            <button
              type="button"
              className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-[#1a1a1a] hover:bg-[#f5f5f5]"
              onClick={() => {
                setUserMenuOpen(false)
                go('settings')
                setSidebarOpen(false)
              }}
            >
              <Settings size={16} strokeWidth={1.6} aria-hidden="true" />
              {t('nav.settings')}
            </button>
            <button
              type="button"
              className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-stamp-deep hover:bg-[#f5f5f5]"
              onClick={logout}
            >
              <LogOut size={16} strokeWidth={1.6} aria-hidden="true" />
              {t('common.signOut')}
            </button>
          </div>
        )}
        <button
          type="button"
          className="flex w-full items-center gap-2.5 rounded-xl border border-[#e3e3e3] bg-white p-1.5 pr-3 text-left"
          aria-expanded={userMenuOpen}
          onClick={() => setUserMenuOpen((open) => !open)}
        >
          <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#1a1a1a] text-sm font-medium text-white">
            {initials(user?.name)}
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-base text-[#1a1a1a]">{user?.name}</span>
            <span className="block truncate text-xs text-[#666]">{t(`role.${user?.role}`)}</span>
          </span>
          <ChevronsUpDown size={18} strokeWidth={1.6} className="shrink-0 text-[#555]" aria-hidden="true" />
        </button>
      </div>
    </div>
  )

  const filterLabels = {
    ready: t('lib.filterReady'),
    approved: t('lib.filterApproved'),
    attention: t('lib.filterAttention'),
  }
  const crumbs = [
    [orgName || 'Asal', activeView === 'ask' && !answerChat ? null : () => {
      go('ask')
      setAnswerId(null)
    }],
    [t(`nav.${activeView}`), null],
  ]
  if (activeView === 'ask' && answerChat) {
    crumbs[1][1] = () => setAnswerId(null)
    crumbs.push([t('crumb.answer'), null])
  }
  if (activeView === 'documents' && filterLabels[documentFilter]) {
    crumbs[1][1] = () => setDocumentFilter('all')
    crumbs.push([filterLabels[documentFilter], null])
  }
  if (activeView === 'policies') {
    const policy = policyList[lang].find(([key]) => key === policyKey)
    if (policy) {
      crumbs[1][1] = () => setPolicyKey('privacy')
      crumbs.push([policy[1], null])
    }
  }

  const iconSquare = 'relative grid size-11 shrink-0 place-items-center rounded-xl border border-[#e5e5e5] bg-white text-[#1a1a1a] transition-colors hover:bg-[#f7f7f7]'

  const composerPinned = Boolean(answerChat || loading === 'ask')
  const askComposer = (
    <div className="flex flex-col">
    {scopeOpen && (
      <div id="scope-panel" className={`${composerPinned ? 'mb-3' : 'order-last mt-3'} rounded-[20px] border border-[#e5e5e5] bg-white p-4 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.25)]`}>
        <div className="flex items-center gap-2 border-b border-[#ececec] pb-3">
          <Search size={17} strokeWidth={1.6} className="text-[#555]" aria-hidden="true" />
          <label className="sr-only" htmlFor="source-search">{t('ask.sourceSearch')}</label>
          <input
            id="source-search"
            autoFocus
            className="min-w-0 flex-1 bg-transparent text-base focus:outline-none"
            placeholder={t('ask.sourceSearch')}
            value={sourceQuery}
            onChange={(event) => setSourceQuery(event.target.value)}
          />
          <button type="button" className="grid size-8 place-items-center rounded-lg hover:bg-[#f5f5f5]" aria-label={t('common.dismiss')} onClick={() => setScopeOpen(false)}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t('ask.scopeLegend')}>
          {[
            ['all', t('lib.filterAll')],
            ['pdf', 'PDF'],
            ['word', 'Word'],
            ['text', 'Text'],
          ].map(([key, label]) => (
            <button
              type="button"
              key={key}
              aria-pressed={sourceType === key}
              onClick={() => setSourceType(key)}
              className={`h-8 rounded-lg border px-3 text-sm ${sourceType === key ? 'border-[#111] bg-[#111] text-white' : 'border-[#e5e5e5] text-[#333] hover:bg-[#f7f7f7]'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="mt-4 text-xs text-[#777]">{t('nav.documents')} ({pickerDocuments.length})</p>
        <ul className="mt-2 grid max-h-56 gap-1 overflow-y-auto sm:grid-cols-2">
          {pickerDocuments.map((document) => {
            const on = selectedIds.includes(document.id)
            return (
              <li key={document.id}>
                <label className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 ${on ? 'bg-[#f0f4ff]' : 'hover:bg-[#f7f7f7]'}`}>
                  <input type="checkbox" className="size-4 shrink-0 accent-[#2f6df6]" checked={on} onChange={() => toggleSelected(document.id)} />
                  <FileGlyph document={document} small />
                  <span className="min-w-0">
                    <span className="block truncate text-sm text-[#1a1a1a]">{document.title}</span>
                    <span className="block text-xs text-[#777]">{formatSize(document.size)}</span>
                  </span>
                </label>
              </li>
            )
          })}
          {!pickerDocuments.length && <li className="px-2 py-1.5 text-sm text-[#777]">{t('ask.scopeEmpty')}</li>}
        </ul>
        <div className="mt-3 flex items-center justify-between border-t border-[#ececec] pt-3 text-sm">
          <span className="text-[#555]">{scopeLabel}</span>
          <button type="button" className="text-[#2f6df6] hover:underline disabled:opacity-40" disabled={!selectedIds.length} onClick={() => setSelectedIds([])}>
            {t('ask.clearSel')}
          </button>
        </div>
      </div>
    )}

    <form onSubmit={askQuestion} className="flex items-center gap-2 rounded-[28px] border border-[#e5e5e5] bg-white py-2 pl-2 pr-2 shadow-[0_10px_30px_-18px_rgba(0,0,0,0.25)] focus-within:border-[#c9d3f5] sm:rounded-full">
      <button
        type="button"
        className={`grid size-11 shrink-0 place-items-center rounded-full text-[#7048e8] transition-colors hover:bg-[#f3f0ff] ${toolsOpen ? 'bg-[#f3f0ff]' : ''}`}
        aria-label={t('ask.toolsAria')}
        aria-expanded={toolsOpen}
        onClick={() => setToolsOpen((open) => !open)}
      >
        {toolsOpen ? <X size={19} strokeWidth={1.8} aria-hidden="true" /> : <Sparkles size={19} strokeWidth={1.8} aria-hidden="true" />}
      </button>
      {toolsOpen && (
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm hover:bg-[#f5f5f5] ${selectedIds.length ? 'text-[#2f6df6]' : 'text-[#1a1a1a]'}`}
            aria-expanded={scopeOpen}
            aria-controls="scope-panel"
            onClick={() => setScopeOpen((open) => !open)}
          >
            <AtSign size={15} strokeWidth={1.6} aria-hidden="true" />
            {selectedIds.length ? t('ask.scopeSome', { n: selectedIds.length, m: askableDocuments.length }) : t('ask.selectSources')}
          </button>
          <button type="button" className="hidden h-10 items-center gap-1.5 rounded-full px-3 text-sm text-[#1a1a1a] hover:bg-[#f5f5f5] sm:inline-flex" onClick={() => setUploadOpen(true)}>
            <Paperclip size={15} strokeWidth={1.6} aria-hidden="true" />
            {t('ask.uploadFiles')}
          </button>
        </div>
      )}
      <span aria-hidden="true" className="h-7 w-px shrink-0 bg-[#e5e5e5]" />
      <label htmlFor="question" className="sr-only">{t('ask.questionLabel')}</label>
      <textarea
        id="question"
        rows={1}
        maxLength={1000}
        className="max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-2 py-2.5 text-base leading-6 text-[#1a1a1a] placeholder:text-[#666] focus:outline-none"
        value={question}
        placeholder={t('ask.composer')}
        onChange={(event) => {
          const value = event.target.value
          if (value.endsWith('@')) {
            setQuestion(value.slice(0, -1))
            setScopeOpen(true)
          } else setQuestion(value)
          event.target.style.height = 'auto'
          event.target.style.height = `${event.target.scrollHeight}px`
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault()
            event.currentTarget.form?.requestSubmit()
          }
        }}
      />
      <button
        type="submit"
        className="grid size-11 shrink-0 place-items-center rounded-full bg-[#2f6df6] text-white transition-colors hover:bg-[#2158d6] disabled:bg-[#e5e5e5] disabled:text-[#999]"
        disabled={!question.trim() || loading === 'ask'}
        aria-label={t('ask.submit')}
      >
        {loading === 'ask' ? <Loader2 className="animate-spin" size={18} aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}
      </button>
    </form>
    </div>
  )

  return (
    <div className="app-flat app-shell min-h-screen text-[#1a1a1a] lg:flex lg:h-screen lg:overflow-hidden lg:py-3 lg:pr-3">
      <aside className="hidden w-[272px] shrink-0 px-4 pb-1 pt-4 lg:block" aria-label={t('nav.main')}>
        {sidebar}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label={t('nav.main')}>
          <button type="button" className="absolute inset-0 bg-black/40" aria-label={t('common.dismiss')} onClick={() => setSidebarOpen(false)} />
          <div className="rise relative h-full w-72 max-w-[85vw] bg-[#f5f5f5] p-5">{sidebar}</div>
        </div>
      )}

      <div className="app-panel flex min-h-screen min-w-0 flex-1 flex-col border border-[#e5e5e5] bg-white lg:min-h-0 lg:rounded-[20px]">
        {demo && (
          <p role="status" className="border-b border-[#e5e5e5] bg-[#fff8e1] px-5 py-1.5 text-center text-xs text-[#5c4a00]">
            {t('demo.banner')}
          </p>
        )}
        <header className="flex items-center gap-3 border-b border-[#e5e5e5] px-5 py-3 sm:px-6">
          <button type="button" className={`${iconSquare} lg:hidden`} aria-label={t('shell.openMenu')} onClick={() => setSidebarOpen(true)}>
            <Menu size={20} strokeWidth={1.6} aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            <nav aria-label={t('crumb.aria')}>
              <ol className="flex min-w-0 items-center gap-1 text-xs text-[#777]">
                {crumbs.map(([label, onClick], index) => {
                  const last = index === crumbs.length - 1
                  return (
                    <li key={label} className="flex min-w-0 items-center gap-1">
                      {index > 0 && <ChevronRight size={12} className="shrink-0 text-[#bbb]" aria-hidden="true" />}
                      {last || !onClick ? (
                        <span className={`truncate ${last ? 'text-[#1a1a1a]' : ''}`} aria-current={last ? 'page' : undefined}>
                          {label}
                        </span>
                      ) : (
                        <button type="button" className="inline-flex max-w-[12rem] items-center gap-1 truncate hover:text-[#2f6df6]" onClick={onClick}>
                          {index === 0 && <House size={12} className="shrink-0" aria-hidden="true" />}
                          <span className="truncate">{label}</span>
                        </button>
                      )}
                    </li>
                  )
                })}
              </ol>
            </nav>
            <h1 className="mt-0.5 truncate text-xl font-medium tracking-tight text-[#1a1a1a]">{t(`nav.${activeView}`)}</h1>
          </div>
          <label className="hidden h-11 w-[320px] items-center gap-2 rounded-xl border border-[#e5e5e5] bg-white px-4 focus-within:border-[#2f6df6] md:flex">
            <Search size={21} strokeWidth={1.6} className="shrink-0 text-[#333]" aria-hidden="true" />
            <span className="sr-only">{t('shell.search')}</span>
            <input
              type="search"
              value={docQuery}
              placeholder={t('shell.search')}
              className="min-w-0 flex-1 bg-transparent text-base text-[#1a1a1a] placeholder:text-[#555] focus:outline-none"
              onChange={(event) => {
                setDocQuery(event.target.value)
                if (activeView !== 'documents') go('documents')
              }}
            />
          </label>
          <button
            type="button"
            className={iconSquare}
            aria-label={t('shell.attention', { n: needsAttention.length })}
            title={t('shell.attention', { n: needsAttention.length })}
            onClick={() => go('documents', 'attention')}
          >
            <Bell size={21} strokeWidth={1.6} aria-hidden="true" />
            {needsAttention.length > 0 && <span aria-hidden="true" className="absolute right-3.5 top-3.5 size-2 rounded-full bg-[#e5252a]" />}
          </button>
          <button
            type="button"
            className={`${iconSquare} text-xs font-semibold`}
            aria-label={t('lang.label')}
            title={lang === 'ms' ? 'English' : 'Bahasa Melayu'}
            onClick={() => setLang(lang === 'ms' ? 'en' : 'ms')}
          >
            <Languages size={21} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </header>

        <main id="app-main" className={`min-h-0 flex-1 overflow-y-auto px-5 pt-8 sm:px-6 ${activeView === 'ask' && composerPinned ? 'pb-0' : 'pb-10'}`}>
        {/* ---------------- ASK ---------------- */}
        {activeView === 'ask' && (
          <div className="rise mx-auto flex min-h-full max-w-[1080px] flex-col">
            <div className="flex-1">
              {answerChat || loading === 'ask' ? (
                /* ---- the answer, on its own page ---- */
                <div>
                  <button
                    type="button"
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#e5e5e5] px-3 text-sm text-[#333] hover:bg-[#f7f7f7]"
                    onClick={() => {
                      setAnswerId(null)
                      setQuestion('')
                    }}
                  >
                    <ArrowLeft size={16} strokeWidth={1.6} aria-hidden="true" />
                    {t('ask.newQuestion')}
                  </button>

                  <h2 className="mt-6 max-w-3xl text-2xl font-medium leading-snug tracking-tight text-[#1a1a1a]">
                    {t('ask.headline')}{' '}
                    <span className="rounded-md bg-[#fff1c2] px-1 text-[#8a5a00] [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">
                      “{answerChat ? answerChat.question : pendingQuestion}”
                    </span>
                  </h2>

                  <p className="mt-4 flex items-center gap-2 text-sm text-[#777]">
                    <Sparkles size={15} strokeWidth={1.6} aria-hidden="true" />
                    {answerChat
                      ? `${t('ask.answeredFrom', { n: (answerChat.citations || []).length })} · ${answerChat.provider === 'openai' ? t('ans.ai') : t('ans.extract')}`
                      : t('ans.reading')}
                  </p>

                  <div className="mt-6">{renderError(true)}</div>

                  <section className="mt-2" aria-live="polite">
                    {loading === 'ask' && <ReadingRoomSkeleton />}
                    {loading !== 'ask' && answerChat && (
                      <div className="rise" key={answerChat.id}>
                        <ReadingRoom
                          key={answerChat.id}
                          chat={answerChat}
                          fresh={answerChat.id === freshId}
                          busyDocumentId={loading.startsWith('source-') ? Number(loading.slice(7)) : null}
                          onOpenSource={viewSource}
                        />
                        {answerChat.suggestions?.length > 0 && (
                          <div className="mt-6 rounded-2xl border border-[#dbe4ff] bg-[#f5f7ff] p-5">
                            <p className="text-base text-[#1a1a1a]">{t('ask.didYouMean')}</p>
                            <ul className="mt-3 grid gap-3">
                              {answerChat.suggestions.map((item) => (
                                <li key={item.term} className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm text-[#555]">“{item.term}”</span>
                                  <ArrowRight size={14} aria-hidden="true" className="text-[#777]" />
                                  {item.suggestions.map((word) => (
                                    <button
                                      type="button"
                                      key={word}
                                      className="h-9 rounded-lg border border-[#2f6df6] px-3 text-sm text-[#2f6df6] hover:bg-[#2f6df6] hover:text-white"
                                      onClick={() => askWithCorrection(answerChat, item.term, word)}
                                    >
                                      {word}
                                    </button>
                                  ))}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                </div>
              ) : (
                /* ---- home: greeting, stats, top priority, recent documents, questions, activity ---- */
                <div>
                  <h2 className="text-2xl font-medium leading-tight tracking-tight sm:text-[28px]">
                    <span className="text-[#2f6df6]">{t(`home.greet.${dayPart}`, { name: firstName || '' })}</span>
                  </h2>
                  <p className="mt-2 text-sm text-[#666]">
                    {todayLabel} · {attentionLine}
                  </p>

                  <div className="mt-5">{askComposer}</div>
                  <div className="mt-5">{renderError(true)}</div>

                  <ul className="flex flex-wrap items-center gap-x-1 gap-y-1 rounded-2xl border border-[#ececec] bg-white p-1.5 text-sm">
                    {homeStats.map(([Icon, value, label, onClick]) => (
                      <li key={label}>
                        <button type="button" className="inline-flex h-9 items-center gap-2 rounded-xl px-3 text-[#555] hover:bg-[#f5f5f5]" onClick={onClick}>
                          <Icon size={15} strokeWidth={1.6} aria-hidden="true" />
                          <span className="font-semibold tabular-nums text-[#1a1a1a]"><CountUp to={Number(value) || 0} delay={200} duration={900} /></span>
                          {label}
                        </button>
                      </li>
                    ))}
                  </ul>

                  {priority && (
                    <button
                      type="button"
                      className={`${homeCard} mt-4 flex w-full items-center gap-4 text-left transition-colors hover:border-[#d5d5d5]`}
                      onClick={priority.onClick}
                    >
                      <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl border border-[#f3e3a1] bg-[#fdf3c4] text-[#8a6d00]">
                        <priority.Icon size={18} strokeWidth={1.8} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold uppercase tracking-wide text-[#8a6d00]">{priority.label}</span>
                        <span className="mt-0.5 block truncate text-lg font-medium text-[#1a1a1a]">{priority.title}</span>
                        <span className="mt-0.5 block truncate text-sm text-[#666]">{priority.meta}</span>
                      </span>
                      <span className="hidden shrink-0 items-center gap-1 rounded-xl border border-[#e5e5e5] px-3 py-2 text-sm text-[#1a1a1a] sm:inline-flex">
                        {priority.action} <ArrowRight size={14} aria-hidden="true" />
                      </span>
                    </button>
                  )}

                  <section className={`${homeCard} mt-4`} aria-labelledby="recent-docs-title">
                    <h3 id="recent-docs-title" className="text-lg text-[#1a1a1a]">{t('home.recentDocs')}</h3>
                    <p className="text-sm text-[#777]">{t('home.recentDocsLead')}</p>
                    {askableDocuments.length ? (
                      <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        {askableDocuments.slice(0, 4).map((document) => (
                          <li key={document.id} className="min-w-0">
                            <button
                              type="button"
                              className="flex w-full min-w-0 items-center gap-3 rounded-2xl border border-[#ececec] bg-white p-3 text-left transition-colors hover:border-[#d5d5d5]"
                              onClick={() => applyStarter(t('ask.summarise', { title: document.title }), [document.id])}
                              title={t('ask.summarise', { title: document.title })}
                            >
                              <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f3f0ff]">
                                <FileGlyph document={document} small />
                              </span>
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-medium text-[#1a1a1a]">{document.title}</span>
                                <span className="block truncate text-xs text-[#777]">
                                  {fileTypeLabel(document)} · {relativeTime(document.created_at)}
                                </span>
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <button type="button" className="mt-3 text-base text-[#2f6df6] hover:underline" onClick={() => setUploadOpen(true)}>
                        {t('ask.addFirst')}
                      </button>
                    )}
                  </section>

                  <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                    <section className={`${homeCard} px-0 pb-2`} aria-labelledby="recent-q-title">
                      <div className="px-5">
                        <h3 id="recent-q-title" className="text-lg text-[#1a1a1a]">{t('home.questions')}</h3>
                        <p className="text-sm text-[#777]">{t('home.questionsLead', { n: chats.length })}</p>
                      </div>
                      {chats.length ? (
                        <ul className="mt-3">
                          {chats.slice(0, 5).map((chat) => (
                            <li key={chat.id} className="border-t border-[#f0f0f0] first:border-t-0">
                              <button
                                type="button"
                                className="grid w-full grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 text-left hover:bg-[#fafafa]"
                                onClick={() => setAnswerId(chat.id)}
                              >
                                <span className="text-sm tabular-nums text-[#555]">{formatTime(chat.created_at, lang)}</span>
                                <span className="min-w-0 border-l-2 border-[#d0bfff] pl-3">
                                  <span className="block truncate text-base text-[#1a1a1a]">{chat.question}</span>
                                  <span className="block truncate text-xs text-[#777]">
                                    {t('ask.answeredFrom', { n: (chat.citations || []).length })}
                                  </span>
                                </span>
                                <span className="text-xs font-medium text-[#555]">{formatDay(chat.created_at, lang)}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <button type="button" className="mt-3 px-5 text-left text-base text-[#2f6df6] hover:underline" onClick={() => applyStarter(t('sample.question'))}>
                          {t('sample.question')}
                        </button>
                      )}
                    </section>

                    <section className={`${homeCard} px-0 pb-2`} aria-labelledby="activity-title">
                      <div className="px-5">
                        <h3 id="activity-title" className="text-lg text-[#1a1a1a]">{t('home.activity')}</h3>
                        <p className="text-sm text-[#777]">{t('home.activityLead')}</p>
                      </div>
                      <ul className="mt-3">
                        {activity.map((item) => (
                          <li key={item.key} className="flex items-start gap-3 border-t border-[#f0f0f0] px-5 py-3 first:border-t-0">
                            <span aria-hidden="true" className={`grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold text-white ${avatarTone(item.who)}`}>
                              {initials(item.who) || '·'}
                            </span>
                            <span className="min-w-0">
                              <span className="block text-sm text-[#1a1a1a]">
                                <span className="font-medium">{item.who}</span> {item.verb} <span className="text-[#2f6df6]">{item.title}</span>
                              </span>
                              <span className="block text-xs text-[#777]">{relativeTime(item.at)}</span>
                            </span>
                          </li>
                        ))}
                        {!activity.length && <li className="px-5 py-3 text-sm text-[#777]">{t('home.noActivity')}</li>}
                      </ul>
                    </section>
                  </div>
                </div>
              )}
            </div>

            {composerPinned && (
              <div className="sticky bottom-0 z-10 -mx-1 mt-6 bg-gradient-to-t from-white from-75% to-transparent px-1 pb-6 pt-8">
                {askComposer}
              </div>
            )}
          </div>
        )}

        {/* ---------------- LIBRARY ---------------- */}
        {activeView === 'documents' && (
          <div className="rise">
            <h2 className="text-2xl text-[#1a1a1a]">{orgName ? t('shell.libTitle', { org: orgName }) : t('nav.documents')}</h2>
            <p className="mt-1.5 text-base text-[#555]">{t('shell.libLead')}</p>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2.5" role="tablist" aria-label={t('lib.filterAria')}>
                {[
                  ['all', t('lib.filterAll'), LayoutGrid],
                  ['ready', t('lib.filterReady'), CircleCheck],
                  ['approved', t('lib.filterApproved'), BadgeCheck],
                  ['attention', t('lib.filterAttention'), TriangleAlert],
                ].map(([filter, label, Icon]) => (
                  <button
                    type="button"
                    role="tab"
                    key={filter}
                    aria-selected={documentFilter === filter}
                    onClick={() => setDocumentFilter(filter)}
                    className={`inline-flex h-[46px] items-center gap-2 rounded-xl border px-3.5 text-base transition-colors ${
                      documentFilter === filter
                        ? 'border-[#2f6df6] bg-[#2f6df6] text-white'
                        : 'border-[#e5e5e5] bg-white text-[#333] hover:bg-[#f7f7f7]'
                    }`}
                  >
                    <Icon size={19} strokeWidth={1.6} aria-hidden="true" />
                    {label}
                  </button>
                ))}
              </div>
              <div className="relative flex items-center gap-3" data-popover="sort">
                <button
                  type="button"
                  className="grid size-[46px] place-items-center rounded-xl border border-[#e5e5e5] bg-white text-[#1a1a1a] hover:bg-[#f7f7f7]"
                  aria-label={t('shell.sort')}
                  aria-haspopup="menu"
                  aria-expanded={sortOpen}
                  onClick={() => setSortOpen((open) => !open)}
                >
                  <SlidersHorizontal size={19} strokeWidth={1.6} aria-hidden="true" />
                </button>
                {sortOpen && (
                  <div role="menu" className="absolute right-0 top-[52px] z-20 w-48 rounded-xl border border-[#ececec] bg-white p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.18)]">
                    {['newest', 'oldest', 'name'].map((key) => (
                      <button
                        type="button"
                        role="menuitemradio"
                        aria-checked={docSort === key}
                        key={key}
                        className={`flex min-h-9 w-full items-center justify-between rounded-lg px-3 text-left text-sm hover:bg-[#f5f5f5] ${docSort === key ? 'text-[#2f6df6]' : 'text-[#1a1a1a]'}`}
                        onClick={() => {
                          setDocSort(key)
                          setSortOpen(false)
                        }}
                      >
                        {t(`shell.sort.${key}`)}
                        {docSort === key && <CircleCheck size={15} aria-hidden="true" />}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  className="inline-flex h-[46px] items-center gap-2 rounded-xl bg-[#111] px-5 text-base text-white transition-colors hover:bg-[#333]"
                  onClick={() => setUploadOpen(true)}
                >
                  <Plus size={20} strokeWidth={1.6} aria-hidden="true" />
                  {t('shell.addNew')}
                </button>
              </div>
            </div>

            <div className="mt-6">{renderError()}</div>

            <div>
              <div>
                {booting ? (
                  <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label={t('lib.loading')}>
                    {[0, 1, 2].map((item) => (
                      <li key={item} className="h-[136px] rounded-[20px] border border-[#ececec] p-4">
                        <div className="flex gap-3">
                          <span className="skeleton size-10 rounded-md" />
                          <div className="grid flex-1 content-center gap-2">
                            <div className="skeleton h-4 w-3/5 rounded" />
                            <div className="skeleton h-3 w-2/5 rounded" />
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : sortedDocuments.length ? (
                  <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {sortedDocuments.map((document, index) => renderDocumentCard(document, index))}
                  </ul>
                ) : (
                  <div className="max-w-xl px-1 py-12">
                    <h2 className="text-xl text-[#1a1a1a]">{documents.length ? t('lib.noMatch') : t('lib.noDocs')}</h2>
                    <p className="mt-2 text-[#555]">{documents.length ? t('lib.noMatchBody') : t('lib.noDocsBody')}</p>
                    <button
                      type="button"
                      className="mt-5 inline-flex h-[46px] items-center gap-2 rounded-xl border border-[#e5e5e5] px-4 text-base hover:bg-[#f7f7f7]"
                      onClick={() => {
                        if (documents.length) {
                          setDocumentFilter('all')
                          setDocQuery('')
                        } else setUploadOpen(true)
                      }}
                    >
                      {documents.length ? t('lib.showAll') : t('shell.addNew')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {profileOpen && (
          <div
            className="fixed inset-0 z-50 grid place-items-end bg-black/40 sm:place-items-center sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-title"
            onClick={(event) => event.target === event.currentTarget && setProfileOpen(false)}
          >
            <section className="rise max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[20px] border border-[#e5e5e5] bg-white sm:rounded-[20px]">
              <header className="flex items-center justify-between border-b border-[#e5e5e5] px-6 py-4">
                <h2 id="profile-title" className="text-xl text-[#1a1a1a]">{t('prof.title')}</h2>
                <button
                  type="button"
                  className="grid size-10 place-items-center rounded-xl border border-[#e5e5e5] hover:bg-[#f7f7f7]"
                  aria-label={t('common.cancel')}
                  onClick={() => setProfileOpen(false)}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </header>
              <form onSubmit={saveProfile} className="grid gap-4 px-6 py-5">
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-xl bg-[#1a1a1a] text-lg font-medium text-white">
                    {initials(profileForm.name || user?.name)}
                  </span>
                  <p className="min-w-0 leading-tight">
                    <span className="block truncate text-base text-[#1a1a1a]">{profileForm.name || user?.name}</span>
                    <span className="block truncate text-sm text-[#777]">
                      {t(`role.${user?.role}`)}
                      {orgName && ` · ${orgName}`}
                    </span>
                  </p>
                </div>
                <label className="grid gap-1.5 text-sm text-[#1a1a1a]">
                  {t('ws.memberName')}
                  <input className={inputClass} required maxLength={255} autoComplete="name" value={profileForm.name}
                    onChange={(event) => setProfileForm({ ...profileForm, name: event.target.value })} />
                </label>
                <label className="grid gap-1.5 text-sm text-[#1a1a1a]">
                  {t('login.email')}
                  <input className={inputClass} type="email" required maxLength={255} autoComplete="email" value={profileForm.email}
                    onChange={(event) => setProfileForm({ ...profileForm, email: event.target.value })} />
                </label>

                <fieldset className="grid gap-3 rounded-2xl border border-[#ececec] bg-[#fafafa] p-4">
                  <legend className="px-1 text-sm text-[#555]">{t('prof.passwordTitle')}</legend>
                  <p className="-mt-1 text-xs text-[#777]">{t('prof.passwordHint')}</p>
                  <label className="grid gap-1.5 text-sm text-[#1a1a1a]">
                    {t('prof.current')}
                    <input className={inputClass} type="password" autoComplete="current-password" value={profileForm.current_password}
                      required={Boolean(profileForm.password)}
                      onChange={(event) => setProfileForm({ ...profileForm, current_password: event.target.value })} />
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="grid gap-1.5 text-sm text-[#1a1a1a]">
                      {t('prof.new')}
                      <input className={inputClass} type="password" minLength={8} autoComplete="new-password" value={profileForm.password}
                        onChange={(event) => setProfileForm({ ...profileForm, password: event.target.value })} />
                    </label>
                    <label className="grid gap-1.5 text-sm text-[#1a1a1a]">
                      {t('prof.confirm')}
                      <input className={inputClass} type="password" minLength={8} autoComplete="new-password" value={profileForm.password_confirmation}
                        required={Boolean(profileForm.password)}
                        onChange={(event) => setProfileForm({ ...profileForm, password_confirmation: event.target.value })} />
                    </label>
                  </div>
                </fieldset>

                {profileError && (
                  <p role="alert" className="rounded-xl border border-[#ffc9c9] bg-[#fff5f5] px-3 py-2 text-sm text-[#c92a2a]">{profileError}</p>
                )}
                {profileNotice && (
                  <p role="status" className="rounded-xl border border-[#b2f2bb] bg-[#ebfbee] px-3 py-2 text-sm text-[#2b8a3e]">{profileNotice}</p>
                )}

                <div className="flex justify-end gap-3 pt-1">
                  <button
                    type="button"
                    className="inline-flex h-[46px] items-center rounded-xl border border-[#e5e5e5] px-4 text-base hover:bg-[#f7f7f7]"
                    onClick={() => setProfileOpen(false)}
                  >
                    {t('common.cancel')}
                  </button>
                  <button type="submit" className={primaryButton} disabled={loading === 'profile'}>
                    {loading === 'profile' && <Loader2 className="animate-spin" size={18} aria-hidden="true" />}
                    {t('prof.save')}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {uploadOpen && (
          <div
            className="fixed inset-0 z-50 grid place-items-end bg-black/40 sm:place-items-center sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="upload-title"
            onClick={(event) => event.target === event.currentTarget && setUploadOpen(false)}
          >
            <section className="rise w-full max-w-lg rounded-t-[20px] border border-[#e5e5e5] bg-white sm:rounded-[20px]">
              <header className="flex items-center justify-between border-b border-[#e5e5e5] px-6 py-4">
                <h2 id="upload-title" className="text-xl text-[#1a1a1a]">{t('lib.add')}</h2>
                <button
                  type="button"
                  className="grid size-10 place-items-center rounded-xl border border-[#e5e5e5] hover:bg-[#f7f7f7]"
                  aria-label={t('common.cancel')}
                  onClick={() => setUploadOpen(false)}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </header>
              <form onSubmit={uploadDocument} className="grid gap-4 px-6 py-5">
                <label className="grid gap-1.5 text-sm text-[#1a1a1a]">
                  {t('lib.title')} <span className="sr-only">{t('lib.optional')}</span>
                  <input
                    className="h-12 rounded-xl border border-[#e5e5e5] px-4 text-base placeholder:text-[#888] focus:border-[#2f6df6] focus:outline-none"
                    type="text"
                    placeholder={t('lib.titlePlaceholder')}
                    value={uploadTitle}
                    onChange={(event) => setUploadTitle(event.target.value)}
                  />
                </label>
                <label className="grid gap-1.5 text-sm text-[#1a1a1a]">
                  <span>
                    {t('lib.file')} <span className="text-[#777]">{t('lib.fileHint')}</span>
                  </span>
                  <input
                    className="rounded-xl border border-[#e5e5e5] p-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#111] file:px-4 file:py-2 file:text-sm file:text-white"
                    type="file"
                    accept=".pdf,.docx,.txt"
                    disabled={demo}
                    title={demo ? t('err.demo') : undefined}
                    onChange={(event) => setFile(event.target.files?.[0] || null)}
                  />
                </label>
                {renderError()}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  {user?.role === 'admin' ? (
                    <button
                      type="button"
                      className="inline-flex h-[46px] items-center gap-2 rounded-xl border border-[#e5e5e5] px-4 text-sm hover:bg-[#f7f7f7] disabled:opacity-50"
                      onClick={addSampleData}
                      disabled={loading === 'sample'}
                      title={t('lib.sampleHint')}
                    >
                      {loading === 'sample' && <Loader2 className="animate-spin" size={16} aria-hidden="true" />}
                      {loading === 'sample' ? t('lib.sampleBusy') : t('lib.sample')}
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    type="submit"
                    className="inline-flex h-[46px] items-center gap-2 rounded-xl bg-[#111] px-5 text-base text-white hover:bg-[#333] disabled:bg-[#ddd] disabled:text-[#888]"
                    disabled={!file || loading === 'upload'}
                  >
                    {loading === 'upload' ? <Loader2 className="animate-spin" size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
                    {loading === 'upload' ? t('lib.adding') : t('lib.add')}
                  </button>
                </div>
                {notice && <p className="text-sm text-[#555]" aria-live="polite">{notice}</p>}
              </form>
            </section>
          </div>
        )}

        {/* ---------------- HISTORY ---------------- */}
        {activeView === 'history' && (
          <div className="rise">
            <h2 className="text-2xl text-[#1a1a1a]">
              {chats.length ? `${chats.length} ${t(chats.length === 1 ? 'hist.title.one' : 'hist.title.other')}` : t('hist.empty')}
            </h2>
            <p className="mt-1.5 text-base text-[#555]">{t('hist.lead')}</p>

            <div className="mt-6">{renderError()}</div>

            {chats.length === 0 ? (
              <div className="rounded-[20px] border border-[#ececec] bg-white p-8">
                <h3 className="text-xl text-[#1a1a1a]">{t('hist.emptyTitle')}</h3>
                <p className="mt-2 text-[#555]">{t('hist.emptyBody')}</p>
                <button type="button" className={`${primaryButton} mt-5`} onClick={() => go('ask')}>
                  {t('hist.askFirst')} <ArrowRight size={18} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex h-[46px] min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-[#e5e5e5] bg-white px-3.5 sm:max-w-sm">
                    <Search size={18} strokeWidth={1.6} className="shrink-0 text-[#555]" aria-hidden="true" />
                    <span className="sr-only">{t('hist.search')}</span>
                    <input
                      type="search"
                      className="min-w-0 flex-1 bg-transparent text-base focus:outline-none"
                      placeholder={t('hist.search')}
                      value={histQuery}
                      onChange={(event) => {
                        setHistQuery(event.target.value)
                        setHistPage(0)
                      }}
                    />
                  </label>
                  <div className="flex flex-wrap gap-2" role="group" aria-label={t('hist.rangeAria')}>
                    {['all', 'today', 'week', 'older'].map((range) => (
                      <button
                        type="button"
                        key={range}
                        aria-pressed={histRange === range}
                        onClick={() => {
                          setHistRange(range)
                          setHistPage(0)
                        }}
                        className={`h-[46px] rounded-xl border px-3.5 text-base transition-colors ${
                          histRange === range ? 'border-[#2f6df6] bg-[#2f6df6] text-white' : 'border-[#e5e5e5] bg-white text-[#333] hover:bg-[#f7f7f7]'
                        }`}
                      >
                        {t(`hist.range.${range}`)}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="ml-auto inline-flex h-[46px] items-center gap-2 rounded-xl border border-[#e5e5e5] bg-white px-4 text-base text-[#1a1a1a] hover:bg-[#f7f7f7] disabled:opacity-50"
                    onClick={() => exportHistory(histRows)}
                    disabled={!histRows.length}
                  >
                    <Download size={18} strokeWidth={1.6} aria-hidden="true" />
                    {t('hist.export')}
                  </button>
                </div>

                {histSelected.length > 0 && (
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-[#dbe4ff] bg-[#f5f7ff] px-4 py-2.5 text-sm" role="status">
                    <span className="text-[#1a1a1a]">{t('hist.selected', { n: histSelected.length })}</span>
                    {histConfirm ? (
                      <>
                        <span className="text-[#1a1a1a]">{t('hist.deleteAsk', { n: histSelected.length })}</span>
                        <button type="button" className="font-medium text-[#c92a2a] hover:underline disabled:opacity-50" disabled={loading === 'hist-delete'} onClick={() => deleteChats(histSelected)}>
                          {loading === 'hist-delete' && <Loader2 className="mr-1 inline animate-spin" size={13} aria-hidden="true" />}
                          {t('hist.deleteYes')}
                        </button>
                        <button type="button" className="text-[#555] hover:underline" onClick={() => setHistConfirm(false)}>{t('common.cancel')}</button>
                      </>
                    ) : (
                      <>
                        <button type="button" className="inline-flex items-center gap-1.5 text-[#c92a2a] hover:underline" onClick={() => setHistConfirm(true)}>
                          <Trash2 size={14} strokeWidth={1.6} aria-hidden="true" />
                          {t('hist.delete')}
                        </button>
                        <button type="button" className="text-[#555] hover:underline" onClick={() => setHistSelected([])}>{t('ask.clearSel')}</button>
                      </>
                    )}
                    <span className="text-xs text-[#777] sm:ml-auto">{t('hist.quotaNote')}</span>
                  </div>
                )}

                <div className="mt-4 overflow-x-auto rounded-[20px] border border-[#ececec] bg-white">
                  <table className="w-full min-w-[860px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#ececec] text-[#555]">
                        <th scope="col" className="w-12 py-3 pl-5 pr-2">
                          <input
                            type="checkbox"
                            className="size-4 accent-[#2f6df6]"
                            aria-label={t('hist.selectAll')}
                            checked={histPageRows.length > 0 && histPageRows.every((chat) => histSelected.includes(chat.id))}
                            onChange={(event) => {
                              const ids = histPageRows.map((chat) => chat.id)
                              setHistConfirm(false)
                              setHistSelected((current) => (event.target.checked ? [...new Set([...current, ...ids])] : current.filter((id) => !ids.includes(id))))
                            }}
                          />
                        </th>
                        {[
                          ['question', t('hist.col.question'), 'w-[30%]'],
                          [null, t('hist.col.docs'), ''],
                          ['sources', t('hist.col.sources'), 'w-24'],
                          [null, t('hist.col.type'), 'w-40'],
                          ['asked', t('hist.col.asked'), 'w-44'],
                        ].map(([key, label, width]) => (
                          <th key={label} scope="col" className={`px-3 py-3 font-normal ${width}`} aria-sort={key && histSort.key === key ? (histSort.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                            {key ? (
                              <button
                                type="button"
                                className="inline-flex items-center gap-1 hover:text-[#1a1a1a]"
                                onClick={() => setHistSort((current) => ({ key, dir: current.key === key && current.dir === 'desc' ? 'asc' : 'desc' }))}
                              >
                                {label}
                                {histSort.key === key ? (
                                  histSort.dir === 'asc' ? <ArrowUp size={13} aria-hidden="true" /> : <ArrowDown size={13} aria-hidden="true" />
                                ) : (
                                  <ArrowUpDown size={13} className="opacity-40" aria-hidden="true" />
                                )}
                              </button>
                            ) : (
                              label
                            )}
                          </th>
                        ))}
                        <th scope="col" className="w-36 py-3 pl-3 pr-5 text-right font-normal">{t('hist.col.actions')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {histPageRows.map((chat) => {
                        const open = openChatId === chat.id
                        const picked = histSelected.includes(chat.id)
                        const titles = [...new Set((chat.citations || []).map((citation) => citation.document_title))]
                        const confirmingRow = histRowConfirm === chat.id
                        return (
                          <Fragment key={chat.id}>
                            <tr className={`border-b border-[#ececec] align-top last:border-b-0 ${picked ? 'bg-[#f5f7ff]' : 'hover:bg-[#fafafa]'}`}>
                              <td className="py-3.5 pl-5 pr-2">
                                <input
                                  type="checkbox"
                                  className="size-4 accent-[#2f6df6]"
                                  aria-label={t('hist.selectRow', { q: chat.question })}
                                  checked={picked}
                                  onChange={() => {
                                    setHistConfirm(false)
                                    setHistSelected((current) => (current.includes(chat.id) ? current.filter((id) => id !== chat.id) : [...current, chat.id]))
                                  }}
                                />
                              </td>
                              <td className="px-3 py-3.5">
                                <button type="button" className="line-clamp-2 text-left text-base text-[#1a1a1a] hover:text-[#2f6df6]" aria-expanded={open} onClick={() => setOpenChatId(open ? null : chat.id)}>
                                  {chat.question}
                                </button>
                              </td>
                              <td className="px-3 py-3.5 text-[#555]">
                                {titles.length ? (
                                  <span className="flex min-w-0 items-center gap-1.5">
                                    <span className="max-w-[220px] truncate" title={titles.join('\n')}>{titles[0]}</span>
                                    {titles.length > 1 && <span className="shrink-0 rounded-md bg-[#f1f3f5] px-1.5 text-xs text-[#555]">+{titles.length - 1}</span>}
                                  </span>
                                ) : (
                                  <span className="text-[#999]">—</span>
                                )}
                              </td>
                              <td className="px-3 py-3.5 tabular-nums text-[#1a1a1a]">{(chat.citations || []).length}</td>
                              <td className="px-3 py-3.5">
                                <span className={`${chip} ${chat.provider === 'openai' ? 'border-[#e5dbff] bg-[#f3f0ff] text-[#6741d9]' : 'border-[#e5e5e5] bg-white text-[#555]'}`}>
                                  {chat.provider === 'openai' ? <Sparkles size={13} strokeWidth={1.8} aria-hidden="true" /> : <FileText size={13} strokeWidth={1.8} aria-hidden="true" />}
                                  {chat.provider === 'openai' ? t('hist.typeAi') : t('hist.typeExtract')}
                                </span>
                              </td>
                              <td className="px-3 py-3.5 text-[#555]">
                                <span className="block text-[#1a1a1a]">{formatDay(chat.created_at, lang)}</span>
                                <span className="block text-xs tabular-nums">{formatTime(chat.created_at, lang)}</span>
                              </td>
                              <td className="py-3 pl-3 pr-5">
                                {confirmingRow ? (
                                  <span className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-sm">
                                    <button type="button" className="font-medium text-[#c92a2a] hover:underline" disabled={loading === 'hist-delete'} onClick={() => deleteChats([chat.id])}>
                                      {t('hist.deleteYes')}
                                    </button>
                                    <button type="button" className="text-[#555] hover:underline" onClick={() => setHistRowConfirm(null)}>{t('common.cancel')}</button>
                                  </span>
                                ) : (
                                  <span className="flex items-center justify-end gap-1">
                                    <button type="button" className={rowIcon} aria-label={`${open ? t('hist.hide') : t('hist.view')}: ${chat.question}`} title={open ? t('hist.hide') : t('hist.view')} aria-expanded={open} onClick={() => setOpenChatId(open ? null : chat.id)}>
                                      {open ? <ChevronUp size={17} strokeWidth={1.6} aria-hidden="true" /> : <Eye size={17} strokeWidth={1.6} aria-hidden="true" />}
                                    </button>
                                    <button
                                      type="button"
                                      className={rowIcon}
                                      aria-label={`${t('hist.askAgain')}: ${chat.question}`}
                                      title={t('hist.askAgain')}
                                      onClick={() => {
                                        go('ask')
                                        setAnswerId(null)
                                        applyStarter(chat.question, (chat.document_ids || []).filter((id) => askableDocuments.some((document) => document.id === id)))
                                      }}
                                    >
                                      <RotateCcw size={17} strokeWidth={1.6} aria-hidden="true" />
                                    </button>
                                    <button type="button" className={`${rowIcon} hover:text-[#c92a2a]`} aria-label={`${t('hist.delete')}: ${chat.question}`} title={t('hist.delete')} onClick={() => setHistRowConfirm(chat.id)}>
                                      <Trash2 size={17} strokeWidth={1.6} aria-hidden="true" />
                                    </button>
                                  </span>
                                )}
                              </td>
                            </tr>
                            {open && (
                              <tr className="border-b border-[#ececec] bg-[#fafafa] last:border-b-0">
                                <td colSpan={7} className="px-5 py-6 sm:pl-14">
                                  <Finding
                                    chat={chat}
                                    busyDocumentId={loading.startsWith('source-') ? Number(loading.slice(7)) : null}
                                    onOpenSource={viewSource}
                                  />
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        )
                      })}
                      {!histPageRows.length && (
                        <tr>
                          <td colSpan={7} className="px-5 py-10 text-center text-[#555]">{t('hist.noMatch')}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[#555]">
                  <span>
                    {histRows.length
                      ? t('hist.showing', { a: histPageSafe * HIST_PAGE + 1, b: Math.min(histRows.length, (histPageSafe + 1) * HIST_PAGE), n: histRows.length })
                      : t('hist.showingNone')}
                  </span>
                  <span className="flex items-center gap-2">
                    <button type="button" className="h-10 rounded-xl border border-[#e5e5e5] bg-white px-3.5 hover:bg-[#f7f7f7] disabled:opacity-40" disabled={histPageSafe === 0} onClick={() => setHistPage(histPageSafe - 1)}>
                      {t('hist.prev')}
                    </button>
                    <span className="tabular-nums">{histPageSafe + 1} / {histPages}</span>
                    <button type="button" className="h-10 rounded-xl border border-[#e5e5e5] bg-white px-3.5 hover:bg-[#f7f7f7] disabled:opacity-40" disabled={histPageSafe >= histPages - 1} onClick={() => setHistPage(histPageSafe + 1)}>
                      {t('hist.next')}
                    </button>
                  </span>
                </div>
              </>
            )}
          </div>
        )}

        {/* ---------------- POLICIES ---------------- */}
        {activeView === 'policies' && checks && (
          <div className="rise">
            {pageHead(
              checks.label || t('pol.eyebrow'),
              checks.title,
              <nav aria-label={t('pol.eyebrow')} className="flex flex-wrap gap-2">
                {policyList[lang].map(([key, label]) => (
                  <button
                    type="button"
                    key={key}
                    onClick={() => setPolicyKey(key)}
                    aria-current={policyKey === key ? 'page' : undefined}
                    className={`min-h-10 rounded-xl border px-4 font-mono text-xs uppercase tracking-widest transition-colors ${
                      policyKey === key ? 'border-acid bg-acid text-white' : 'border-bone/30 text-bone/80 hover:border-acid hover:text-acid'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </nav>,
            )}

            <div className="mt-10 grid gap-x-14 gap-y-10 glass rounded-[32px] p-5 text-ink sm:p-9 lg:grid-cols-[minmax(0,1fr)_320px]">
              <article>
                <p className="max-w-2xl t-lead text-ink-soft">{checks.intro}</p>
                <ol className="mt-8 max-w-2xl">
                  {checks.items.map(([title, copy], index) => (
                    <li key={title} className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-2 border-t border-rule py-5">
                      <span className="font-mono text-xs text-stamp">§{index + 1}</span>
                      <div>
                        <h2 className="t-h3 text-ink">{title}</h2>
                        <p className="mt-1 t-body text-ink-soft">{copy}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </article>

              <aside className="glass self-start rounded-[28px] p-6 text-bone lg:sticky lg:top-24">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="t-h2 text-balance text-acid">{t('pol.checklist')}</h2>
                  <span className="font-mono text-xs text-bone/60">
                    {checks.checklist.filter((_, index) => policyChecks[`${policyKey}-${index}`]).length}/
                    {checks.checklist.length}
                  </span>
                </div>
                <ul className="mt-4 grid">
                  {checks.checklist.map((item, index) => (
                    <li key={item} className="border-t border-bone/15">
                      <label className="flex min-h-12 cursor-pointer items-start gap-3 py-3 text-sm text-bone">
                        <input
                          type="checkbox"
                          className="mt-0.5 size-4.5 shrink-0 accent-acid"
                          checked={Boolean(policyChecks[`${policyKey}-${index}`])}
                          onChange={() => togglePolicyAction(policyKey, index)}
                        />
                        <span className={policyChecks[`${policyKey}-${index}`] ? 'text-bone/45 line-through' : ''}>{item}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </aside>
            </div>
          </div>
        )}

        {/* ---------------- SETTINGS ---------------- */}
        {activeView === 'settings' && (
          <div className="rise">
            <h2 className="text-2xl text-[#1a1a1a]">{user?.role === 'admin' ? t('team.title') : t('set.title')}</h2>
            <p className="mt-1.5 text-base text-[#555]">{t('team.lead', { org: orgName || 'Asal' })}</p>

            {workspace && (
              <ul className="mt-5 flex flex-wrap items-center gap-x-1 gap-y-1 rounded-2xl border border-[#ececec] bg-white p-1.5 text-sm">
                <li className="inline-flex h-9 items-center gap-2 px-3 text-[#555]">
                  <BadgeCheck size={15} strokeWidth={1.6} aria-hidden="true" />
                  {t('ws.plan', { plan: workspace.usage.plan })}
                </li>
                {[
                  ['documents', t('ws.documents')],
                  ['members', t('ws.members')],
                  ['questions', t('ws.questions')],
                ].map(([key, label]) => {
                  const { used, limit } = workspace.usage[key]
                  return (
                    <li key={key} className="inline-flex h-9 items-center gap-2 px-3 text-[#555]">
                      <span className="font-semibold tabular-nums text-[#1a1a1a]">{used}</span>
                      <span className="tabular-nums">/ {limit}</span>
                      {label}
                      <progress className="h-1.5 w-16" value={used} max={limit} aria-label={label} />
                    </li>
                  )
                })}
              </ul>
            )}

            <div className="mt-5">{renderError()}</div>

            {user?.role === 'admin' && (
              <section aria-labelledby="team-table-title">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 id="team-table-title" className="text-xl text-[#1a1a1a]">
                    {t('team.all')} <span className="text-[#888]">{members.length}</span>
                  </h3>
                  <label className="ml-auto flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border border-[#e5e5e5] bg-white px-3 sm:max-w-xs sm:flex-none sm:w-64">
                    <Search size={16} strokeWidth={1.6} className="shrink-0 text-[#555]" aria-hidden="true" />
                    <span className="sr-only">{t('team.search')}</span>
                    <input
                      type="search"
                      className="min-w-0 flex-1 bg-transparent text-sm focus:outline-none"
                      placeholder={t('team.search')}
                      value={memberQuery}
                      onChange={(event) => setMemberQuery(event.target.value)}
                    />
                  </label>
                  <button type="button" className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#111] px-4 text-sm text-white hover:bg-[#333]" onClick={() => setMemberOpen(true)}>
                    <Plus size={16} strokeWidth={1.8} aria-hidden="true" />
                    {t('ws.addMember')}
                  </button>
                </div>

                <div className="mt-4 overflow-x-auto rounded-[20px] border border-[#ececec] bg-white">
                  <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#ececec] bg-[#fafafa] text-[#555]">
                        <th scope="col" className="py-3 pl-5 pr-3 font-normal">{t('team.col.member')}</th>
                        <th scope="col" className="px-3 py-3 font-normal">{t('team.col.access')}</th>
                        <th scope="col" className="w-28 px-3 py-3 font-normal">{t('team.col.uploads')}</th>
                        <th scope="col" className="w-40 px-3 py-3 font-normal">{t('team.col.added')}</th>
                        <th scope="col" className="w-14 py-3 pl-3 pr-5"><span className="sr-only">{t('hist.col.actions')}</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleMembers.map((member) => {
                        const isMe = member.id === user?.id
                        const uploads = documents.filter((document) => document.owner?.id === member.id).length
                        return (
                          <tr key={member.id} className="border-b border-[#ececec] last:border-b-0 hover:bg-[#fafafa]">
                            <td className="py-3 pl-5 pr-3">
                              <span className="flex items-center gap-3">
                                <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold text-white ${avatarTone(member.name)}`}>
                                  {initials(member.name)}
                                </span>
                                <span className="min-w-0">
                                  <span className="flex items-center gap-2 font-medium text-[#1a1a1a]">
                                    <span className="truncate">{member.name}</span>
                                    {isMe && <span className="rounded-md bg-[#f1f3f5] px-1.5 text-xs font-normal text-[#555]">{t('team.you')}</span>}
                                  </span>
                                  <span className="block truncate text-[#777]">{member.email}</span>
                                </span>
                              </span>
                            </td>
                            <td className="px-3 py-3">
                              <span className="flex flex-wrap gap-1.5">
                                {member.role === 'admin' ? (
                                  <>
                                    <span className={`${chip} border-[#b2f2bb] bg-[#ebfbee] text-[#2b8a3e]`}>{t('role.admin')}</span>
                                    <span className={`${chip} border-[#d0ebff] bg-[#e7f5ff] text-[#1c7ed6]`}>{t('team.access.approve')}</span>
                                    <span className={`${chip} border-[#e5dbff] bg-[#f3f0ff] text-[#6741d9]`}>{t('team.access.members')}</span>
                                  </>
                                ) : (
                                  <>
                                    <span className={`${chip} border-[#d0ebff] bg-[#e7f5ff] text-[#1c7ed6]`}>{t('team.access.upload')}</span>
                                    <span className={`${chip} border-[#e5dbff] bg-[#f3f0ff] text-[#6741d9]`}>{t('team.access.ask')}</span>
                                  </>
                                )}
                              </span>
                            </td>
                            <td className="px-3 py-3 tabular-nums text-[#1a1a1a]">{uploads}</td>
                            <td className="px-3 py-3 text-[#555]">{member.created_at ? formatDate(member.created_at) : '—'}</td>
                            <td className="py-3 pl-3 pr-5 text-right">
                              {isMe && (
                                <button type="button" className={rowIcon} aria-label={t('prof.edit')} title={t('prof.edit')} onClick={openProfile}>
                                  <UserRound size={17} strokeWidth={1.6} aria-hidden="true" />
                                </button>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                      {!visibleMembers.length && (
                        <tr>
                          <td colSpan={5} className="px-5 py-8 text-center text-[#555]">{t('team.noMatch')}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            <section className="mt-6 rounded-[20px] border border-[#ececec] bg-white p-5 sm:p-6" aria-labelledby="acct-title">
              <div className="flex items-center justify-between gap-3">
                <h3 id="acct-title" className="text-xl text-[#1a1a1a]">{t('set.account')}</h3>
                <button type="button" className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#e5e5e5] px-3 text-sm hover:bg-[#f7f7f7]" onClick={openProfile}>
                  <UserRound size={16} strokeWidth={1.6} aria-hidden="true" />
                  {t('prof.edit')}
                </button>
              </div>
              <dl className="mt-4 grid gap-4 border-t border-[#ececec] pt-4 sm:grid-cols-3">
                <div>
                  <dt className="text-sm text-[#777]">{t('ws.memberName')}</dt>
                  <dd className="mt-0.5 text-base text-[#1a1a1a]">{user?.name}</dd>
                </div>
                <div>
                  <dt className="text-sm text-[#777]">{t('login.email')}</dt>
                  <dd className="mt-0.5 break-all text-base text-[#1a1a1a]">{user?.email}</dd>
                </div>
                <div>
                  <dt className="text-sm text-[#777]">{t('set.role')}</dt>
                  <dd className="mt-0.5 text-base text-[#1a1a1a]">{t(`role.${user?.role}`)}</dd>
                </div>
              </dl>
            </section>
          </div>
        )}

        {memberOpen && (
          <div
            className="fixed inset-0 z-50 grid place-items-end bg-black/40 sm:place-items-center sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="member-title"
            onClick={(event) => event.target === event.currentTarget && setMemberOpen(false)}
          >
            <section className="rise w-full max-w-lg rounded-t-[20px] border border-[#e5e5e5] bg-white sm:rounded-[20px]">
              <header className="flex items-center justify-between border-b border-[#e5e5e5] px-6 py-4">
                <h2 id="member-title" className="text-xl text-[#1a1a1a]">{t('ws.addMember')}</h2>
                <button type="button" className="grid size-10 place-items-center rounded-xl border border-[#e5e5e5] hover:bg-[#f7f7f7]" aria-label={t('common.cancel')} onClick={() => setMemberOpen(false)}>
                  <X size={18} aria-hidden="true" />
                </button>
              </header>
              <form onSubmit={addMember} className="grid gap-4 px-6 py-5">
                <p className="text-sm text-[#777]">{t('team.addLead')}</p>
                <label className="grid gap-1.5 text-sm text-[#1a1a1a]">
                  {t('ws.memberName')}
                  <input className={inputClass} required value={newMember.name} onChange={(event) => setNewMember({ ...newMember, name: event.target.value })} />
                </label>
                <label className="grid gap-1.5 text-sm text-[#1a1a1a]">
                  {t('login.email')}
                  <input className={inputClass} type="email" required value={newMember.email} onChange={(event) => setNewMember({ ...newMember, email: event.target.value })} />
                </label>
                <label className="grid gap-1.5 text-sm text-[#1a1a1a]">
                  {t('team.tempPassword')}
                  <input className={inputClass} type="password" required minLength={8} autoComplete="new-password" value={newMember.password} onChange={(event) => setNewMember({ ...newMember, password: event.target.value })} />
                </label>
                {renderError()}
                <div className="flex justify-end gap-3 pt-1">
                  <button type="button" className="inline-flex h-[46px] items-center rounded-xl border border-[#e5e5e5] px-4 text-base hover:bg-[#f7f7f7]" onClick={() => setMemberOpen(false)}>
                    {t('common.cancel')}
                  </button>
                  <button type="submit" className={primaryButton} disabled={loading === 'member'}>
                    {loading === 'member' && <Loader2 className="animate-spin" size={18} aria-hidden="true" />}
                    {t('ws.addMember')}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {toast && (
          <div role="status" className="rise fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-3 rounded-2xl bg-[#111] px-4 py-3 text-sm text-white shadow-[0_16px_40px_-12px_rgba(0,0,0,0.5)]">
            <CircleCheck size={18} className="shrink-0 text-[#69db7c]" aria-hidden="true" />
            <span className="min-w-0 flex-1">{toast}</span>
            <button type="button" className="grid size-7 shrink-0 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white" aria-label={t('common.dismiss')} onClick={() => setToast('')}>
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        )}

        {/* ---------------- LEARN ---------------- */}
        {activeView === 'learn' && (
          <div className="rise">
            {pageHead(t('nav.learn'), learnText[lang].title)}
            <LearnPage api={api} />
          </div>
        )}
        </main>
      </div>

      {source && (
        <div
          className="fixed inset-0 z-50 grid place-items-end bg-ink/45 backdrop-blur-sm sm:place-items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="source-title"
          onClick={(event) => event.target === event.currentTarget && closeSource()}
        >
          <section className="rise flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[20px] border border-[#e5e5e5] bg-white text-ink sm:rounded-[20px]">
            <header className="flex items-start justify-between gap-4 border-b border-ink px-5 py-5 sm:px-8">
              <div className="min-w-0">
                <p className={monoLabel}>
                  {t('src.eyebrow')} ·{' '}
                  {source.citation.page ? `${t('common.page').toLowerCase()} ${source.citation.page}` : `${t('common.section')} ${source.citation.chunk_index + 1}`}
                </p>
                <h2 id="source-title" className="mt-1 t-h2 text-ink">
                  {source.document.title}
                </h2>
              </div>
              <button
                type="button"
                ref={closeSourceRef}
                className="grid size-11 shrink-0 place-items-center rounded-xl border border-ink text-ink transition-colors hover:bg-ink hover:text-sheet"
                onClick={closeSource}
                aria-label={t('src.close')}
              >
                <X size={18} />
              </button>
            </header>

            <div className="overflow-y-auto px-5 py-6 sm:px-8">
              <blockquote className="rounded-r-xl border-l-4 border-stamp bg-mark/40 py-3 pl-5 pr-4 t-passage text-ink">
                {highlightKeywords(source.citation.chunk, source.question)}
              </blockquote>
              {source.document.mime_type === 'application/pdf' && sourceFileUrl && (
                <iframe
                  className="mt-6 h-[50vh] w-full rounded-xl border border-rule bg-sheet"
                  src={`${sourceFileUrl}${source.citation.page ? `#page=${source.citation.page}` : ''}`}
                  title={`${source.document.title}, ${t('common.page').toLowerCase()} ${source.citation.page || 1}`}
                />
              )}
            </div>

            <footer className="flex flex-col gap-3 border-t border-rule px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
              <p className="truncate font-mono text-xs text-faint">{source.document.original_name}</p>
              <button type="button" className={primaryButton} onClick={openOriginal}>
                <ExternalLink size={16} aria-hidden="true" />
                {t('src.openOriginal')}{source.citation.page ? `, ${t('common.page').toLowerCase()} ${source.citation.page}` : ''}
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  )
}

export default App

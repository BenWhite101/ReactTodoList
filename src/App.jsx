import React, {useState, useRef, useEffect, useLayoutEffect} from 'react';
import { v4 as uuidv4 } from 'uuid'
import TodoList from './TodoList'
import { applyOps, isValidTodos, isValidAisles, LIMITS } from './listOps'
import { AISLES, aisleForTodo, findProduceTodo, normalizeName } from './aisles'
import GroupedTodoList from './GroupedTodoList'
import useSharedList from './useSharedList'
import groceryData from './groceryItems.json'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Apple01Icon,
  BananaIcon,
  BirthdayCakeIcon,
  Bread01Icon,
  Bread03Icon,
  Bread04Icon,
  BroccoliIcon,
  BubbleTea01Icon,
  CarrotIcon,
  CheeseIcon,
  ChickenThighsIcon,
  ChocolateIcon,
  CleanIcon,
  CleaningBucketIcon,
  Coffee01Icon,
  CookieIcon,
  CornIcon,
  CottonCandyIcon,
  CroissantIcon,
  DetergentIcon,
  DoughnutIcon,
  EggsIcon,
  FishFoodIcon,
  GrapesIcon,
  HotdogIcon,
  JarIcon,
  MedicineBottle01Icon,
  MilkBottleIcon,
  MilkCartonIcon,
  MilkCoconutIcon,
  MilkOatIcon,
  MushroomIcon,
  NoodlesIcon,
  NutIcon,
  OrangeIcon,
  PiggyBankIcon,
  PopcornIcon,
  PumpkinIcon,
  RiceBowl01Icon,
  RiceBowl02Icon,
  SausageIcon,
  SodaCanIcon,
  SteakIcon,
  Taco01Icon,
  TeaIcon,
  WaterEnergyIcon,
  WatermelonIcon,
  YogurtIcon
} from '@hugeicons/core-free-icons'

const LOCAL_STORAGE_KEY = 'todoApp.todos'
const LOCAL_STORAGE_THEME_KEY = 'todoApp.theme'
const LOCAL_STORAGE_STATE_KEY = 'todoApp.state'
const LOCAL_STORAGE_BACKUP_KEY = 'todoApp.state.backup'
const STORAGE_VERSION = 1
const THEMES = [
  { id: 'purple', label: 'Purple' },
  { id: 'orange', label: 'Orange' },
  { id: 'green', label: 'Green' },
  { id: 'blue', label: 'Blue' },
  { id: 'coral', label: 'Coral Raspberry' },
  { id: 'black', label: 'Black' },
  { id: 'white', label: 'White' }
]
// Header colour per theme, used for the mobile browser bar (<meta name="theme-color">)
const THEME_COLORS = {
  purple: '#8b08f7',
  orange: '#FB8C00',
  green: '#4CAF50',
  blue: '#626fc1',
  coral: '#e0522f',
  black: '#111111',
  white: '#ffffff'
}
const GROCERY_ICON_MAP = {
  Apple01Icon,
  BananaIcon,
  BirthdayCakeIcon,
  Bread01Icon,
  Bread03Icon,
  Bread04Icon,
  BroccoliIcon,
  BubbleTea01Icon,
  CarrotIcon,
  CheeseIcon,
  ChickenThighsIcon,
  ChocolateIcon,
  CleanIcon,
  CleaningBucketIcon,
  Coffee01Icon,
  CookieIcon,
  CornIcon,
  CottonCandyIcon,
  CroissantIcon,
  DetergentIcon,
  DoughnutIcon,
  EggsIcon,
  FishFoodIcon,
  GrapesIcon,
  HotdogIcon,
  JarIcon,
  MedicineBottle01Icon,
  MilkBottleIcon,
  MilkCartonIcon,
  MilkCoconutIcon,
  MilkOatIcon,
  MushroomIcon,
  NoodlesIcon,
  NutIcon,
  OrangeIcon,
  PiggyBankIcon,
  PopcornIcon,
  PumpkinIcon,
  RiceBowl01Icon,
  RiceBowl02Icon,
  SausageIcon,
  SodaCanIcon,
  SteakIcon,
  Taco01Icon,
  TeaIcon,
  WaterEnergyIcon,
  WatermelonIcon,
  YogurtIcon
}

function loadState() {
  const fallback = { todos: [], aisles: {}, theme: 'purple', activeList: 'local', listView: 'standard' }
  let parsed = null
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_STATE_KEY)
    if (raw) parsed = JSON.parse(raw)
  } catch (e) {
    parsed = null
  }

  if (parsed && parsed.version === STORAGE_VERSION) {
    const nextTodos = isValidTodos(parsed.todos) ? parsed.todos : fallback.todos
    const nextTheme = THEMES.some(themeOption => themeOption.id === parsed.theme) ? parsed.theme : fallback.theme
    const nextActiveList = parsed.activeList === 'shared' ? 'shared' : 'local'
    return {
      todos: nextTodos,
      aisles: isValidAisles(parsed.aisles) ? parsed.aisles : fallback.aisles,
      theme: nextTheme,
      activeList: nextActiveList,
      listView: parsed.listView === 'aisles' ? 'aisles' : fallback.listView
    }
  }

  // Migration from legacy keys
  let legacyTodos = null
  let legacyTheme = null
  try {
    const rawTodos = localStorage.getItem(LOCAL_STORAGE_KEY)
    if (rawTodos) legacyTodos = JSON.parse(rawTodos)
  } catch (e) {
    legacyTodos = null
  }
  legacyTheme = localStorage.getItem(LOCAL_STORAGE_THEME_KEY)
  if (!THEMES.some(themeOption => themeOption.id === legacyTheme)) {
    legacyTheme = fallback.theme
  }

  const migratedTodos = isValidTodos(legacyTodos) ? legacyTodos : fallback.todos
  return { ...fallback, todos: migratedTodos, theme: legacyTheme || fallback.theme }
}

function App() {
  // Read saved state before the first render so the saved theme and list show immediately
  // (and the save effect never writes an empty list over the stored one)
  const [initialState] = useState(loadState)
  // This phone's own list: items plus its aisle corrections
  const [localList, setLocalList] = useState(() => ({ todos: initialState.todos, aisles: initialState.aisles }))
  const todoNameRef = useRef() // Give access to input element
  const [lastAdded, setLastAdded] = useState(null) // { id } of the item to scroll to
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuClosing, setMenuClosing] = useState(false)
  const [menuScreen, setMenuScreen] = useState('root')
  const [expandedGroups, setExpandedGroups] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [theme, setTheme] = useState(initialState.theme)
  const [activeList, setActiveList] = useState(initialState.activeList)
  const [listView, setListView] = useState(initialState.listView)
  const [aislePickerTodo, setAislePickerTodo] = useState(null)
  const [passcodeInput, setPasscodeInput] = useState('')
  const [passcodeError, setPasscodeError] = useState('')
  const [joining, setJoining] = useState(false)
  const closeTimerRef = useRef(null)
  const groceryGroups = groceryData.groups || []

  const shared = useSharedList(activeList === 'shared')
  const isShared = activeList === 'shared'
  // The list on screen: this phone's own list, or the shared one
  const currentTodos = isShared ? shared.todos : localList.todos
  const currentAisles = isShared ? shared.aisles : localList.aisles

  // Every change to a list goes through here as ops (see listOps.js)
  function dispatch(ops) {
    if (isShared) {
      shared.apply(ops)
    } else {
      setLocalList(prevList => applyOps(prevList, ops))
    }
  }

  // Persist this phone's list, theme and which list is open (the shared list is cached separately)
  useEffect(() => {
    const nextState = {
      version: STORAGE_VERSION,
      todos: localList.todos,
      aisles: localList.aisles,
      theme,
      activeList,
      listView,
      updatedAt: new Date().toISOString()
    }
    try {
      localStorage.setItem(LOCAL_STORAGE_STATE_KEY, JSON.stringify(nextState))
    } catch (e) {
      // Fallback to backup on write failure
      try {
        localStorage.setItem(LOCAL_STORAGE_BACKUP_KEY, JSON.stringify(nextState))
      } catch (backupError) {
        // Ignore backup failures
      }
    }
  }, [localList, theme, activeList, listView])
  // Layout effect so the theme class is applied before the browser paints
  useLayoutEffect(() => {
    document.body.className = theme
    const themeColorMeta = document.querySelector('meta[name="theme-color"]')
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', THEME_COLORS[theme] || THEME_COLORS.purple)
    }
  }, [theme])

  useEffect(() => {
    if (!lastAdded) return
    const el = document.getElementById(`todo-${lastAdded.id}`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
    if (todoNameRef.current) {
      todoNameRef.current.focus()
    }
  }, [lastAdded])


  function toggleTodo(id){
    const todo = currentTodos.find(item => item.id === id)
    if (!todo) return
    dispatch([{ type: 'setComplete', id, complete: !todo.complete }])
  }

  function updateTodoName(id, name) {
    dispatch([{ type: 'rename', id, name: name.slice(0, LIMITS.maxNameLength) }])
  }

  function handleEditSubmit() {
    if (todoNameRef.current) {
      todoNameRef.current.focus()
    }
  }

  function handleAddTodo(e) {
    const name = todoNameRef.current.value.trim()
    if (name === '') return
    // Already on the list: show that one instead of adding a second, unticking it if needed
    const existing = currentTodos.find(todo => todo.name.toLowerCase() === name.toLowerCase())
    const id = existing ? existing.id : uuidv4()
    if (!existing) {
      dispatch([{ type: 'add', id, name: name.slice(0, LIMITS.maxNameLength) }])
    } else if (existing.complete) {
      dispatch([{ type: 'setComplete', id, complete: false }])
    }
    setLastAdded({ id })
    todoNameRef.current.value = ''
    todoNameRef.current.focus();
  }

  function handleClearTodos() {
    dispatch([{ type: 'clearDone', ids: currentTodos.filter(todo => todo.complete).map(todo => todo.id) }])
  }


  function handleInputKeyDown(e) {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleAddTodo()
    }
  }

  function openMenu() {
    setMenuClosing(false)
    setMenuOpen(true)
  }

  function closeMenu() {
    setMenuClosing(true)
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
    }
    closeTimerRef.current = setTimeout(() => {
      setMenuOpen(false)
      setMenuClosing(false)
      setMenuScreen('root')
    }, 250)
  }

  function toggleMenu() {
    if (menuOpen && !menuClosing) {
      closeMenu()
    } else {
      openMenu()
    }
  }

  function handleNewList() {
    // Easy to hit by accident on a phone, so confirm before wiping a non-empty list
    const message = isShared
      ? 'Start a new shared list? This removes every item for both of you.'
      : 'Start a new list? This removes every item.'
    if (currentTodos.length > 0 && !window.confirm(message)) return
    dispatch([{ type: 'clearAll', ids: currentTodos.map(todo => todo.id) }])
    closeMenu()
  }

  function openThemeMenu() {
    setMenuScreen('theme')
  }

  function handleThemeSelect(nextTheme) {
    setTheme(nextTheme)
    closeMenu()
  }

  function openSelectItemsMenu() {
    setMenuScreen('select')
  }

  function toggleListView() {
    setListView(view => (view === 'aisles' ? 'standard' : 'aisles'))
  }

  // Remembers the chosen aisle for this item name on the current list (shared corrections
  // are stored with the shared list, so both phones learn them)
  function chooseAisle(aisleId) {
    const todo = aislePickerTodo
    setAislePickerTodo(null)
    if (!todo) return
    const automatic = aisleForTodo(todo, {})
    dispatch([{ type: 'setAisle', key: normalizeName(todo.name), aisle: aisleId === automatic ? null : aisleId }])
  }

  useEffect(() => {
    if (!aislePickerTodo) return undefined
    const closeOnEscape = e => { if (e.key === 'Escape') setAislePickerTodo(null) }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [aislePickerTodo])

  function handleMenuBack() {
    setMenuScreen('root')
  }

  function openPasscodeScreen() {
    setPasscodeError('')
    setPasscodeInput('')
    setMenuScreen('shared')
    if (!menuOpen || menuClosing) openMenu()
  }

  function showList(nextList) {
    if (nextList === 'shared' && (!shared.hasPasscode || shared.status === 'unauthorized')) {
      openPasscodeScreen()
      return
    }
    setActiveList(nextList)
    if (menuOpen) closeMenu()
  }

  function handleHeaderListClick() {
    if (isShared && shared.status === 'unauthorized') {
      openPasscodeScreen()
      return
    }
    showList(isShared ? 'local' : 'shared')
  }

  async function handleJoinShared(e) {
    if (e) e.preventDefault()
    if (joining) return
    setJoining(true)
    setPasscodeError('')
    const result = await shared.join(passcodeInput)
    setJoining(false)
    if (result.ok) {
      setPasscodeInput('')
      setActiveList('shared')
      closeMenu()
      return
    }
    const messages = {
      unauthorized: "That passcode didn't work. Check it and try again.",
      not_configured: "The shared list isn't set up yet. Add SHARED_LIST_PASSCODE in Netlify first.",
      offline: "You're offline. Connect to the internet and try again.",
      error: "Couldn't reach the shared list. Try again in a moment."
    }
    setPasscodeError(messages[result.problem] || messages.error)
  }

  function toggleGroceryItem(groupId, item) {
    const existing = findProduceTodo(currentTodos, item)
    if (existing) {
      dispatch([{ type: 'remove', id: existing.id }])
      return
    }
    // The same id on both phones stops them both adding it, unless a renamed item still has it
    let id = `grocery:${groupId}:${item.id}`
    if (currentTodos.some(todo => todo.id === id)) id = `${id}:${uuidv4()}`
    dispatch([{ type: 'add', id, name: item.name, source: 'grocery' }])
  }

  function toggleGroup(groupId) {
    setExpandedGroups(prev => {
      if (prev.includes(groupId)) {
        return prev.filter(id => id !== groupId)
      }
      return [...prev, groupId]
    })
  }

  function openAllGroups() {
    setExpandedGroups(groceryGroups.map(group => group.id))
  }

  const normalizedSearch = searchTerm.trim().toLowerCase()
  const hasSearch = normalizedSearch.length > 0
  const filteredGroups = groceryGroups
    .map(group => {
      const items = hasSearch
        ? group.items.filter(item => item.name.toLowerCase().includes(normalizedSearch))
        : group.items
      return { ...group, items }
    })
    .filter(group => (hasSearch ? group.items.length > 0 : true))

  const menuTitle = (() => {
    if (menuScreen === 'theme') return 'Choose theme'
    if (menuScreen === 'select') return 'Produce List'
    if (menuScreen === 'shared') return 'Shared list'
    return 'Menu'
  })()

  const menuIndex = (() => {
    if (menuScreen === 'theme') return 1
    if (menuScreen === 'select') return 2
    if (menuScreen === 'shared') return 3
    return 0
  })()

  // Shown in a bar under the header, only when the shared list needs attention
  const sharedProblem = (() => {
    if (!isShared) return ''
    if (shared.status === 'offline') {
      return shared.pendingCount > 0
        ? "You're offline. Your changes will sync when you're back online."
        : shared.loaded
          ? "You're offline. Showing the last saved shared list."
          : "You're offline. The shared list will load when you're back online."
    }
    if (shared.status === 'unauthorized') return 'The shared passcode has changed.'
    if (shared.status === 'not_configured') return "The shared list isn't set up yet."
    if (shared.status === 'error') return "Can't connect to the shared list right now."
    return ''
  })()
  const sharedEmptyMessage = (() => {
    if (shared.status === 'loading' || shared.status === 'idle') return 'Loading the shared list…'
    if (!shared.loaded) return "The shared list hasn't loaded on this phone yet."
    return 'The shared list is empty. Anything you add here shows up on both phones.'
  })()
  const itemsLeft = currentTodos.filter(todo => !todo.complete).length

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current)
      }
    }
  }, [])

 
  
 
  return (
    <>
    <header className="app-header">
      <button
        className="menu-trigger"
        onClick={toggleMenu}
        aria-expanded={menuOpen}
        aria-haspopup="true"
        aria-label="Open menu"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4 6h16v2H4V6zm0 5h16v2H4v-2zm0 5h16v2H4v-2z" />
        </svg>
      </button>
      <h1>Shopix</h1>
      {/* Count badge doubles as the list indicator: tap it to switch lists */}
      <button
        type="button"
        className={`amount ${isShared ? 'is-shared' : ''}`}
        onClick={handleHeaderListClick}
        aria-label={isShared
          ? `${itemsLeft} left on the shared list. Switch to my list`
          : `${itemsLeft} left on my list. Switch to the shared list`}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          {isShared ? (
            <path d="M16 11a3 3 0 100-6 3 3 0 000 6zm-8 0a3 3 0 100-6 3 3 0 000 6zm0 2c-2.7 0-6 1.3-6 3.5V19h12v-2.5C14 14.3 10.7 13 8 13zm8 0c-.4 0-.8 0-1.2.1 1.3.9 2.2 2 2.2 3.4V19h5v-2.5c0-2.2-3.3-3.5-6-3.5z" />
          ) : (
            <path d="M12 12a4 4 0 100-8 4 4 0 000 8zm0 2c-3.3 0-8 1.7-8 4.5V20h16v-1.5c0-2.8-4.7-4.5-8-4.5z" />
          )}
        </svg>
        <span>{itemsLeft}</span> left
      </button>
    </header>
      {menuOpen && (
        <>
          <div className={`menu-backdrop ${menuClosing ? 'closing' : ''}`} onClick={toggleMenu}></div>
          <div className={`menu-panel ${menuClosing ? 'closing' : ''}`}>
            <div className="menu-panel-header">
              {menuScreen !== 'root' && (
                <button className="menu-back" onClick={handleMenuBack} aria-label="Back">
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z" />
                  </svg>
                </button>
              )}
              <span>{menuTitle}</span>
              <button className="menu-close" onClick={toggleMenu} aria-label="Close menu">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M18.3 5.71L12 12l6.3 6.29-1.41 1.42L10.59 13.4 4.29 19.71 2.88 18.3 9.18 12 2.88 5.71 4.29 4.29l6.3 6.3 6.29-6.3 1.42 1.42z" />
                </svg>
              </button>
            </div>
            <div className="menu-panel-body">
              <div className="menu-panel-track" style={{ transform: `translateX(-${menuIndex * 100}%)` }}>
                <div className="menu-view menu-view-root">
                  <div className="list-toggle" role="group" aria-label="Which list to show">
                    <button
                      type="button"
                      className={`list-toggle-option ${!isShared ? 'active' : ''}`}
                      aria-pressed={!isShared}
                      onClick={() => showList('local')}
                    >
                      My list
                    </button>
                    <button
                      type="button"
                      className={`list-toggle-option ${isShared ? 'active' : ''}`}
                      aria-pressed={isShared}
                      onClick={() => showList('shared')}
                    >
                      Shared list
                    </button>
                  </div>
                  <button
                    type="button"
                    className="menu-item menu-item-switch"
                    role="switch"
                    aria-checked={listView === 'aisles'}
                    onClick={toggleListView}
                  >
                    <span className="menu-item-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" focusable="false">
                        <path d="M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v4H4zM14 15h6v4h-6z" />
                      </svg>
                    </span>
                    <span className="menu-item-label">Group by aisle</span>
                    <span className={`switch ${listView === 'aisles' ? 'on' : ''}`} aria-hidden="true">
                      <span className="switch-thumb"></span>
                    </span>
                  </button>
                  <button className="menu-item" onClick={handleNewList}>
                    <span className="menu-item-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" focusable="false">
                        <path d="M12 5v14m-7-7h14" />
                      </svg>
                    </span>
                    <span className="menu-item-label">New List</span>
                  </button>
                  <button className="menu-item menu-item-next" onClick={openSelectItemsMenu}>
                    <span className="menu-item-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" focusable="false">
                        <path d="M4 6h10M4 12h10M4 18h10M18 7l2 2-3.5 3.5-2-2L18 7z" />
                      </svg>
                    </span>
                    <span className="menu-item-label">Produce List</span>
                    <span className="menu-item-right">
                      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <path d="M9 6l1.4-1.4L18.8 12l-8.4 7.4L9 18l6-6z" />
                      </svg>
                    </span>
                  </button>
                  <button className="menu-item menu-item-next" onClick={openThemeMenu}>
                    <span className="menu-item-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" focusable="false">
                        <path d="M12 3a9 9 0 109 9h-9z" />
                      </svg>
                    </span>
                    <span className="menu-item-label">Change Theme</span>
                    <span className="menu-item-right">
                      <span className="menu-item-meta">
                        {THEMES.find(themeOption => themeOption.id === theme)?.label || 'Purple'}
                      </span>
                      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <path d="M9 6l1.4-1.4L18.8 12l-8.4 7.4L9 18l6-6z" />
                      </svg>
                    </span>
                  </button>
                </div>
                <div className="menu-view menu-view-theme">
                  <div className="menu-theme-list">
                    {THEMES.map((item) => (
                      <button
                        key={item.id}
                        className={`menu-item ${theme === item.id ? 'menu-item-active' : ''}`}
                        onClick={() => handleThemeSelect(item.id)}
                      >
                        <span className={`theme-dot ${item.id}`}></span>
                        {item.label}
                        {theme === item.id && (
                          <span className="menu-item-check" aria-hidden="true">
                            <svg viewBox="0 0 24 24" focusable="false">
                              <path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z" />
                            </svg>
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="menu-view menu-view-select">
                  <div className="scroll">
                  <div className="menu-select-controls">
                    <div className="menu-search">
                      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <path d="M11 4a7 7 0 015.6 11.2l3.6 3.6-1.4 1.4-3.6-3.6A7 7 0 1111 4zm0 2a5 5 0 100 10 5 5 0 000-10z" />
                      </svg>
                      <input
                        type="text"
                        placeholder="Search"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                    <button className="menu-open-all" onClick={openAllGroups}>Open All</button>
                  </div>
                  <div className="menu-group-list">
                    {filteredGroups.map(group => {
                      const isExpanded = hasSearch || expandedGroups.includes(group.id)
                      return (
                        <div key={group.id} className="menu-group">
                          <button className="menu-group-header" onClick={() => toggleGroup(group.id)}>
                            <span>{group.name}</span>
                            <span className={`menu-group-chevron ${isExpanded ? 'open' : ''}`}>
                              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                                <path d="M6 9l6 6 6-6" />
                              </svg>
                            </span>
                          </button>
                          {isExpanded && (
                            <div className="menu-item-grid">
                              {group.items.map(item => {
                                const isSelected = Boolean(findProduceTodo(currentTodos, item))
                                return (
                                  <button
                                    key={item.id}
                                    className={`menu-square ${isSelected ? 'selected' : ''}`}
                                    onClick={() => toggleGroceryItem(group.id, item)}
                                  >
                                    <span className="menu-square-icon" aria-hidden="true">
                                      {item.icon && GROCERY_ICON_MAP[item.icon] ? (
                                        <HugeiconsIcon icon={GROCERY_ICON_MAP[item.icon]} size={28} color="currentColor" />
                                      ) : (
                                        <svg className="menu-square-fallback" viewBox="0 0 24 24" focusable="false">
                                          <path d="M7 6h10l2 6v7a1 1 0 01-1 1h-1a1 1 0 01-1-1v-1H8v1a1 1 0 01-1 1H6a1 1 0 01-1-1v-7l2-6zm1.2 2L7 12h10l-1.2-4H8.2z" />
                                        </svg>
                                      )}
                                    </span>
                                    <span className="menu-square-label">{item.name}</span>
                                    {isSelected && (
                                      <span className="menu-square-check" aria-hidden="true">
                                        <svg viewBox="0 0 24 24" focusable="false">
                                          <path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z" />
                                        </svg>
                                      </span>
                                    )}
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
                </div>
                <div className="menu-view menu-view-shared">
                  <form className="shared-join" onSubmit={handleJoinShared}>
                    <p className="shared-join-intro">
                      One list you can both edit from your phones. Enter the shared passcode once and this phone will remember it.
                    </p>
                    <label className="shared-join-label" htmlFor="shared-passcode">Passcode</label>
                    <input
                      id="shared-passcode"
                      className="shared-join-input"
                      type="password"
                      value={passcodeInput}
                      onChange={(e) => setPasscodeInput(e.target.value)}
                      autoComplete="off"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      enterkeyhint="go"
                    />
                    {passcodeError && <p className="shared-join-error" role="alert">{passcodeError}</p>}
                    <button type="submit" className="shared-join-button" disabled={joining || !passcodeInput.trim()}>
                      {joining ? 'Checking…' : 'Join shared list'}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    {sharedProblem && (
      <div className="sync-banner" role="status">
        <span>{sharedProblem}</span>
        {shared.status === 'unauthorized' && (
          <button type="button" className="sync-banner-action" onClick={openPasscodeScreen}>Enter passcode</button>
        )}
      </div>
    )}
    <div className="todoList">
      {isShared && currentTodos.length === 0 && (
        <p className="list-empty">{sharedEmptyMessage}</p>
      )}
      {listView === 'aisles' ? (
        <GroupedTodoList
          todos={currentTodos}
          aisles={currentAisles}
          toggleTodo={toggleTodo}
          updateTodoName={updateTodoName}
          onEditSubmit={handleEditSubmit}
          onLongPress={setAislePickerTodo}
        />
      ) : (
        <TodoList
          todos={currentTodos}
          toggleTodo={toggleTodo}
          updateTodoName={updateTodoName}
          onEditSubmit={handleEditSubmit}
        />
      )}
    </div>
    {aislePickerTodo && (
      <div className="sheet-backdrop" onClick={() => setAislePickerTodo(null)}>
        <div
          className="sheet"
          role="dialog"
          aria-modal="true"
          aria-label={`Choose an aisle for ${aislePickerTodo.name}`}
          onClick={(e) => e.stopPropagation()}
        >
          <p className="sheet-title">Move “{aislePickerTodo.name}” to…</p>
          <div className="sheet-options">
            {AISLES.map(aisle => {
              const isCurrent = aisleForTodo(aislePickerTodo, currentAisles) === aisle.id
              return (
                <button
                  key={aisle.id}
                  type="button"
                  className={`sheet-option ${isCurrent ? 'active' : ''}`}
                  aria-pressed={isCurrent}
                  onClick={() => chooseAisle(aisle.id)}
                >
                  {aisle.name}
                </button>
              )
            })}
          </div>
          <p className="sheet-note">
            {isShared ? 'Both phones will remember this.' : 'This phone will remember this.'}
          </p>
          <button type="button" className="sheet-cancel" onClick={() => setAislePickerTodo(null)}>Cancel</button>
        </div>
      </div>
    )}
    <div className="toolbar">
    
      <input
        id="enterTodo"
        ref={todoNameRef}
        onKeyDown={handleInputKeyDown}
        type="text"
        placeholder="Add an item…"
        aria-label="Add an item"
        enterkeyhint="done"
        autoComplete="off"
      />

      <div className="actions">
        
        <button className="btn clear" onClick={handleClearTodos} disabled={!currentTodos.some(todo => todo.complete)}>Clear done</button>
        <button className="btn add" onClick={handleAddTodo}>Add</button>
      </div>
      
    </div>

    
    
    </>
    )
}

export default App;

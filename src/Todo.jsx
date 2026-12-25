import React, { useEffect, useRef, useState } from 'react'

const LONG_PRESS_MS = 500
const MOVE_TOLERANCE_PX = 10

export default function Todo({todo, toggleTodo, updateTodoName, onEditSubmit, onLongPress}) {
    const [isEditing, setIsEditing] = useState(false)
    const nameRef = useRef(null)
    const pressRef = useRef({ timer: null, x: 0, y: 0, fired: false })

    // Press and hold (or right-click) a row to open its options, e.g. choosing an aisle
    function cancelPress() {
        clearTimeout(pressRef.current.timer)
        pressRef.current.timer = null
    }

    function firePress() {
        cancelPress()
        if (pressRef.current.fired) return
        pressRef.current.fired = true
        if (navigator.vibrate) navigator.vibrate(10)
        onLongPress(todo)
    }

    function handlePointerDown(e) {
        // A new press: any earlier long press is over, even if no click followed it
        pressRef.current.fired = false
        if (!onLongPress || isEditing || e.button > 0 || e.target.closest('.edit-btn')) return
        pressRef.current.x = e.clientX
        pressRef.current.y = e.clientY
        cancelPress()
        pressRef.current.timer = setTimeout(firePress, LONG_PRESS_MS)
    }

    function handlePointerMove(e) {
        if (!pressRef.current.timer) return
        const dx = Math.abs(e.clientX - pressRef.current.x)
        const dy = Math.abs(e.clientY - pressRef.current.y)
        if (dx > MOVE_TOLERANCE_PX || dy > MOVE_TOLERANCE_PX) cancelPress() // scrolling, not holding
    }

    function handleContextMenu(e) {
        if (!onLongPress || isEditing) return
        e.preventDefault()
        firePress()
    }

    // The tap that ends a long press shouldn't also tick the item
    function handleClickCapture(e) {
        if (!pressRef.current.fired) return
        pressRef.current.fired = false
        e.preventDefault()
        e.stopPropagation()
    }

    useEffect(() => cancelPress, [])

    function handleTodoClick() {
        toggleTodo(todo.id)
        //call toggleTodo with the id of the todo clicked
    }

    function commitEdit(shouldFocusInput) {
        if (!nameRef.current) return
        const nextName = nameRef.current.textContent.trim()
        if (nextName === '') {
            nameRef.current.textContent = todo.name
        } else if (nextName !== todo.name) {
            updateTodoName(todo.id, nextName)
        }
        setIsEditing(false)
        if (shouldFocusInput && onEditSubmit) onEditSubmit()
    }

    function handleEditClick() {
        setIsEditing(true)
    }

    function handleNameKeyDown(e) {
        if (e.key === 'Enter') {
            e.preventDefault()
            commitEdit(true)
        }
    }

    function handleNameBlur() {
        if (isEditing) commitEdit(false)
    }

    useEffect(() => {
        if (!isEditing || !nameRef.current) return
        const el = nameRef.current
        el.focus()
        const range = document.createRange()
        range.selectNodeContents(el)
        range.collapse(false)
        const selection = window.getSelection()
        if (selection) {
            selection.removeAllRanges()
            selection.addRange(range)
        }
    }, [isEditing])

    function handleNameClick() {
        // The name is outside the checkbox label so taps while editing only move the caret
        if (!isEditing) toggleTodo(todo.id)
    }

    return (
        <div
            className={`todo ${todo.complete ? 'complete' : ''} ${onLongPress ? 'has-options' : ''}`}
            id={`todo-${todo.id}`}
        >
            <div
                className="todo-row"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={cancelPress}
                onPointerCancel={cancelPress}
                onPointerLeave={cancelPress}
                onContextMenu={handleContextMenu}
                onClickCapture={handleClickCapture}
            >
                <label className="todo-check">
                    <input
                        type="checkbox"
                        onChange={handleTodoClick}
                        checked={todo.complete}
                        aria-label={todo.name}
                    />
                </label>
                <span
                    ref={nameRef}
                    contentEditable={isEditing}
                    suppressContentEditableWarning={true}
                    className="name"
                    onClick={handleNameClick}
                    onKeyDown={handleNameKeyDown}
                    onBlur={handleNameBlur}
                >
                    {todo.name}
                </span>
                <button className="edit-btn" type="button" onClick={handleEditClick} aria-label={`Edit ${todo.name}`}>
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zm2.92 2.83H5v-.92l8.48-8.48.92.92-8.48 8.48zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.8 1.8 3.75 3.75 1.8-1.8z"/>
                    </svg>
                </button>
            </div>
        </div>
    )
}

import React from 'react'
import TodoList from './TodoList'
import { groupByAisle } from './aisles'

// The list grouped under aisle headings, with ticked items in a "Done" section at the end
export default function GroupedTodoList({ todos, aisles, onLongPress, ...todoProps }) {
    const { sections, done } = groupByAisle(todos, aisles)

    return (
        <>
            {sections.map(({ aisle, todos: aisleTodos }) => (
                <section key={aisle.id} className="aisle-section" aria-label={aisle.name}>
                    <h2 className="aisle-heading">
                        <span>{aisle.name}</span>
                        <span className="aisle-count">{aisleTodos.length}</span>
                    </h2>
                    <TodoList todos={aisleTodos} onLongPress={onLongPress} {...todoProps} />
                </section>
            ))}
            {done.length > 0 && (
                <section className="aisle-section aisle-done" aria-label="Done">
                    <h2 className="aisle-heading">
                        <span>Done</span>
                        <span className="aisle-count">{done.length}</span>
                    </h2>
                    <TodoList todos={done} {...todoProps} />
                </section>
            )}
            {todos.length > 0 && (
                <p className="aisle-hint">Press and hold an item to move it to another aisle.</p>
            )}
        </>
    )
}

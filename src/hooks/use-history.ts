import * as React from "react"

/**
 * useHistory — a lightweight undo/redo stack hook.
 *
 * Usage:
 *   const { state, push, undo, redo, canUndo, canRedo } = useHistory(initialValue)
 *
 * - push(newState)  : commit a new state snapshot (clears the redo stack)
 * - undo()          : revert to the previous snapshot
 * - redo()          : reapply a previously undone snapshot
 * - canUndo/canRedo : boolean guards
 */
export function useHistory<T>(initial: T, maxDepth = 50) {
  const [stack, setStack] = React.useState<T[]>([initial])
  const [cursor, setCursor] = React.useState(0)

  const state = stack[cursor]

  const push = React.useCallback(
    (next: T) => {
      setStack((prev) => {
        // Drop any redo entries above the current cursor
        const base = prev.slice(0, cursor + 1)
        const updated = [...base, next]
        // Cap the stack depth
        return updated.length > maxDepth ? updated.slice(updated.length - maxDepth) : updated
      })
      setCursor((prev) => Math.min(prev + 1, maxDepth - 1))
    },
    [cursor, maxDepth]
  )

  const undo = React.useCallback(() => {
    setCursor((prev) => Math.max(prev - 1, 0))
  }, [])

  const redo = React.useCallback(() => {
    setCursor((prev) => Math.min(prev + 1, stack.length - 1))
  }, [stack.length])

  const canUndo = cursor > 0
  const canRedo = cursor < stack.length - 1

  return { state, push, undo, redo, canUndo, canRedo }
}

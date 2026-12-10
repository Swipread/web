import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { feedItem } from '../../test/fixtures'
import type { FeedCard } from '../../api/types'
import { usePendingHides } from './usePendingHides'

const card = { ...feedItem(), articleId: 'a_hidden', liked: false, saved: false } as FeedCard

describe('usePendingHides', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('hides at once and commits when the toast has run out', () => {
    vi.useFakeTimers()
    const commit = vi.fn()
    const { result } = renderHook(() => usePendingHides(commit))

    act(() => result.current.hide(card, 2))
    expect(result.current.hiddenIds.has('a_hidden')).toBe(true)
    expect(commit).not.toHaveBeenCalled()

    act(() => vi.advanceTimersByTime(5_000))
    expect(commit).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(300))
    expect(commit).toHaveBeenCalledWith(card, 2)
    // Still filtered out until the cache drops it, so it never flashes back.
    expect(result.current.hiddenIds.has('a_hidden')).toBe(true)
  })

  it('never commits an undone hide', () => {
    vi.useFakeTimers()
    const commit = vi.fn()
    const { result } = renderHook(() => usePendingHides(commit))

    act(() => result.current.hide(card, 0))
    act(() => {
      expect(result.current.undo('a_hidden')).toBe(true)
    })
    act(() => vi.advanceTimersByTime(10_000))
    expect(commit).not.toHaveBeenCalled()
    expect(result.current.hiddenIds.size).toBe(0)
  })

  it('commits what is pending when the feed is left', () => {
    const commit = vi.fn()
    const { result, unmount } = renderHook(() => usePendingHides(commit))

    act(() => result.current.hide(card, 1))
    unmount()
    expect(commit).toHaveBeenCalledWith(card, 1)
  })
})

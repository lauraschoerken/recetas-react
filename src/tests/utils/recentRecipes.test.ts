import { beforeEach, describe, expect, it, vi } from 'vitest'

import { clearRecent, readRecent, recordRecent } from '@/utils/recentRecipes'

describe('recently viewed recipes', () => {
	const stored = new Map<string, string>()

	beforeEach(() => {
		stored.clear()
		vi.mocked(localStorage.getItem).mockImplementation((key) => stored.get(key) ?? null)
		vi.mocked(localStorage.setItem).mockImplementation((key, value) => void stored.set(key, value))
		vi.mocked(localStorage.removeItem).mockImplementation((key) => void stored.delete(key))
	})

	it('keeps the last four, most recent first, without repeating', () => {
		for (const id of [1, 2, 3]) recordRecent(7, id)
		expect(readRecent(7)).toEqual([3, 2, 1])

		recordRecent(7, 2)
		expect(readRecent(7)).toEqual([2, 3, 1])

		recordRecent(7, 4)
		recordRecent(7, 5)
		expect(readRecent(7)).toEqual([5, 4, 2, 3])
	})

	it('keeps each account apart and can be cleared', () => {
		recordRecent(7, 1)

		expect(readRecent(8)).toEqual([])
		clearRecent(7)
		expect(readRecent(7)).toEqual([])
	})

	it('survives broken or blocked storage', () => {
		stored.set('recentRecipes:v1:7', '{not json')
		expect(readRecent(7)).toEqual([])

		vi.mocked(localStorage.setItem).mockImplementation(() => {
			throw new Error('blocked')
		})
		expect(() => recordRecent(7, 1)).not.toThrow()
	})
})

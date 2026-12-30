import { describe, expect, it } from 'vitest'

import { countResults } from '@/utils/bulkResults'

describe('bulk results', () => {
	it('counts each outcome and keeps the ones that can be retried', () => {
		const counted = countResults([
			{ id: 1, result: 'changed' },
			{ id: 2, result: 'unchanged' },
			{ id: 3, result: 'not_found' },
			{ id: 4, result: 'error' },
		])

		expect(counted).toEqual({ changed: 1, unchanged: 1, failed: 2, failedIds: [3, 4] })
	})
})

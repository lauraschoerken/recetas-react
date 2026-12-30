export interface BulkResult {
	id: number
	title?: string
	result: 'change' | 'changed' | 'unchanged' | 'not_found' | 'error'
}

export function countResults(results: BulkResult[]) {
	const failedIds = results
		.filter((item) => item.result === 'not_found' || item.result === 'error')
		.map((item) => item.id)
	return {
		changed: results.filter((item) => item.result === 'changed' || item.result === 'change').length,
		unchanged: results.filter((item) => item.result === 'unchanged').length,
		failed: failedIds.length,
		failedIds,
	}
}

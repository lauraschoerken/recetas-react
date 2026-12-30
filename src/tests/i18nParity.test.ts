import { describe, expect, it } from 'vitest'

import en from '@/i18n/en/common.json'
import es from '@/i18n/es/common.json'

const keys = (value: object, prefix = ''): string[] =>
	Object.entries(value).flatMap(([key, child]) =>
		child && typeof child === 'object' ? keys(child, `${prefix}${key}.`) : [`${prefix}${key}`]
	)

describe('translations', () => {
	it('has the same keys in English and Spanish', () => {
		expect(keys(en).sort()).toEqual(keys(es).sort())
	})
})

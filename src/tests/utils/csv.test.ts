import { describe, expect, it } from 'vitest'

import { parseCsv } from '@/utils/csv'

describe('account CSV', () => {
	it('keeps quoted commas, quotes and line breaks in one cell', () => {
		const rows = parseCsv('title,notes,zero\r\n"Sopa, suave","uno\ndos ""tres""",0\r\n')

		expect(rows).toEqual([{ title: 'Sopa, suave', notes: 'uno\ndos "tres"', zero: '0' }])
	})

	it('removes the spreadsheet guard and nothing else', () => {
		expect(parseCsv("a,b,c\n'=1+1,''=x,'hola")).toEqual([{ a: '=1+1', b: "'=x", c: "'hola" }])
	})

	it('rejects a quote that never closes instead of losing rows', () => {
		expect(() => parseCsv('a\n"sin cerrar\notra')).toThrow()
	})
})

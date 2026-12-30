// Comillas según RFC 4180. El apóstrofo delante de = + - @ lo pone la exportación
// para que una hoja de cálculo no lo ejecute como fórmula.
const GUARDED = /^'+[=+\-@\t\r]/

export function parseCsv(text: string): Record<string, string>[] {
	const table: string[][] = []
	let row: string[] = []
	let cell = ''
	let quoted = false
	const endRow = () => {
		row.push(cell)
		if (row.length > 1 || row[0].trim()) table.push(row)
		row = []
		cell = ''
	}

	for (let i = 0; i < text.length; i++) {
		const char = text[i]
		if (quoted) {
			if (char !== '"') cell += char
			else if (text[i + 1] === '"') cell += text[++i]
			else quoted = false
		} else if (char === '"') quoted = true
		else if (char === ',') {
			row.push(cell)
			cell = ''
		} else if (char === '\n') endRow()
		else if (char !== '\r') cell += char
	}
	if (quoted) throw new Error('CSV mal formado: hay comillas sin cerrar')
	endRow()

	const [headers = [], ...rows] = table
	return rows.map((values) =>
		Object.fromEntries(
			headers.map((header, index) => {
				const value = values[index] ?? ''
				return [header.trim().replace(/^\uFEFF/, ''), GUARDED.test(value) ? value.slice(1) : value]
			})
		)
	)
}

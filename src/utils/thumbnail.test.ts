import { describe, expect, it } from 'vitest'

import { thumbnail } from './thumbnail'

describe('thumbnail', () => {
	it('asks our image server for the width, keeping the signature', () => {
		expect(thumbnail('/recipe-images/recipes/Paella/a.webp?exp=1&sig=x', 320)).toBe(
			'/recipe-images/recipes/Paella/a.webp?exp=1&sig=x&w=320',
		)
	})

	it('leaves external photos and missing ones alone', () => {
		expect(thumbnail('https://example.com/a.jpg', 320)).toBe('https://example.com/a.jpg')
		expect(thumbnail(undefined, 320)).toBeUndefined()
	})
})

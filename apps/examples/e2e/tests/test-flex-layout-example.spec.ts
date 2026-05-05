import { expect } from '@playwright/test'
import { Editor, TLShapeId } from 'tldraw'
import test from '../fixtures/fixtures'

declare const editor: Editor

async function getShapePosition(page: any, id: TLShapeId) {
	return page.evaluate((shapeId: string) => {
		const shape = editor.getShape(shapeId as TLShapeId)!
		return { x: shape.x, y: shape.y }
	}, id)
}

function isHorizontal(a: { x: number; y: number }, b: { x: number; y: number }) {
	return a.x < b.x && Math.abs(a.y - b.y) <= 1
}

function isVertical(a: { x: number; y: number }, b: { x: number; y: number }) {
	return a.y < b.y && Math.abs(a.x - b.x) <= 1
}

test.describe('Flex layout example', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('http://localhost:5420/flex-layout/full')
		await page.waitForSelector('.tl-canvas')
	})

	test('switches between horizontal and vertical layout', async ({ page }) => {
		const childA = 'shape:flex-child-a' as TLShapeId
		const childB = 'shape:flex-child-b' as TLShapeId

		await expect(page.locator('.flex-layout-shape__measure')).toHaveCSS('display', 'flex')
		await expect(page.locator('.flex-layout-shape__measure')).toHaveCSS('justify-content', 'center')
		await expect
			.poll(async () => {
				return isHorizontal(
					await getShapePosition(page, childA),
					await getShapePosition(page, childB)
				)
			})
			.toBe(true)

		await page.getByTestId('flex-layout.vertical').click()
		await expect
			.poll(async () => {
				return isVertical(
					await getShapePosition(page, childA),
					await getShapePosition(page, childB)
				)
			})
			.toBe(true)

		await page.getByTestId('flex-layout.horizontal').click()
		await expect
			.poll(async () => {
				return isHorizontal(
					await getShapePosition(page, childA),
					await getShapePosition(page, childB)
				)
			})
			.toBe(true)
	})
})

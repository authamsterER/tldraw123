import {
	Circle2d,
	Geometry2d,
	OverlayUtil,
	TLCursorType,
	TLGeoShape,
	TLOverlay,
	TLShapeId,
} from 'tldraw'
import { gold$ } from '../game-state'
import { MAX_TOWER_LEVEL, getTowerLevel, getTowerStats, getUpgradeCost } from '../tower-config'

interface TLUpgradeBtnOverlay extends TLOverlay {
	props: {
		shapeId: TLShapeId
		x: number
		y: number
		radius: number
		level: number
		upgradeCost: number
		canAfford: boolean
	}
}

const BTN_RADIUS = 14

export class UpgradeButtonOverlayUtil extends OverlayUtil<TLUpgradeBtnOverlay> {
	static override type = 'td-upgrade-btn'
	override options = { zIndex: 260 }

	override isActive(): boolean {
		// Cheap probe — defer the real walk to getOverlays().
		return true
	}

	override getOverlays(): TLUpgradeBtnOverlay[] {
		const gold = gold$.get()
		const point = this.editor.inputs.getCurrentPagePoint()
		const result: TLUpgradeBtnOverlay[] = []
		for (const shape of this.editor.getCurrentPageShapes()) {
			if (shape.type !== 'geo' || !shape.isLocked) continue
			const stats = getTowerStats((shape as TLGeoShape).props.geo)
			if (!stats) continue
			const level = getTowerLevel(shape)
			if (level >= MAX_TOWER_LEVEL) continue
			const bounds = this.editor.getShapePageBounds(shape.id)
			if (!bounds) continue
			const btnX = bounds.center.x
			const btnY = bounds.center.y
			// Show only while the pointer is over the tower or the button itself —
			// the button stays accessible after the cursor moves up onto it.
			const overShape = bounds.containsPoint(point)
			const dx = point.x - btnX
			const dy = point.y - btnY
			const overButton = dx * dx + dy * dy <= BTN_RADIUS * BTN_RADIUS
			if (!overShape && !overButton) continue
			const upgradeCost = getUpgradeCost(stats.cost, level)
			result.push({
				id: `td-upgrade-btn:${shape.id}`,
				type: 'td-upgrade-btn',
				props: {
					shapeId: shape.id,
					x: btnX,
					y: btnY,
					radius: BTN_RADIUS,
					level,
					upgradeCost,
					canAfford: gold >= upgradeCost,
				},
			})
		}
		return result
	}

	override getGeometry(overlay: TLUpgradeBtnOverlay): Geometry2d {
		const { x, y, radius } = overlay.props
		return new Circle2d({ x: x - radius, y: y - radius, radius, isFilled: true })
	}

	override getCursor(): TLCursorType {
		return 'pointer'
	}

	override onPointerDown(overlay: TLUpgradeBtnOverlay): boolean {
		const { shapeId, upgradeCost, level, canAfford } = overlay.props
		if (!canAfford) return true
		const shape = this.editor.getShape(shapeId)
		if (!shape) return true
		gold$.update((g) => g - upgradeCost)
		this.editor.updateShape({
			id: shapeId,
			type: 'geo',
			meta: { ...shape.meta, towerLevel: level + 1 },
		})
		return true
	}

	override render(ctx: CanvasRenderingContext2D, overlays: TLUpgradeBtnOverlay[]): void {
		const zoom = this.editor.getZoomLevel()
		const isDark = this.editor.getColorMode() === 'dark'
		for (const overlay of overlays) {
			const { x, y, radius, level, upgradeCost, canAfford } = overlay.props
			ctx.save()
			ctx.beginPath()
			ctx.arc(x, y, radius, 0, Math.PI * 2)
			ctx.fillStyle = canAfford ? '#3aa56a' : isDark ? '#444' : '#aaa'
			ctx.fill()
			ctx.lineWidth = 2 / zoom
			ctx.strokeStyle = isDark ? '#000' : '#222'
			ctx.stroke()

			// Plus sign.
			ctx.lineWidth = 3 / zoom
			ctx.lineCap = 'round'
			ctx.strokeStyle = '#fff'
			const arm = radius * 0.5
			ctx.beginPath()
			ctx.moveTo(x - arm, y)
			ctx.lineTo(x + arm, y)
			ctx.moveTo(x, y - arm)
			ctx.lineTo(x, y + arm)
			ctx.stroke()

			// Cost + level chip below the button.
			const fontPx = 11 / zoom
			ctx.font = `600 ${fontPx}px sans-serif`
			ctx.textAlign = 'center'
			ctx.textBaseline = 'top'
			const text = `L${level}→${level + 1} · ${upgradeCost}g`
			const metrics = ctx.measureText(text)
			const padX = 5 / zoom
			const padY = 2 / zoom
			const boxW = metrics.width + padX * 2
			const boxH = fontPx + padY * 2
			const boxX = x - boxW / 2
			const boxY = y + radius + 3 / zoom
			ctx.fillStyle = isDark ? 'rgba(20,20,28,0.92)' : 'rgba(255,255,255,0.95)'
			ctx.fillRect(boxX, boxY, boxW, boxH)
			ctx.lineWidth = 1 / zoom
			ctx.strokeStyle = isDark ? '#fff' : '#000'
			ctx.strokeRect(boxX, boxY, boxW, boxH)
			ctx.fillStyle = canAfford ? (isDark ? '#fff' : '#000') : isDark ? '#888' : '#888'
			ctx.fillText(text, x, boxY + padY)

			ctx.restore()
		}
	}
}

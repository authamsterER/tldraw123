import { useLayoutEffect, useRef } from 'react'
import {
	BaseFrameLikeShapeUtil,
	Geometry2d,
	Group2d,
	HTMLContainer,
	RecordProps,
	Rectangle2d,
	T,
	TLShape,
	TLShapeId,
	TLShapePartial,
	Tldraw,
	TldrawUiButton,
	createShapeId,
	resizeBox,
	useEditor,
	useValue,
} from 'tldraw'
import 'tldraw/tldraw.css'
import './flex-layout.css'

const FLEX_LAYOUT_SHAPE_TYPE = 'flex-layout'
const FLEX_LAYOUT_ID = createShapeId('flex-layout-example')

const PADDING = 24
const GAP = 16

declare module 'tldraw' {
	export interface TLGlobalShapePropsMap {
		[FLEX_LAYOUT_SHAPE_TYPE]: {
			w: number
			h: number
			direction: 'horizontal' | 'vertical'
		}
	}
}

type FlexLayoutShape = TLShape<typeof FLEX_LAYOUT_SHAPE_TYPE>

class FlexLayoutShapeUtil extends BaseFrameLikeShapeUtil<FlexLayoutShape> {
	static override type = FLEX_LAYOUT_SHAPE_TYPE
	static override props: RecordProps<FlexLayoutShape> = {
		w: T.nonZeroNumber,
		h: T.nonZeroNumber,
		direction: T.literalEnum('horizontal', 'vertical'),
	}

	override canResize() {
		return true
	}

	override canResizeChildren() {
		return false
	}

	override getDefaultProps(): FlexLayoutShape['props'] {
		return {
			w: 420,
			h: 240,
			direction: 'horizontal',
		}
	}

	override getGeometry(shape: FlexLayoutShape): Geometry2d {
		return new Group2d({
			children: [
				new Rectangle2d({
					width: shape.props.w,
					height: shape.props.h,
					isFilled: false,
				}),
			],
		})
	}

	override component(shape: FlexLayoutShape) {
		return <FlexLayoutShapeComponent shape={shape} />
	}

	override onResize(
		shape: FlexLayoutShape,
		info: Parameters<typeof resizeBox<FlexLayoutShape>>[1]
	) {
		return resizeBox(shape, info)
	}

	override getIndicatorPath(shape: FlexLayoutShape) {
		const path = new Path2D()
		path.rect(0, 0, shape.props.w, shape.props.h)
		return path
	}
}

const shapeUtils = [FlexLayoutShapeUtil]

export default function FlexLayoutExample() {
	return (
		<div className="tldraw__editor">
			<Tldraw
				shapeUtils={shapeUtils}
				components={{ TopPanel: FlexLayoutControls }}
				onMount={(editor) => {
					;(window as any).editor = editor
					const childA = createShapeId('flex-child-a')
					const childB = createShapeId('flex-child-b')
					editor.createShapes([
						{
							id: FLEX_LAYOUT_ID,
							type: FLEX_LAYOUT_SHAPE_TYPE,
							x: 160,
							y: 160,
						},
						{
							id: childA,
							type: 'geo',
							parentId: FLEX_LAYOUT_ID,
							props: { w: 96, h: 72, geo: 'rectangle' },
						},
						{
							id: childB,
							type: 'geo',
							parentId: FLEX_LAYOUT_ID,
							props: { w: 96, h: 72, geo: 'rectangle', color: 'blue' },
						},
					])
					editor.select(FLEX_LAYOUT_ID)
					editor.zoomToFit()
				}}
			/>
		</div>
	)
}

function FlexLayoutShapeComponent({ shape }: { shape: FlexLayoutShape }) {
	const editor = useEditor()
	const rMeasure = useRef<HTMLDivElement>(null)
	const children = useValue(
		'flex layout children',
		() =>
			editor
				.getSortedChildIdsForParent(shape.id)
				.map((id) => editor.getShape(id))
				.filter((child) => child !== undefined),
		[editor, shape.id]
	)
	const layoutKey = children
		.map((child) => {
			const bounds = editor.getShapeGeometry(child).bounds
			return `${child.id}:${child.x}:${child.y}:${bounds.width}:${bounds.height}`
		})
		.join('|')

	useLayoutEffect(() => {
		const elm = rMeasure.current
		if (!elm) return
		const measureElm = elm

		function updateChildrenFromFlexbox() {
			const updates: TLShapePartial[] = Array.from(
				measureElm.querySelectorAll<HTMLElement>('[data-shape-id]')
			).flatMap((childElm) => {
				const childId = childElm.dataset.shapeId as TLShapeId | undefined
				if (!childId) return []
				const child = editor.getShape(childId)
				if (!child || child.parentId !== shape.id) return []
				const x = childElm.offsetLeft
				const y = childElm.offsetTop
				if (Math.abs(child.x - x) < 0.5 && Math.abs(child.y - y) < 0.5) return []
				return [{ id: child.id, type: child.type, x, y } as TLShapePartial]
			})

			if (updates.length) {
				editor.updateShapes(updates)
			}
		}

		updateChildrenFromFlexbox()
		const observer = new ResizeObserver(updateChildrenFromFlexbox)
		observer.observe(measureElm)
		for (const childElm of measureElm.querySelectorAll<HTMLElement>('[data-shape-id]')) {
			observer.observe(childElm)
		}
		return () => observer.disconnect()
	}, [editor, shape.id, shape.props.direction, layoutKey])

	return (
		<HTMLContainer
			className="flex-layout-shape"
			style={{
				width: shape.props.w,
				height: shape.props.h,
			}}
		>
			<div className="flex-layout-shape__body">
				<span>{shape.props.direction === 'horizontal' ? 'Horizontal' : 'Vertical'}</span>
			</div>
			<div
				ref={rMeasure}
				className="flex-layout-shape__measure"
				style={{
					width: shape.props.w,
					height: shape.props.h,
					flexDirection: shape.props.direction === 'horizontal' ? 'row' : 'column',
					padding: PADDING,
					gap: GAP,
				}}
			>
				{children.map((child) => {
					const bounds = editor.getShapeGeometry(child).bounds
					return (
						<div
							key={child.id}
							data-shape-id={child.id}
							style={{
								width: bounds.width,
								height: bounds.height,
							}}
						/>
					)
				})}
			</div>
		</HTMLContainer>
	)
}

function FlexLayoutControls() {
	const editor = useEditor()
	const direction = useValue(
		'flex layout direction',
		() => (editor.getShape(FLEX_LAYOUT_ID) as FlexLayoutShape | undefined)?.props.direction,
		[editor]
	)

	const setDirection = (direction: FlexLayoutShape['props']['direction']) => {
		editor.updateShape<FlexLayoutShape>({
			id: FLEX_LAYOUT_ID,
			type: FLEX_LAYOUT_SHAPE_TYPE,
			props: { direction },
		})
		editor.select(FLEX_LAYOUT_ID)
	}

	return (
		<div className="tlui-menu flex-layout-controls">
			<TldrawUiButton
				type="normal"
				data-testid="flex-layout.horizontal"
				data-active={direction === 'horizontal'}
				onClick={() => setDirection('horizontal')}
			>
				Horizontal
			</TldrawUiButton>
			<TldrawUiButton
				type="normal"
				data-testid="flex-layout.vertical"
				data-active={direction === 'vertical'}
				onClick={() => setDirection('vertical')}
			>
				Vertical
			</TldrawUiButton>
		</div>
	)
}

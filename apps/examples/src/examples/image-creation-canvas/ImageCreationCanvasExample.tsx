import { useEffect, useMemo, useState } from 'react'
import { AssetRecordType, Editor, TLFrameShape, TLShapeId, Tldraw, createShapeId } from 'tldraw'
import 'tldraw/tldraw.css'
import './image-creation-canvas.css'

type ImageProvider = 'openai' | 'compatible'
type ImageModel = 'gpt-image-1.5' | 'gpt-image-1' | 'gpt-image-1-mini' | 'dall-e-3' | 'dall-e-2'
type OfficialImageSize =
	| 'auto'
	| '1024x1024'
	| '1536x1024'
	| '1024x1536'
	| '1792x1024'
	| '1024x1792'
	| '512x512'
	| '256x256'

type ArtboardPreset = {
	id: string
	group: string
	label: string
	width: number
	height: number
	ratio: string
	apiSize: Partial<Record<ImageModel, OfficialImageSize>>
	note: string
}

type ImageGenerationResult = {
	url?: string
	b64_json?: string
	revised_prompt?: string
}

const OPENAI_IMAGE_GENERATION_URL = 'https://api.openai.com/v1/images/generations'
const FRAME_ID: TLShapeId = createShapeId('image-generation-artboard')
const PREVIEW_MAX_SIDE = 720

const MODEL_LABELS: Record<ImageModel, string> = {
	'gpt-image-1.5': 'GPT Image 1.5',
	'gpt-image-1': 'GPT Image 1',
	'gpt-image-1-mini': 'GPT Image 1 mini',
	'dall-e-3': 'DALL·E 3',
	'dall-e-2': 'DALL·E 2',
}

const IMAGE_MODELS: ImageModel[] = [
	'gpt-image-1.5',
	'gpt-image-1',
	'gpt-image-1-mini',
	'dall-e-3',
	'dall-e-2',
]

const ARTBOARD_PRESETS: ArtboardPreset[] = [
	{
		id: 'openai-auto',
		group: 'OpenAI 官方生成尺寸',
		label: '自动 auto（模型选择）',
		width: 1024,
		height: 1024,
		ratio: 'auto / 预览 1:1',
		apiSize: {
			'gpt-image-1.5': 'auto',
			'gpt-image-1': 'auto',
			'gpt-image-1-mini': 'auto',
		},
		note: '仅 GPT Image 模型支持 auto。',
	},
	{
		id: 'openai-square',
		group: 'OpenAI 官方生成尺寸',
		label: '方形 1024 × 1024（1:1）',
		width: 1024,
		height: 1024,
		ratio: '1:1',
		apiSize: {
			'gpt-image-1.5': '1024x1024',
			'gpt-image-1': '1024x1024',
			'gpt-image-1-mini': '1024x1024',
			'dall-e-3': '1024x1024',
			'dall-e-2': '1024x1024',
		},
		note: '所有 OpenAI 图片模型都支持的通用方形尺寸。',
	},
	{
		id: 'openai-landscape',
		group: 'OpenAI 官方生成尺寸',
		label: '横向 1536 × 1024（3:2）',
		width: 1536,
		height: 1024,
		ratio: '3:2',
		apiSize: {
			'gpt-image-1.5': '1536x1024',
			'gpt-image-1': '1536x1024',
			'gpt-image-1-mini': '1536x1024',
		},
		note: 'GPT Image 官方横向输出尺寸。',
	},
	{
		id: 'openai-portrait',
		group: 'OpenAI 官方生成尺寸',
		label: '纵向 1024 × 1536（2:3）',
		width: 1024,
		height: 1536,
		ratio: '2:3',
		apiSize: {
			'gpt-image-1.5': '1024x1536',
			'gpt-image-1': '1024x1536',
			'gpt-image-1-mini': '1024x1536',
		},
		note: 'GPT Image 官方纵向输出尺寸。',
	},
	{
		id: 'dalle3-landscape',
		group: 'OpenAI 官方生成尺寸',
		label: 'DALL·E 3 横向 1792 × 1024（7:4）',
		width: 1792,
		height: 1024,
		ratio: '7:4',
		apiSize: { 'dall-e-3': '1792x1024' },
		note: 'DALL·E 3 官方横向输出尺寸。',
	},
	{
		id: 'dalle3-portrait',
		group: 'OpenAI 官方生成尺寸',
		label: 'DALL·E 3 纵向 1024 × 1792（4:7）',
		width: 1024,
		height: 1792,
		ratio: '4:7',
		apiSize: { 'dall-e-3': '1024x1792' },
		note: 'DALL·E 3 官方纵向输出尺寸。',
	},
	{
		id: 'instagram-square',
		group: '主流媒体画幅',
		label: 'Instagram / 小红书方图 1080 × 1080（1:1）',
		width: 1080,
		height: 1080,
		ratio: '1:1',
		apiSize: {
			'gpt-image-1.5': '1024x1024',
			'gpt-image-1': '1024x1024',
			'gpt-image-1-mini': '1024x1024',
			'dall-e-3': '1024x1024',
			'dall-e-2': '1024x1024',
		},
		note: '按官方 1:1 生成，再放入 1080 方图画板。',
	},
	{
		id: 'social-portrait',
		group: '主流媒体画幅',
		label: 'Instagram 竖版 Feed 1080 × 1350（4:5）',
		width: 1080,
		height: 1350,
		ratio: '4:5',
		apiSize: {
			'gpt-image-1.5': '1024x1536',
			'gpt-image-1': '1024x1536',
			'gpt-image-1-mini': '1024x1536',
			'dall-e-3': '1024x1792',
		},
		note: '按官方纵向尺寸生成，再在 4:5 画板中排版或裁切。',
	},
	{
		id: 'story-reels-short',
		group: '主流媒体画幅',
		label: 'Story / Reels / TikTok / Shorts 1080 × 1920（9:16）',
		width: 1080,
		height: 1920,
		ratio: '9:16',
		apiSize: {
			'gpt-image-1.5': '1024x1536',
			'gpt-image-1': '1024x1536',
			'gpt-image-1-mini': '1024x1536',
			'dall-e-3': '1024x1792',
		},
		note: '按官方纵向尺寸生成，再放入 9:16 发布画板。',
	},
	{
		id: 'youtube-thumbnail',
		group: '主流媒体画幅',
		label: 'YouTube 缩略图 / 横版视频 1920 × 1080（16:9）',
		width: 1920,
		height: 1080,
		ratio: '16:9',
		apiSize: {
			'gpt-image-1.5': '1536x1024',
			'gpt-image-1': '1536x1024',
			'gpt-image-1-mini': '1536x1024',
			'dall-e-3': '1792x1024',
		},
		note: '按官方横向尺寸生成，再在 16:9 画板中排版。',
	},
	{
		id: 'twitter-linkedin',
		group: '主流媒体画幅',
		label: 'X / LinkedIn 横图 1200 × 675（16:9）',
		width: 1200,
		height: 675,
		ratio: '16:9',
		apiSize: {
			'gpt-image-1.5': '1536x1024',
			'gpt-image-1': '1536x1024',
			'gpt-image-1-mini': '1536x1024',
			'dall-e-3': '1792x1024',
		},
		note: '横向社媒封面常用比例。',
	},
	{
		id: 'qhd-2k-landscape',
		group: '2K 画板规格',
		label: '2K QHD 横向 2560 × 1440（16:9）',
		width: 2560,
		height: 1440,
		ratio: '16:9',
		apiSize: {
			'gpt-image-1.5': '1536x1024',
			'gpt-image-1': '1536x1024',
			'gpt-image-1-mini': '1536x1024',
			'dall-e-3': '1792x1024',
		},
		note: 'OpenAI 不直接生成 2K；此项用于 2K 画板排版，生成图会按官方横向尺寸插入。',
	},
	{
		id: 'qhd-2k-portrait',
		group: '2K 画板规格',
		label: '2K QHD 竖向 1440 × 2560（9:16）',
		width: 1440,
		height: 2560,
		ratio: '9:16',
		apiSize: {
			'gpt-image-1.5': '1024x1536',
			'gpt-image-1': '1024x1536',
			'gpt-image-1-mini': '1024x1536',
			'dall-e-3': '1024x1792',
		},
		note: 'OpenAI 不直接生成 2K；此项用于 2K 竖版画板排版。',
	},

	{
		id: 'uhd-4k-landscape',
		group: '4K 画板规格',
		label: '4K UHD 横向 3840 × 2160（16:9）',
		width: 3840,
		height: 2160,
		ratio: '16:9',
		apiSize: {
			'gpt-image-1.5': '1536x1024',
			'gpt-image-1': '1536x1024',
			'gpt-image-1-mini': '1536x1024',
			'dall-e-3': '1792x1024',
		},
		note: 'OpenAI 不直接生成 4K；此项用于 4K 画板排版，生成图会按官方横向尺寸插入。',
	},
	{
		id: 'uhd-4k-portrait',
		group: '4K 画板规格',
		label: '4K UHD 竖向 2160 × 3840（9:16）',
		width: 2160,
		height: 3840,
		ratio: '9:16',
		apiSize: {
			'gpt-image-1.5': '1024x1536',
			'gpt-image-1': '1024x1536',
			'gpt-image-1-mini': '1024x1536',
			'dall-e-3': '1024x1792',
		},
		note: 'OpenAI 不直接生成 4K；此项用于 4K 竖版画板排版。',
	},
]

function getPresetValue(preset: ArtboardPreset) {
	return preset.id
}

function getPreviewDimensions(preset: ArtboardPreset) {
	const scale = Math.min(1, PREVIEW_MAX_SIDE / Math.max(preset.width, preset.height))
	return { width: Math.round(preset.width * scale), height: Math.round(preset.height * scale) }
}

function getMimeTypeFromDataUrl(dataUrl: string) {
	return dataUrl.match(/^data:([^;]+);base64,/)?.[1] ?? 'image/png'
}

function getDataUrl(result: ImageGenerationResult, outputFormat: 'png' | 'jpeg' | 'webp') {
	if (result.b64_json) return `data:image/${outputFormat};base64,${result.b64_json}`
	return result.url ?? null
}

function getApiSize(preset: ArtboardPreset, model: ImageModel) {
	return preset.apiSize[model]
}

function getOpenAiRequestBody({
	model,
	prompt,
	size,
	outputFormat,
}: {
	model: ImageModel
	prompt: string
	size: OfficialImageSize
	outputFormat: 'png' | 'jpeg' | 'webp'
}) {
	const body: Record<string, unknown> = { model, prompt, n: 1, size }

	if (model.startsWith('gpt-image')) {
		body.output_format = outputFormat
		body.quality = 'auto'
	}

	if (model === 'dall-e-2') {
		body.response_format = 'b64_json'
	}

	return body
}

function upsertArtboard(editor: Editor, preset: ArtboardPreset, apiSize?: OfficialImageSize) {
	const { width, height } = getPreviewDimensions(preset)
	const name = `${preset.label} · API ${apiSize ?? '不支持'}`

	if (editor.getShape(FRAME_ID)) {
		editor.updateShapes<TLFrameShape>([
			{
				id: FRAME_ID,
				type: 'frame',
				props: { w: width, h: height, name },
			},
		])
	} else {
		editor.createShapes<TLFrameShape>([
			{
				id: FRAME_ID,
				type: 'frame',
				x: 0,
				y: 0,
				props: { w: width, h: height, name },
			},
		])
	}

	editor.select(FRAME_ID)
	editor.zoomToFit()
}

async function createImage({
	apiKey,
	endpoint,
	model,
	prompt,
	size,
	outputFormat,
}: {
	apiKey: string
	endpoint: string
	model: ImageModel
	prompt: string
	size: OfficialImageSize
	outputFormat: 'png' | 'jpeg' | 'webp'
}) {
	const response = await fetch(endpoint, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${apiKey}`,
		},
		body: JSON.stringify(getOpenAiRequestBody({ model, prompt, size, outputFormat })),
	})

	if (!response.ok) {
		const errorText = await response.text()
		throw new Error(errorText || `Image API request failed with ${response.status}`)
	}

	const json = (await response.json()) as { data?: ImageGenerationResult[] }
	const image = json.data?.[0]
	if (!image) throw new Error('Image API did not return an image.')
	return image
}

function insertGeneratedImage(editor: Editor, src: string, preset: ArtboardPreset, name: string) {
	const frame = editor.getShape<TLFrameShape>(FRAME_ID)
	const previewSize = getPreviewDimensions(preset)
	const assetId = AssetRecordType.createId()

	editor.createAssets([
		{
			id: assetId,
			type: 'image',
			typeName: 'asset',
			props: {
				name,
				src,
				w: preset.width,
				h: preset.height,
				mimeType: src.startsWith('data:') ? getMimeTypeFromDataUrl(src) : 'image/png',
				isAnimated: false,
			},
			meta: {},
		},
	])

	editor.createShape({
		type: 'image',
		x: frame?.x ?? 0,
		y: frame?.y ?? 0,
		props: {
			assetId,
			w: previewSize.width,
			h: previewSize.height,
		},
	})
	editor.selectNone()
	editor.zoomToFit()
}

export default function ImageCreationCanvasExample() {
	const [editor, setEditor] = useState<Editor | null>(null)
	const [provider, setProvider] = useState<ImageProvider>('openai')
	const [apiKey, setApiKey] = useState('')
	const [customEndpoint, setCustomEndpoint] = useState(OPENAI_IMAGE_GENERATION_URL)
	const [model, setModel] = useState<ImageModel>('gpt-image-1.5')
	const [selectedPresetId, setSelectedPresetId] = useState(getPresetValue(ARTBOARD_PRESETS[1]))
	const [outputFormat, setOutputFormat] = useState<'png' | 'jpeg' | 'webp'>('png')
	const [prompt, setPrompt] = useState('一张高级产品海报，简洁背景，电影级布光，留出标题空间')
	const [isGenerating, setIsGenerating] = useState(false)
	const [status, setStatus] = useState('填写 API Key 和提示词后即可在本地生成图片。')

	const selectedPreset =
		ARTBOARD_PRESETS.find((preset) => preset.id === selectedPresetId) ?? ARTBOARD_PRESETS[1]
	const selectedApiSize = getApiSize(selectedPreset, model)
	const endpoint = provider === 'openai' ? OPENAI_IMAGE_GENERATION_URL : customEndpoint

	const groupedPresets = useMemo(() => {
		return ARTBOARD_PRESETS.reduce<Record<string, ArtboardPreset[]>>((groups, preset) => {
			groups[preset.group] ??= []
			groups[preset.group].push(preset)
			return groups
		}, {})
	}, [])

	useEffect(() => {
		if (!editor) return
		upsertArtboard(editor, selectedPreset, selectedApiSize)
	}, [editor, selectedApiSize, selectedPreset])

	const handleGenerate = async () => {
		if (!editor) return
		if (!apiKey.trim()) {
			setStatus('请先填写 API Key。')
			return
		}
		if (!prompt.trim()) {
			setStatus('请输入用于 AI 生图的提示词。')
			return
		}
		if (!selectedApiSize) {
			setStatus(`${MODEL_LABELS[model]} 不支持当前画幅，请切换模型或画幅。`)
			return
		}

		setIsGenerating(true)
		setStatus(`正在调用 ${provider === 'openai' ? 'OpenAI' : '第三方兼容 API'} 生成图片…`)

		try {
			const image = await createImage({
				apiKey: apiKey.trim(),
				endpoint,
				model,
				prompt,
				size: selectedApiSize,
				outputFormat,
			})
			const dataUrl = getDataUrl(image, outputFormat)
			if (!dataUrl) throw new Error('Image API returned an unsupported image payload.')

			insertGeneratedImage(
				editor,
				dataUrl,
				selectedPreset,
				`${model}-${selectedApiSize}.${outputFormat}`
			)
			setStatus(
				image.revised_prompt
					? `生成完成。修订后的提示词：${image.revised_prompt}`
					: '生成完成，图片已插入画板。'
			)
		} catch (error) {
			setStatus(error instanceof Error ? error.message : '生成失败，请检查 API 设置。')
		} finally {
			setIsGenerating(false)
		}
	}

	return (
		<div className="image-creation-canvas">
			<Tldraw persistenceKey="image-creation-canvas" onMount={setEditor} />
			<div className="image-creation-canvas__panel">
				<div className="image-creation-canvas__header">
					<strong>本地 AI 生图画板</strong>
					<span>OpenAI / 第三方兼容 API</span>
				</div>

				<label className="image-creation-canvas__field">
					<span>服务商</span>
					<select
						value={provider}
						onChange={(event) => setProvider(event.target.value as ImageProvider)}
					>
						<option value="openai">OpenAI Images API</option>
						<option value="compatible">第三方 OpenAI-compatible API</option>
					</select>
				</label>

				{provider === 'compatible' && (
					<label className="image-creation-canvas__field">
						<span>接口地址</span>
						<input
							value={customEndpoint}
							onChange={(event) => setCustomEndpoint(event.target.value)}
						/>
					</label>
				)}

				<label className="image-creation-canvas__field">
					<span>API Key（仅本地浏览器请求）</span>
					<input
						type="password"
						placeholder="sk-..."
						value={apiKey}
						onChange={(event) => setApiKey(event.target.value)}
					/>
				</label>

				<label className="image-creation-canvas__field">
					<span>模型</span>
					<select value={model} onChange={(event) => setModel(event.target.value as ImageModel)}>
						{IMAGE_MODELS.map((imageModel) => (
							<option key={imageModel} value={imageModel}>
								{MODEL_LABELS[imageModel]}
							</option>
						))}
					</select>
				</label>

				<label className="image-creation-canvas__field">
					<span>画幅规格 / 主流媒体比例 / 2K / 4K</span>
					<select
						value={selectedPresetId}
						onChange={(event) => setSelectedPresetId(event.target.value)}
					>
						{Object.entries(groupedPresets).map(([group, presets]) => (
							<optgroup key={group} label={group}>
								{presets.map((preset) => (
									<option key={preset.id} value={preset.id}>
										{preset.label}
									</option>
								))}
							</optgroup>
						))}
					</select>
				</label>

				<label className="image-creation-canvas__field">
					<span>提示词</span>
					<textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={4} />
				</label>

				<label className="image-creation-canvas__field">
					<span>输出格式（GPT Image）</span>
					<select
						value={outputFormat}
						onChange={(event) => setOutputFormat(event.target.value as 'png' | 'jpeg' | 'webp')}
					>
						<option value="png">PNG</option>
						<option value="jpeg">JPEG</option>
						<option value="webp">WebP</option>
					</select>
				</label>

				<div className="image-creation-canvas__meta" aria-live="polite">
					<strong>{MODEL_LABELS[model]}</strong>
					<span>画板：{`${selectedPreset.width} × ${selectedPreset.height}`}</span>
					<span>比例：{selectedPreset.ratio}</span>
					<span>API 尺寸：{selectedApiSize ?? '当前模型不支持'}</span>
					<span>{selectedPreset.note}</span>
				</div>

				<button
					className="image-creation-canvas__button"
					disabled={isGenerating || !selectedApiSize}
					onClick={handleGenerate}
				>
					{isGenerating ? '生成中…' : '生成图片并插入画板'}
				</button>

				<div className="image-creation-canvas__status">{status}</div>
			</div>
		</div>
	)
}

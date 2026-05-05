import { resolveAssetOrigin } from './resolve-asset-origin.js'

export function assetUrl(path: string): string {
	if (!path.startsWith('/')) return path
	const origin = resolveAssetOrigin()
	if (!origin) return path
	return `${origin}${path}`
}

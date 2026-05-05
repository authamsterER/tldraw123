'use strict'

/**
 * Base origin for docs static assets.
 * - Explicit `ASSET_PREFIX` wins (strip trailing slash).
 * - Else on Vercel, use `https://${VERCEL_URL}` so `/_next` and `public/` URLs
 *   target this deployment even when HTML is served via another host (rewrites).
 * @returns {string | undefined}
 */
function resolveAssetOrigin() {
	const explicit = process.env.ASSET_PREFIX?.trim()
	if (explicit) return explicit.replace(/\/$/, '')

	const vercelUrl = process.env.VERCEL_URL?.trim()
	if (vercelUrl) return `https://${vercelUrl}`

	return undefined
}

module.exports = { resolveAssetOrigin }

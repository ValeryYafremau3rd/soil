/**
 * Serve a single audio byte range from a complete cached file; delegate complex ranges.
 * @param {Response} response - Complete successful asset response.
 * @param {string} range - Browser Range header.
 * @returns {Promise<Response | null>} Partial response, or null to use normal networking.
 */
export async function assetRange(response, range) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range)
  if (!match || (!match[1] && !match[2]) || response.status !== 200) return null

  const bytes = await response.arrayBuffer()
  const length = bytes.byteLength
  const start = match[1] ? Number(match[1]) : Math.max(0, length - Number(match[2]))
  const end = match[1] && match[2] ? Math.min(Number(match[2]), length - 1) : length - 1
  if (start > end || start >= length) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${length}` } })
  }
  const headers = new Headers(response.headers)
  headers.delete('Content-Encoding')
  headers.set('Content-Range', `bytes ${start}-${end}/${length}`)
  headers.set('Content-Length', String(end - start + 1))
  headers.set('Accept-Ranges', 'bytes')
  return new Response(bytes.slice(start, end + 1), { status: 206, headers })
}

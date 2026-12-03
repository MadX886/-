/**
 * Host half: reads the DeepSeek wallet balance with the configured API key
 * (60s cache) and serves it to the client half on a same-origin route.
 * The key never leaves the Host.
 */

const ENDPOINT = 'https://api.deepseek.com/user/balance'
const ROUTE = '/dsh-balance-widget'

export const inject = ['webServer']

export function apply(ctx, config = {}) {
  const ttl = Math.max(15, Number(config.refreshSeconds) || 60) * 1000
  let cache = { at: 0, body: null }
  let pending = null

  async function query() {
    let key = typeof config.apiKey === 'string' && config.apiKey.trim() ? config.apiKey.trim() : ''
    if (!key) {
      const credentials = ctx.get('credentials')
      if (credentials) {
        try {
          key = (await credentials.resolve('DEEPSEEK_API_KEY'))?.value ?? ''
        } catch {
          key = ''
        }
      }
    }
    if (!key) return { ok: false, at: Date.now(), code: 'no-key' }

    let response
    try {
      response = await fetch(ENDPOINT, {
        headers: { authorization: `Bearer ${key}`, accept: 'application/json' },
        signal: AbortSignal.timeout(20000),
      })
    } catch (error) {
      return { ok: false, at: Date.now(), code: error?.name === 'TimeoutError' ? 'timeout' : 'network' }
    }
    if (!response.ok) return { ok: false, at: Date.now(), code: `http-${response.status}` }

    let data
    try {
      data = await response.json()
    } catch {
      return { ok: false, at: Date.now(), code: 'protocol' }
    }
    const infos = Array.isArray(data?.balance_infos) ? data.balance_infos : []
    const info = infos.find(item => item?.currency === 'CNY') ?? infos[0]
    if (!info) return { ok: false, at: Date.now(), code: 'empty' }

    return {
      ok: true,
      at: Date.now(),
      isAvailable: Boolean(data.is_available),
      currency: info.currency,
      total: String(info.total_balance ?? ''),
      toppedUp: String(info.topped_up_balance ?? ''),
      granted: String(info.granted_balance ?? ''),
    }
  }

  async function read() {
    if (cache.body && Date.now() - cache.at < ttl) return cache.body
    if (!pending) {
      pending = query()
        .then((body) => {
          cache = { at: Date.now(), body }
          return body
        })
        .finally(() => { pending = null })
    }
    return pending
  }

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: ROUTE,
    resource: async () => new Response(JSON.stringify(await read()), {
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
      },
    }),
  }), 'deepseek-balance: balance route')
}

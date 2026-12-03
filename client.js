/**
 * Client half: the frosted balance capsule in the composer dock and its
 * billing popover. Polls the Host route once a minute; the Host owns the key.
 */
window.__ModuleLoader__.load({
  id: '@local/deepseek-balance',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useRef, useState } = React

    const CSS = `
.dshb-wrap{position:relative;flex:none;font-family:var(--dsw-font-family,inherit);line-height:1.5}
.dshb-cap{position:relative;z-index:31;display:flex;align-items:center;width:auto;max-width:100%;height:34px;padding:0 12px;box-sizing:border-box;
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 72%,transparent);
  border:1px solid color-mix(in srgb,var(--dsw-alias-border-l2) 72%,transparent);
  border-radius:12px;color:var(--dsw-alias-label-primary);cursor:pointer;text-align:left;
  box-shadow:inset 0 1px 0 color-mix(in srgb,#fff 18%,transparent),0 6px 18px rgba(0,0,0,.12);
  backdrop-filter:blur(20px) saturate(160%);-webkit-backdrop-filter:blur(20px) saturate(160%)}
.dshb-cap:hover{border-color:color-mix(in srgb,var(--dsw-alias-border-l2) 100%,transparent)}
.dshb-dot{width:8px;height:8px;border-radius:99px;background:var(--dsw-alias-state-success-primary);margin-right:6px;flex:none}
.dshb-cap[data-tone=warn] .dshb-dot{background:var(--dsw-alias-state-warn-primary)}
.dshb-cap[data-tone=bad] .dshb-dot{background:var(--dsw-alias-state-error-primary)}
.dshb-cap[data-state=loading] .dshb-dot{background:var(--dsw-alias-state-idle-primary)}
.dshb-lbl{font-size:10.5px;color:var(--dsw-alias-label-tertiary);margin-right:7px;flex:none}
.dshb-amt{font-size:16px;font-weight:600;font-variant-numeric:tabular-nums;flex:none}
.dshb-cap[data-state=loading] .dshb-amt{color:var(--dsw-alias-label-tertiary);letter-spacing:.12em}
.dshb-cap[data-state=empty] .dshb-amt{color:var(--dsw-alias-state-error-primary)}
.dshb-cap[data-tone=warn] .dshb-amt{color:var(--dsw-alias-state-warn-primary)}
.dshb-fill{flex:1;min-width:8px}
.dshb-chip{font-size:9.5px;padding:3px 8px;border-radius:99px;white-space:nowrap;flex:none;
  background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 14%,transparent);
  color:var(--dsw-alias-state-success-primary)}
.dshb-chip[data-tone=warn]{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 14%,transparent);
  color:var(--dsw-alias-state-warn-primary)}
.dshb-chip[data-tone=idle]{background:color-mix(in srgb,var(--dsw-alias-label-tertiary) 14%,transparent);
  color:var(--dsw-alias-label-tertiary)}
.dshb-chip[data-tone=bad]{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 14%,transparent);
  color:var(--dsw-alias-state-error-primary)}
.dshb-chev{display:flex;margin-left:8px;color:var(--dsw-alias-label-tertiary);flex:none;transition:transform .22s}
.dshb-open .dshb-chev{transform:rotate(180deg)}
.dshb-pop{position:absolute;left:50%;bottom:calc(100% + 12px);width:360px;max-width:calc(100vw - 32px);box-sizing:border-box;
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 72%,transparent);
  border:1px solid color-mix(in srgb,var(--dsw-alias-border-l2) 72%,transparent);border-radius:16px;
  box-shadow:0 24px 60px rgba(0,0,0,.35);padding:12px 14px;z-index:30;
  backdrop-filter:blur(22px) saturate(160%);-webkit-backdrop-filter:blur(22px) saturate(160%);
  opacity:0;visibility:hidden;transform:translateX(-50%) translateY(6px);pointer-events:none;
  transition:opacity .16s,transform .22s cubic-bezier(.2,.8,.2,1),visibility .22s}
.dshb-open .dshb-pop{opacity:1;visibility:visible;transform:translateX(-50%) translateY(0);pointer-events:auto}
.dshb-top{display:flex;align-items:center;font-size:10px;font-weight:600;color:var(--dsw-alias-label-secondary)}
.dshb-tz{margin-left:auto;font-size:8.5px;font-weight:400;color:var(--dsw-alias-label-tertiary)}
.dshb-main{display:flex;align-items:center;gap:8px;margin-top:8px}
.dshb-head{font-size:12px;font-weight:600;white-space:nowrap;color:var(--dsw-alias-label-primary)}
.dshb-main .dshb-chip{margin-left:auto}
.dshb-sub{margin-top:5px;font-size:9px;color:var(--dsw-alias-label-tertiary)}
@media (prefers-reduced-motion:reduce){.dshb-chev,.dshb-pop{transition:none}}
`

    const HOLIDAYS = new Set()
    const span = (from, to) => {
      const out = []
      const a = Date.parse(from + 'T00:00:00Z')
      const b = Date.parse(to + 'T00:00:00Z')
      for (let t = a; t <= b; t += 86400000) out.push(new Date(t).toISOString().slice(0, 10))
      return out
    }
    ;[
      ['2026-01-01', '2026-01-03'],
      ['2026-02-15', '2026-02-23'],
      ['2026-04-04', '2026-04-06'],
      ['2026-05-01', '2026-05-05'],
      ['2026-06-19', '2026-06-21'],
      ['2026-09-25', '2026-09-27'],
      ['2026-10-01', '2026-10-07'],
    ].forEach(([from, to]) => span(from, to).forEach(day => HOLIDAYS.add(day)))

    const pad = n => String(n).padStart(2, '0')

    function beijing() {
      const d = new Date(Date.now() + 8 * 3600 * 1000)
      return {
        dow: d.getUTCDay(),
        hour: d.getUTCHours(),
        minute: d.getUTCMinutes(),
        key: d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()),
      }
    }

    function billing(now) {
      const allDay = now.dow === 0 || now.dow === 6 || HOLIDAYS.has(now.key)
      const t = now.hour + now.minute / 60
      const peak = !allDay && ((t >= 9 && t < 12) || (t >= 14 && t < 18))
      return { allDay, peak }
    }

    function errorText(code) {
      if (code === 'no-key') return '未配置 DeepSeek API Key'
      if (code === 'http-401' || code === 'http-403') return 'API Key 无效'
      return '余额获取失败'
    }

    function BalanceCapsule() {
      const [data, setData] = useState({ phase: 'loading' })
      const [open, setOpen] = useState(false)
      const pinned = useRef(false)
      const openTimer = useRef(0)
      const closeTimer = useRef(0)
      const wrapRef = useRef(null)

      const load = useCallback(() => {
        fetch('/dsh-balance-widget', { cache: 'no-store' })
          .then(response => response.json())
          .then(body => {
            setData(body && body.ok
              ? { phase: 'ready', ...body }
              : { phase: 'error', code: (body && body.code) || 'unknown' })
          })
          .catch(() => setData({ phase: 'error', code: 'network' }))
      }, [])

      useEffect(() => {
        load()
        const timer = setInterval(() => { if (!document.hidden) load() }, 60000)
        const visible = () => { if (!document.hidden) load() }
        document.addEventListener('visibilitychange', visible)
        return () => {
          clearInterval(timer)
          document.removeEventListener('visibilitychange', visible)
          clearTimeout(openTimer.current)
          clearTimeout(closeTimer.current)
        }
      }, [load])

      useEffect(() => {
        const esc = (event) => {
          if (event.key === 'Escape') {
            pinned.current = false
            setOpen(false)
          }
        }
        document.addEventListener('keydown', esc)
        return () => document.removeEventListener('keydown', esc)
      }, [])

      const enter = () => {
        clearTimeout(closeTimer.current)
        clearTimeout(openTimer.current)
        openTimer.current = window.setTimeout(() => setOpen(true), 80)
      }
      const leave = () => {
        clearTimeout(openTimer.current)
        closeTimer.current = window.setTimeout(() => {
          if (!pinned.current) setOpen(false)
        }, 160)
      }
      const toggle = () => {
        if (data.phase === 'error') load()
        pinned.current = !pinned.current
        setOpen(pinned.current)
      }
      const onBlur = (event) => {
        if (!wrapRef.current || !wrapRef.current.contains(event.relatedTarget)) {
          pinned.current = false
          setOpen(false)
        }
      }

      const now = billing(beijing())
      const ready = data.phase === 'ready'
      const total = ready ? Number(data.total) : NaN
      const empty = ready && !data.isAvailable
      const low = ready && !empty && Number.isFinite(total) && total < 5
      const tone = data.phase === 'error' || empty ? 'bad' : low ? 'warn' : 'ok'
      const sym = data.currency === 'USD' ? '$' : '¥'
      const amount = ready ? sym + (data.total || '0.00') : '—.—'
      const chip = !ready
        ? (data.phase === 'loading' ? '读取中…' : '获取失败')
        : empty ? '余额不足'
          : now.allDay ? '全天优惠'
            : now.peak ? '高峰 · 标准价' : '优惠中 · 5 折'
      const chipTone = !ready
        ? (data.phase === 'loading' ? 'idle' : 'bad')
        : empty ? 'bad'
          : now.peak ? 'warn' : 'ok'
      const head = now.allDay ? '今日全天优惠' : '今日：工作日（非全天优惠）'
      const popChip = now.allDay ? '5 折' : now.peak ? '当前 · 高峰 标准价' : '当前 · 优惠时段 5 折'
      const title = data.phase === 'error' ? errorText(data.code) : ''

      return h(React.Fragment, null,
        h('style', { key: 'css' }, CSS),
        h('div', {
          key: 'wrap', ref: wrapRef,
          className: 'dshb-wrap' + (open ? ' dshb-open' : ''),
          onPointerEnter: enter,
          onPointerLeave: leave,
        },
          h('div', { className: 'dshb-pop', role: 'region', 'aria-label': '今日计费状态' },
            h('div', { className: 'dshb-top' },
              h('span', null, '计费时段'),
              h('span', { className: 'dshb-tz' }, '北京时间 UTC+8')),
            h('div', { className: 'dshb-main' },
              h('span', { className: 'dshb-head' }, head),
              h('span', {
                className: 'dshb-chip',
                'data-tone': now.peak ? 'warn' : 'ok',
              }, popChip)),
            now.allDay ? null : h('div', { className: 'dshb-sub' }, '高峰 09:00–12:00、14:00–18:00')),
          h('button', {
            type: 'button',
            className: 'dshb-cap',
            'data-tone': tone,
            'data-state': data.phase === 'ready' ? (empty ? 'empty' : 'ready') : data.phase,
            'aria-expanded': open ? 'true' : 'false',
            'aria-label': '账户余额，悬停查看今日计费状态',
            title: title || undefined,
            onClick: toggle,
            onFocus: () => setOpen(true),
            onBlur: onBlur,
          },
            h('span', { className: 'dshb-dot' }),
            h('span', { className: 'dshb-lbl' }, '余额'),
            h('span', { className: 'dshb-amt' }, amount),
            h('span', { className: 'dshb-fill' }),
            h('span', { className: 'dshb-chip', 'data-tone': chipTone }, chip),
            h('span', { className: 'dshb-chev' },
              h('svg', { width: 12, height: 12, viewBox: '0 0 12 12', fill: 'none' },
                h('path', {
                  d: 'M3 7.5 6 4.5l3 3',
                  stroke: 'currentColor',
                  strokeWidth: 1.4,
                  strokeLinecap: 'round',
                  strokeLinejoin: 'round',
                })))))
      )
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'deepseek-balance',
          order: 10,
        }, BalanceCapsule))
      },
    }
  },
})


'use client'
// لوحة تحكم المشترك: المحفظة + خطوات البداية + كل إعدادات التداول الآلي + الصفقات المفتوحة.
// نفس الحساب والإعدادات اللي بالبوت (/connect و/wallet) -- أي تغيير هنا يظهر هناك.
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useLang, useAuth } from '../ClientShell'
import { API_ORIGIN as API } from '../lib/api'
import { apiFetch } from '../lib/apiFetch'
import './hub.css'

type Cred = {
  linked: boolean; auto_trade_enabled: boolean; can_spot: boolean; can_futures: boolean
  market_pref: 'BOTH' | 'SPOT_ONLY' | 'FUTURES_ONLY'; leverage_mode: 'BOT' | 'FIXED'; leverage_pref: number
  risk_mode: 'PERCENT' | 'FIXED_USD'; risk_pct_spot: string; risk_pct_futures: string; risk_amount_usd: string | null
  margin_mode: 'AS_IS' | 'ISOLATED' | 'CROSSED'; max_open_trades: number; max_floating_loss_pct: string | null
}
type Wallet = {
  total_usd: number; change_usd: number | null; change_pct: number | null
  futures: { wallet_balance: number; unrealized_pnl: number; available_balance: number } | null
  spot: { usdt: number; total: number } | null
  bot_realized_usd: number; bot_wins: number; bot_losses: number; bot_open_trades: number
}
type Trade = {
  id: number; symbol: string; side: 'LONG' | 'SHORT'; market: 'SPOT' | 'FUTURES'; leverage: number
  entry_price: string; quantity: string | null; tp: string; sl: string; closing: boolean
}
type Perf = { recent_trades: { symbol: string; win: boolean; pnl: number; closed_at: string }[] }

const n = (v: unknown, d = 0) => { const x = parseFloat(String(v ?? '')); return Number.isFinite(x) ? x : d }
const usd = (v: number) => `${v < 0 ? '-' : ''}$${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const signed = (v: number) => (v > 0 ? '+' : '') + usd(v)
const pct = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(2)}%`
const tone = (v: number) => (v > 0 ? 'up' : v < 0 ? 'down' : '')

function Slider({ id, label, value, min, max, step, show, hint, onSave }: {
  id: string; label: string; value: number; min: number; max: number; step: number
  show: (v: number) => string; hint: (v: number) => string; onSave: (v: number) => void
}) {
  // قيمة محلية أثناء السحب، وحفظ واحد عند الإفلات
  const [draft, setDraft] = useState<number | null>(null)
  const v = draft ?? value
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const commit = () => {
    if (timer.current) clearTimeout(timer.current)
    if (draft !== null) { if (draft !== value) onSave(draft); setDraft(null) }
  }
  // بالكيبورد: ننتظر لين يوقف الضغط بدل حفظ لكل خطوة
  const commitSoon = () => { if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(commit, 500) }
  return (
    <div className="hub-field">
      <div className="hub-row"><label htmlFor={id}>{label}</label><span className="hub-val hub-num">{show(v)}</span></div>
      <input id={id} type="range" min={min} max={max} step={step} value={v}
        onChange={e => setDraft(parseFloat(e.target.value))} onPointerUp={commit} onKeyUp={commitSoon} onBlur={commit} />
      <div className="hub-mut">{hint(v)}</div>
    </div>
  )
}

function Seg<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="hub-field" role="group" aria-label={label}>
      <label>{label}</label>
      <div className="hub-seg">
        {options.map(([v, l]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => v !== value && onChange(v)}>{l}</button>)}
      </div>
    </div>
  )
}

export default function AccountHub() {
  const { t } = useLang()
  const { user, refresh } = useAuth()
  const [cred, setCred] = useState<Cred | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)
  const [wallet, setWallet] = useState<Wallet | null>(null)
  const [walletErr, setWalletErr] = useState(false)
  const [walletMsg, setWalletMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [trades, setTrades] = useState<Trade[]>([])
  const [prices, setPrices] = useState<Record<string, number>>({})
  const [perf, setPerf] = useState<Perf | null>(null)
  const [err, setErr] = useState('')
  const [saved, setSaved] = useState(false)
  const [tgLink, setTgLink] = useState('')
  const [fixed, setFixed] = useState('')

  const loadCred = useCallback(async () => {
    const r = await apiFetch<{ binance?: Cred }>(`${API}/v1/exchange-credentials`, { credentials: 'include' })
    setLoadFailed(!r.ok)
    if (r.ok) { setCred(r.data.binance?.linked ? r.data.binance : null); setLoaded(true) }
  }, [])
  const loadWallet = useCallback(async () => {
    setBusy(true); setWalletErr(false); setWalletMsg('')
    try {
      const r = await fetch(`${API}/v1/exchange-credentials/binance/wallet`, { credentials: 'include' })
      const j = await r.json().catch(() => null)
      if (r.ok) setWallet(j)
      else { setWalletErr(true); if (typeof j?.detail === 'string') setWalletMsg(j.detail) }
    } catch { setWalletErr(true) }
    setBusy(false)
  }, [])
  const loadTrades = useCallback(async () => {
    const r = await apiFetch<Trade[]>(`${API}/v1/my-auto-trades`, { credentials: 'include' })
    if (!r.ok) return
    setTrades(r.data)
    for (const m of ['SPOT', 'FUTURES'] as const) {
      const base = m === 'SPOT' ? 'https://api.binance.com/api/v3' : 'https://fapi.binance.com/fapi/v1'
      for (const s of new Set(r.data.filter(x => x.market === m).map(x => x.symbol))) {
        const p = await apiFetch<{ price: string }>(`${base}/ticker/price?symbol=${s}`)
        if (p.ok) setPrices(o => ({ ...o, [`${m}:${s}`]: n(p.data.price) }))
      }
    }
  }, [])

  const linked = !!cred
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => { loadCred() }, [loadCred])
  useEffect(() => {
    if (!linked) return
    loadWallet(); loadTrades()
    apiFetch<Perf>(`${API}/v1/my-auto-trade-performance`, { credentials: 'include' }).then(r => { if (r.ok) setPerf(r.data) })
    const iv = setInterval(() => { if (!document.hidden) loadTrades() }, 30000)
    return () => clearInterval(iv)
  }, [linked, loadWallet, loadTrades])
  /* eslint-enable react-hooks/set-state-in-effect */
  // بعد الرجوع من تلقرام نقرأ الحساب من جديد عشان الخطوة تتعلّم لحالها
  useEffect(() => {
    if (!tgLink) return
    const f = () => refresh()
    window.addEventListener('focus', f)
    return () => window.removeEventListener('focus', f)
  }, [tgLink, refresh])

  // الحفظ بالترتيب واحد ورا الثاني، ورد قديم ما يرجّع القيمة الأحدث
  const queue = useRef<Promise<void>>(Promise.resolve())
  const seq = useRef(0)
  const save = (body: Partial<Record<keyof Cred, unknown>>) => {
    if (!cred) return
    const id = ++seq.current
    setErr(''); setSaved(false); setCred({ ...cred, ...body } as Cred)
    queue.current = queue.current.then(() => doSave(body, () => id === seq.current))
  }
  const doSave = async (body: Partial<Record<keyof Cred, unknown>>, latest: () => boolean) => {
    const send = (b: object) => fetch(`${API}/v1/exchange-credentials/binance/settings`, {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b),
    })
    try {
      let r = await send(body)
      let j = await r.json().catch(() => null)
      if (r.status === 403 && j?.detail?.code === 'totp_required') {
        const code = window.prompt(t('أدخل رمز التحقق الثنائي (2FA)', 'Enter your 2FA code'))
        if (!code) { await loadCred(); return }
        r = await send({ ...body, totp_code: code.trim() })
        j = await r.json().catch(() => null)
      }
      if (!r.ok) {
        await loadCred()
        setErr(typeof j?.detail === 'string' ? j.detail : j?.detail?.message || t('ما انحفظ، حاول مرة ثانية', 'Not saved, try again'))
        return
      }
      if (latest()) setCred(c => c && ({ ...c, ...j } as Cred)) // الخادم هو المرجع
      if (body.auto_trade_enabled === true && j?.auto_trade_enabled === false) {
        setErr(t('ما تفعّل: افصل المفتاح واربطه من جديد بدون صلاحية سحب.', 'Not enabled: unlink and relink your key without withdrawal permission.'))
        return
      }
      setSaved(true); setTimeout(() => setSaved(false), 2000)
    } catch { await loadCred(); setErr(t('تعذّر الاتصال بالخادم، ما انحفظ', 'Could not reach the server, not saved')) }
  }

  const toggleAuto = () => {
    if (!cred) return
    if (!cred.auto_trade_enabled && !window.confirm(t(
      'التداول الآلي ينفذ صفقات حقيقية بأموالك بدون ما يسألك كل مرة، وممكن تخسر. تفعّله؟',
      'Auto-trading places real trades with your money without asking each time, and you can lose. Enable it?'))) return
    save({ auto_trade_enabled: !cred.auto_trade_enabled })
  }
  const startTg = async () => {
    const r = await apiFetch<{ deep_link: string }>(`${API}/link-telegram/start`, {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}',
    })
    if (r.ok) setTgLink(r.data.deep_link)
    else setErr(t('تعذّر تجهيز رابط تلقرام', 'Could not prepare the Telegram link'))
  }
  const post = async (path: string, ask: string) => {
    if (!window.confirm(ask)) return
    setErr('')
    const r = await apiFetch(`${API}${path}`, { method: 'POST', credentials: 'include' })
    if (!r.ok) setErr(t('ما وصل الطلب، حاول مرة ثانية', 'The request did not go through, try again'))
    await loadTrades(); await loadCred()
  }

  if (!user) return null
  const steps = [
    {
      done: !!user.telegram_id, title: t('اربط تلقرام', 'Link Telegram'),
      body: t('عشان توصلك الصفقات، ويصير حسابك واحد بالموقع والبوت.', 'Get trades there, with one account for the site and the bot.'),
      action: tgLink
        ? <a className="hub-btn pri" href={tgLink} target="_blank" rel="noopener noreferrer">{t('افتح تلقرام واضغط Start', 'Open Telegram and press Start')}</a>
        : <button type="button" className="hub-btn pri" onClick={startTg}>{t('اربط الآن', 'Link now')}</button>,
    },
    {
      done: !!user.is_paid, title: t('اشترك', 'Subscribe'),
      body: user.is_active
        ? t(`باقي ${user.days_left} يوم من تجربتك. التداول الآلي يحتاج اشتراك.`, `${user.days_left} trial days left. Auto-trading needs a subscription.`)
        : t('انتهت تجربتك.', 'Your trial has ended.'),
      action: <Link className="hub-btn pri" href="/subscribe">{t('شوف الباقات', 'See plans')}</Link>,
    },
    {
      done: linked, title: t('اربط بايننس', 'Link Binance'),
      body: t('بمفتاح بدون صلاحية سحب. البوت ما يقدر يسحب فلوسك.', 'With a key that cannot withdraw. The bot cannot take your money out.'),
      action: <Link className="hub-btn pri" href="/exchange-link">{t('اربط الآن', 'Link now')}</Link>,
    },
    {
      done: !!cred?.auto_trade_enabled, title: t('شغّل التداول الآلي', 'Turn on auto-trading'),
      body: t('راجع الرافعة والنسبة أول، بعدين شغّله من لوحة التحكم.', 'Check leverage and size first, then turn it on from the controls.'), action: null,
    },
  ]
  const now = steps.findIndex(s => !s.done)
  const sizeHint = (bal: number | undefined) => (v: number) => bal === undefined
    ? t('النسبة من رصيدك المتاح اللي تدخل بها كل صفقة.', 'Share of your available balance used for each trade.')
    : t(`كل صفقة تدخل بحوالي ${usd(bal * v / 100)} من رصيدك المتاح.`, `Each trade uses about ${usd(bal * v / 100)} of your available balance.`)
  const bars = [...(perf?.recent_trades ?? [])].reverse()
  const top = Math.max(1, ...bars.map(b => Math.abs(b.pnl)))
  const last = bars[bars.length - 1]
  const choices = (list: number[], cur: number) => [...new Set([...list, cur])].sort((a, b) => a - b)

  return (
    <section className="hub" aria-label={t('حسابي', 'My account')}>
      {loadFailed && <div className="hub-err" role="alert">{t('تعذّر تحميل حسابك، حدّث الصفحة.', 'Could not load your account, refresh the page.')}</div>}
      {loaded && now !== -1 && (
        <div className="hub-card">
          <div className="hub-row"><h2>{t('خطوات البداية', 'Get started')}</h2><span className="hub-mut hub-num">{steps.filter(s => s.done).length}/4</span></div>
          <div className="hub-steps">
            {steps.map((s, i) => (
              <div key={i} className={`hub-step ${s.done ? 'done' : i === now ? 'now' : ''}`}>
                <strong>{s.done ? '✓ ' : `${i + 1}. `}{s.title}</strong>
                {!s.done && <><span className="hub-mut">{s.body}</span>{s.action}</>}
              </div>
            ))}
          </div>
        </div>
      )}
      {err && <div className="hub-err" role="alert">{err}</div>}

      {cred && (
        <div className="hub-top">
          <div className="hub-col">
            <div className="hub-card hub-hero">
              <div className="hub-row">
                <h2>{t('محفظتي على بايننس', 'My Binance wallet')}</h2>
                <button type="button" className="hub-btn" disabled={busy} onClick={() => { loadWallet(); loadTrades() }}>{busy ? t('يحدّث...', 'Updating...') : t('تحديث', 'Refresh')}</button>
              </div>
              {walletErr && <div className="hub-err" role="alert">{walletMsg || t('تعذّر قراءة المحفظة من بايننس', 'Could not read the wallet from Binance')}</div>}
              {!wallet && !walletErr && <div className="hub-total" style={{ opacity: .3 }}>$—</div>}
              {wallet && (
                <>
                  <div className="hub-total"><span className="hub-num">{usd(wallet.total_usd)}</span></div>
                  {wallet.change_usd !== null && (
                    <div className="hub-mut">
                      <b className={`hub-num ${tone(wallet.change_usd)}`}>{signed(wallet.change_usd)} ({pct(wallet.change_pct ?? 0)})</b>{' '}
                      {t('من يوم ربطت، ويشمل إيداعك وسحبك', 'since linking, including your deposits and withdrawals')}
                    </div>
                  )}
                  <div className="hub-split">
                    <div className="hub-cell"><span className="hub-mut">{t('أرباح البوت المقفلة', 'Bot closed profit')}</span><b><span className={`hub-num ${tone(wallet.bot_realized_usd)}`}>{signed(wallet.bot_realized_usd)}</span></b></div>
                    <div className="hub-cell"><span className="hub-mut">{t('رابحة / خاسرة', 'Won / lost')}</span><b><span className="up">{wallet.bot_wins}</span> / <span className="down">{wallet.bot_losses}</span></b></div>
                    <div className="hub-cell"><span className="hub-mut">{t('فيوتشر', 'Futures')}</span><b><span className="hub-num">{wallet.futures ? usd(wallet.futures.wallet_balance + wallet.futures.unrealized_pnl) : '—'}</span></b></div>
                    <div className="hub-cell"><span className="hub-mut">{t('سبوت', 'Spot')}</span><b><span className="hub-num">{wallet.spot ? usd(wallet.spot.total) : '—'}</span></b></div>
                  </div>
                </>
              )}
            </div>

            <div className="hub-card">
              <div className="hub-row">
                <h2>{t('صفقاتي المفتوحة', 'My open trades')} <span className="hub-mut hub-num">{trades.length}</span></h2>
                {trades.length > 0 && (
                  <button type="button" className="hub-btn bad" onClick={() => post('/v1/my-auto-trades/panic', t('يقفل كل صفقات البوت بسعر السوق ويوقف التداول الآلي. متأكد؟', 'Close every bot trade at market price and turn auto-trading off. Are you sure?'))}>{t('أقفل الكل وأوقف', 'Close all and stop')}</button>
                )}
              </div>
              {trades.length === 0 && (
                <p className="hub-mut" style={{ margin: '10px 0 0' }}>
                  {cred.auto_trade_enabled
                    ? t('ما فيه صفقات مفتوحة. أول ما تنفتح صفقة جديدة تظهر هنا.', 'No open trades. The next one will show here.')
                    : t('التداول الآلي مقفل، فما تنفتح صفقات جديدة.', 'Auto-trading is off, so no new trades will open.')}
                </p>
              )}
              {trades.map(tr => {
                const e = n(tr.entry_price), px = prices[`${tr.market}:${tr.symbol}`], dir = tr.side === 'LONG' ? 1 : -1
                const mv = px && e ? (px - e) / e * 100 * dir : null
                const span = e ? (n(tr.tp) - e) / e * 100 * dir : 0
                const w = mv === null || span <= 0 ? 0 : Math.min(100, Math.max(0, mv / span * 100))
                return (
                  <div key={tr.id} className="hub-trade">
                    <div className="hub-row">
                      <div><b className="hub-num">{tr.symbol.replace('USDT', '')}</b> <span className="hub-mut hub-num">{tr.market === 'SPOT' ? 'SPOT' : `${tr.side} x${tr.leverage}`}</span></div>
                      <b className={`hub-num ${tone(mv ?? 0)}`}>{mv === null ? '—' : `${pct(mv * tr.leverage)}${tr.quantity ? ` · ${signed(e * n(tr.quantity) * mv / 100)}` : ''}`}</b>
                    </div>
                    <div className="hub-bar"><i style={{ width: `${w}%` }} /></div>
                    <div className="hub-row" style={{ marginTop: 10 }}>
                      <span className="hub-mut">
                        {t('الدخول', 'Entry')} <span className="hub-num">{tr.entry_price}</span> · {t('الهدف', 'Target')} <span className="hub-num">{tr.tp}</span> · {t('الوقف', 'Stop')} <span className="hub-num">{tr.sl}</span>
                      </span>
                      <button type="button" className="hub-btn" disabled={tr.closing} onClick={() => post(`/v1/my-auto-trades/${tr.id}/close`, t(`تقفل ${tr.symbol} الآن بسعر السوق؟`, `Close ${tr.symbol} now at market price?`))}>{tr.closing ? t('جاري الإقفال', 'Closing') : t('أقفل', 'Close')}</button>
                    </div>
                  </div>
                )
              })}
              {trades.some(x => x.closing) && <p className="hub-mut">{t('الإقفال ياخذ لين 3 دقائق تقريبًا.', 'Closing takes up to about 3 minutes.')}</p>}
            </div>

            {last && (
              <div className="hub-card">
                <h2>{t(`آخر ${bars.length} صفقات مقفلة`, `Last ${bars.length} closed trades`)}</h2>
                <div className="hub-bars">
                  {bars.map((b, i) => (
                    <span key={i} title={`${b.symbol} ${pct(b.pnl)}`}>
                      <i style={{ background: b.pnl >= 0 ? 'var(--green)' : 'var(--red)', height: `${Math.max(4, Math.abs(b.pnl) / top * 48)}%`, ...(b.pnl >= 0 ? { bottom: '50%' } : { top: '50%' }) }} />
                    </span>
                  ))}
                </div>
                <div className="hub-row hub-mut" style={{ marginTop: 10 }}>
                  <span>{t('آخر صفقة', 'Latest')}: <span className="hub-num">{last.symbol}</span></span>
                  <b className={`hub-num ${tone(last.pnl)}`}>{pct(last.pnl)}</b>
                </div>
              </div>
            )}
          </div>

          <div className="hub-card">
            <div className="hub-row" style={{ marginBottom: 14 }}>
              <div>
                <h2>{t('التداول الآلي', 'Auto-trading')}</h2>
                <span className="hub-mut">{cred.auto_trade_enabled ? t('شغال، البوت ينفذ على حسابك', 'On, the bot trades on your account') : t('مقفل', 'Off')}{saved && <b className="up"> · {t('انحفظ ✓', 'Saved ✓')}</b>}</span>
              </div>
              <button type="button" role="switch" aria-checked={cred.auto_trade_enabled} aria-label={t('التداول الآلي', 'Auto-trading')} className="hub-sw" onClick={toggleAuto}><i /></button>
            </div>
            <Seg label={t('السوق', 'Market')} value={cred.market_pref} onChange={v => save({ market_pref: v })}
              options={[['BOTH', t('الاثنين', 'Both')], ['FUTURES_ONLY', t('فيوتشر', 'Futures')], ['SPOT_ONLY', t('سبوت', 'Spot')]]} />
            {cred.market_pref !== 'SPOT_ONLY' && (
              <>
                <Seg label={t('الرافعة', 'Leverage')} value={cred.leverage_mode} onChange={v => save({ leverage_mode: v })}
                  options={[['BOT', t('من البوت', 'From the bot')], ['FIXED', t('ثابتة', 'Fixed')]]} />
                <Slider id="lev" label={cred.leverage_mode === 'BOT' ? t('أعلى رافعة مسموحة', 'Highest leverage allowed') : t('الرافعة لكل صفقة', 'Leverage for every trade')}
                  value={n(cred.leverage_pref, 5)} min={1} max={35} step={1} show={v => `x${v}`} onSave={v => save({ leverage_pref: v })}
                  hint={v => v > 10
                    ? t(`انتبه: عند x${v} حركة ${(100 / v).toFixed(1)}% ضدك تقريبًا تمسح مبلغ الصفقة.`, `Careful: at x${v}, a move of about ${(100 / v).toFixed(1)}% against you wipes out the trade amount.`)
                    : t('كل ما زادت الرافعة زاد الربح والخسارة.', 'Higher leverage means bigger wins and bigger losses.')} />
                <Seg label={t('نوع الهامش', 'Margin mode')} value={cred.margin_mode} onChange={v => save({ margin_mode: v })}
                  options={[['AS_IS', t('مثل بايننس', 'As on Binance')], ['ISOLATED', t('معزول', 'Isolated')], ['CROSSED', t('متبادل', 'Cross')]]} />
              </>
            )}
            <Seg label={t('حجم الصفقة', 'Trade size')} value={cred.risk_mode} onChange={v => save({ risk_mode: v })}
              options={[['PERCENT', t('نسبة من الرصيد', 'Percent of balance')], ['FIXED_USD', t('مبلغ ثابت', 'Fixed amount')]]} />
            {cred.risk_mode === 'PERCENT' ? (
              <>
                {cred.market_pref !== 'SPOT_ONLY' && <Slider id="rf" label={t('نسبة الفيوتشر', 'Futures percent')} value={n(cred.risk_pct_futures, 25)} min={1} max={40} step={1} show={v => `${v}%`} hint={sizeHint(wallet?.futures?.available_balance)} onSave={v => save({ risk_pct_futures: v })} />}
                {cred.market_pref !== 'FUTURES_ONLY' && <Slider id="rs" label={t('نسبة السبوت', 'Spot percent')} value={n(cred.risk_pct_spot, 25)} min={1} max={40} step={1} show={v => `${v}%`} hint={sizeHint(wallet?.spot?.usdt)} onSave={v => save({ risk_pct_spot: v })} />}
              </>
            ) : (
              <form className="hub-field" onSubmit={e => {
                e.preventDefault()
                const v = n(fixed || cred.risk_amount_usd)
                if (v >= 1 && v <= 100000) save({ risk_amount_usd: v })
                else setErr(t('المبلغ لازم يكون بين 1 و100,000 دولار', 'The amount must be between $1 and $100,000'))
              }}>
                <label htmlFor="fx">{t('المبلغ لكل صفقة بالدولار', 'Amount per trade in dollars')}</label>
                <div className="hub-row" style={{ alignItems: 'end' }}>
                  <input id="fx" type="number" min={1} max={100000} dir="ltr" value={fixed || cred.risk_amount_usd || ''} onChange={e => setFixed(e.target.value)} />
                  <button className="hub-btn pri">{t('حفظ', 'Save')}</button>
                </div>
                <div className="hub-mut">{t('هذا حجم الصفقة الكامل. بالفيوتشر المخصوم من رصيدك = المبلغ ÷ الرافعة (مثال: 150 برافعة 5 = 30). تبي ينخصم 150؟ اكتب 750.', 'This is the full trade size. In futures the margin taken from your balance = amount ÷ leverage (e.g. 150 at 5x = 30). To have 150 taken, enter 750.')}</div>
              </form>
            )}
            <div className="hub-field">
              <label htmlFor="mo">{t('أقصى عدد صفقات مفتوحة', 'Most trades open at once')}</label>
              <select id="mo" value={cred.max_open_trades} onChange={e => save({ max_open_trades: Number(e.target.value) })}>
                {choices([0, 1, 2, 3, 4, 5, 6, 8, 10, 15, 20, 30, 50], cred.max_open_trades).map(v => <option key={v} value={v}>{v || t('بدون حد', 'No limit')}</option>)}
              </select>
            </div>
            <div className="hub-field">
              <label htmlFor="fl">{t('أوقف كل شي إذا وصلت الخسارة العائمة', 'Stop everything if floating loss reaches')}</label>
              <select id="fl" value={n(cred.max_floating_loss_pct)} onChange={e => save({ max_floating_loss_pct: Number(e.target.value) })}>
                {choices([0, 5, 10, 15, 20, 30, 50], n(cred.max_floating_loss_pct)).map(v => <option key={v} value={v}>{v ? `${v}%` : t('مقفل', 'Off')}</option>)}
              </select>
              <div className="hub-mut" style={{ marginTop: 8 }}>{t('البوت يقفل صفقاته بسعر السوق ويوقف التداول الآلي.', 'The bot closes its trades at market price and turns auto-trading off.')}</div>
            </div>
            <Link className="hub-mut" href="/exchange-link">{t('تغيير المفتاح أو فصل بايننس', 'Change the key or unlink Binance')}</Link>
          </div>
        </div>
      )}
    </section>
  )
}

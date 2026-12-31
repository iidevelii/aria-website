'use client'
import { useState, useEffect } from 'react'
import { useLang } from '../ClientShell'
import { API_ORIGIN as API } from '../lib/api'

type ExchangeStatus = {
  linked: boolean
  can_spot: boolean
  can_futures: boolean
  auto_trade_enabled: boolean
  risk_pct_per_trade: string
  risk_mode: 'PERCENT' | 'FIXED_USD'
  risk_amount_usd: string | null
  market_pref: 'BOTH' | 'SPOT_ONLY' | 'FUTURES_ONLY'
  leverage_pref: number
  last_verified_at: string | null
  risk_pct_spot?: string | number | null
  risk_pct_futures?: string | number | null
  leverage_mode?: 'BOT' | 'FIXED'
  margin_mode?: 'AS_IS' | 'ISOLATED' | 'CROSSED'
  max_open_trades?: number
  max_floating_loss_pct?: string | number | null
}

type LinkState = { binance: ExchangeStatus; alpaca: ExchangeStatus }

type Wallet = {
  total_usd: number
  futures: { wallet_balance: number; unrealized_pnl: number; available_balance: number; open_positions: number } | null
  spot: { usdt: number; assets_value: number; total: number; assets: { asset: string; amount: number; value_usd: number }[] } | null
  errors: string[]
  baseline_usd: number | null
  baseline_at: string | null
  change_usd: number | null
  change_pct: number | null
  bot_realized_usd: number
  bot_wins: number
  bot_losses: number
  bot_open_trades: number
}

const UNLINKED: ExchangeStatus = {
  linked: false, can_spot: false, can_futures: false, auto_trade_enabled: false,
  risk_pct_per_trade: '1.0', risk_mode: 'PERCENT', risk_amount_usd: null,
  market_pref: 'BOTH', leverage_pref: 5, last_verified_at: null,
}

const num = (v: string | number | null | undefined, fallback: number) => {
  const n = typeof v === 'number' ? v : parseFloat(v ?? '')
  return Number.isFinite(n) ? n : fallback
}
const usd = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function Hint({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: '11.5px', color: 'var(--muted)', lineHeight: 1.6, marginTop: '5px' }}>{children}</div>
}

function GroupTitle({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: '13.5px', fontWeight: 800, margin: '22px 0 4px', paddingTop: '14px', borderTop: '1px solid var(--border)' }}>
      {children}
    </div>
  )
}

function SelectRow({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <select
      value={value} onChange={(e) => onChange(e.target.value)}
      style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: '8px', padding: '9px 12px', minHeight: '44px', color: 'var(--text)', fontSize: '13px', fontFamily: 'inherit', width: '100%' }}
    >
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  )
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '16px', padding: '20px', marginBottom: '16px' }}>
      {children}
    </div>
  )
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0', cursor: 'pointer' }}>
      <span style={{ fontSize: '13px' }}>{label}</span>
      <span
        onClick={() => onChange(!checked)}
        style={{
          width: '42px', height: '24px', borderRadius: '12px', position: 'relative', flexShrink: 0,
          background: checked ? 'var(--cyan)' : 'var(--surface-2)', border: '1px solid var(--border)', transition: 'background 0.15s',
        }}
      >
        <span style={{
          position: 'absolute', top: '2px', [checked ? 'right' : 'left']: '2px', width: '18px', height: '18px',
          borderRadius: '50%', background: checked ? '#000' : 'var(--muted)', transition: 'all 0.15s',
        }} />
      </span>
    </label>
  )
}

function SegRow<T extends string>({ options, value, onChange }: { options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <div style={{ display: 'flex', gap: '6px' }}>
      {options.map(([v, label]) => {
        const selected = value === v
        return (
          <button key={v} onClick={() => onChange(v)} style={{
            flex: 1, padding: '8px 6px', minHeight: '44px', fontSize: '11.5px', fontWeight: selected ? 800 : 500, cursor: 'pointer',
            background: selected ? 'rgba(0,229,255,0.15)' : 'transparent',
            border: `1px solid ${selected ? 'var(--cyan)' : 'var(--border)'}`,
            color: selected ? 'var(--cyan)' : 'var(--muted)', borderRadius: '10px', fontFamily: 'inherit',
          }}>
            {label}
          </button>
        )
      })}
    </div>
  )
}

export default function ExchangeLinkPage() {
  const { t } = useLang()
  const [state, setState] = useState<LinkState | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [settingsError, setSettingsError] = useState<Record<string, string>>({})

  const [linkModal, setLinkModal] = useState<null | { exchange: 'binance' | 'alpaca'; step: 'warning' | 'form' }>(null)
  const [apiKey, setApiKey] = useState('')
  const [apiSecret, setApiSecret] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [unlinkTarget, setUnlinkTarget] = useState<'binance' | 'alpaca' | null>(null)
  const [fixedRiskInput, setFixedRiskInput] = useState<Record<string, string>>({})

  const load = async () => {
    try {
      const r = await fetch(`${API}/v1/exchange-credentials`, { credentials: 'include' })
      if (r.status === 401) { setError('unauthenticated'); setLoading(false); return }
      if (!r.ok) throw new Error()
      const d = await r.json()
      setState({ binance: d.binance ?? UNLINKED, alpaca: d.alpaca ?? UNLINKED })
    } catch { setError('network') }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const [wallet, setWallet] = useState<Wallet | null>(null)
  const [walletLoading, setWalletLoading] = useState(false)
  const [walletError, setWalletError] = useState('')

  // نداء حي موقّع على بايننس: مرة عند الربط + زر تحديث يدوي فقط، بدون interval
  const loadWallet = async () => {
    setWalletLoading(true)
    setWalletError('')
    try {
      const r = await fetch(`${API}/v1/exchange-credentials/binance/wallet`, { credentials: 'include' })
      const j = await r.json().catch(() => null)
      if (!r.ok) {
        const d = j?.detail
        setWalletError(typeof d === 'string' && d ? d : (r.status === 404
          ? t('الحساب غير مربوط', 'Account not linked')
          : t('تعذّر قراءة المحفظة من بايننس', 'Could not read the wallet from Binance')))
      } else {
        setWallet(j as Wallet)
      }
    } catch {
      setWalletError(t('تعذّر الاتصال بالخادم', 'Could not reach the server'))
    }
    setWalletLoading(false)
  }

  const binanceLinked = state?.binance.linked ?? false
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (binanceLinked) loadWallet()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [binanceLinked])

  const updateSettings = async (exchange: 'binance' | 'alpaca', body: Record<string, unknown>) => {
    if (!state) return
    // تحديث متفائل فوري (نفس UX التطبيق) -- نرجّع القديم لو فشل الطلب، ونعرض
    // السبب الحقيقي من الخادم بدل ما الزر يرجع يقفل بصمت (شكوى مشتركين 2026-12-22)
    const prev = state
    setSettingsError(e => ({ ...e, [exchange]: '' }))
    setState({ ...state, [exchange]: { ...state[exchange], ...toSnake(body) } })
    const send = (b: Record<string, unknown>) => fetch(`${API}/v1/exchange-credentials/${exchange}/settings`, {
      method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(b),
    })
    try {
      let r = await send(body)
      let j = await r.json().catch(() => null)
      if (r.status === 403 && j?.detail?.code === 'totp_required') {
        const code = window.prompt(t('أدخل رمز التحقق الثنائي (2FA) من تطبيق المصادقة', 'Enter your 2FA code from the authenticator app'))
        if (!code) { setState(prev); return }
        r = await send({ ...body, totp_code: code.trim() })
        j = await r.json().catch(() => null)
      }
      if (!r.ok) {
        setState(prev)
        const d = j?.detail
        const msg = typeof d === 'string' ? d : (d?.message || t('تعذّر حفظ الإعداد، حاول مرة ثانية', 'Could not save the setting, please try again'))
        setSettingsError(e => ({ ...e, [exchange]: msg }))
        return
      }
      // الخادم هو المرجع: قد يرفض التفعيل بدون خطأ (مفتاح لم يُتحقق من منع السحب فيه)
      if (j && typeof j === 'object') setState(st => st ? { ...st, [exchange]: { ...st[exchange], ...j } } : st)
      if (body.auto_trade_enabled === true && j && j.auto_trade_enabled === false) {
        setSettingsError(e => ({ ...e, [exchange]: t(
          'ما تفعّل التنفيذ الآلي: المفتاح المربوط لم يُتحقق من أنه بدون صلاحية سحب. افصل الحساب واربطه من جديد بمفتاح بدون صلاحية سحب.',
          'Auto-execution was not enabled: the linked key is not verified as withdrawal-free. Unlink and relink with a key that has no withdrawal permission.') }))
      }
    } catch {
      setState(prev)
      setSettingsError(e => ({ ...e, [exchange]: t('تعذّر الاتصال بالخادم، حاول مرة ثانية', 'Could not reach the server, please try again') }))
    }
  }

  const toSnake = (body: Record<string, unknown>) => {
    const map: Record<string, string> = {
      auto_trade_enabled: 'auto_trade_enabled', risk_pct_per_trade: 'risk_pct_per_trade',
      risk_mode: 'risk_mode', risk_amount_usd: 'risk_amount_usd', market_pref: 'market_pref', leverage_pref: 'leverage_pref',
    }
    const out: Record<string, unknown> = {}
    for (const k in body) out[map[k] ?? k] = body[k]
    return out
  }

  const submitLink = async () => {
    if (!linkModal) return
    setSubmitting(true)
    setFormError('')
    try {
      const r = await fetch(`${API}/v1/exchange-credentials/link`, {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exchange: linkModal.exchange, api_key: apiKey.trim(), api_secret: apiSecret.trim() }),
      })
      const d = await r.json().catch(() => ({}))
      if (r.ok) {
        setLinkModal(null); setApiKey(''); setApiSecret('')
        await load()
      } else {
        setFormError(d.detail?.toString() || t('تعذّر الربط', 'Could not link'))
      }
    } catch { setFormError(t('خطأ شبكة', 'Network error')) }
    setSubmitting(false)
  }

  const doUnlink = async () => {
    if (!unlinkTarget) return
    try {
      await fetch(`${API}/v1/exchange-credentials/${unlinkTarget}`, { method: 'DELETE', credentials: 'include' })
    } catch {}
    setUnlinkTarget(null)
    await load()
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}>
      {t('جاري التحميل...', 'Loading...')}
    </div>
  )

  if (error === 'unauthenticated') return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}>
      {t('سجّل دخولك عشان تدير التداول الآلي', 'Log in to manage auto-trading')}
    </div>
  )

  if (!state) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--red)' }}>
      {t('تعذّر تحميل حالة الربط', 'Could not load link status')}
    </div>
  )

  const exchanges: { key: 'binance' | 'alpaca'; title: string; subtitle: [string, string] }[] = [
    { key: 'binance', title: 'Binance', subtitle: [t('كريبتو — فيوتشر/سبوت', 'Crypto — Futures/Spot'), ''] },
  ]

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--text)', padding: '32px 20px' }}>
      <div style={{ maxWidth: '720px', margin: '0 auto' }}>
        <h1 style={{ fontSize: '26px', fontWeight: 900, marginBottom: '20px' }}>⚡ {t('التداول الآلي', 'Auto-Trade')}</h1>

        <div style={{
          display: 'flex', alignItems: 'flex-start', gap: '10px', background: 'rgba(255,68,85,0.1)',
          border: '1px solid rgba(255,68,85,0.35)', borderRadius: '12px', padding: '14px', marginBottom: '20px',
        }}>
          <span style={{ fontSize: '18px', lineHeight: 1 }}>⚠️</span>
          <p style={{ fontSize: '12.5px', lineHeight: 1.6, margin: 0 }}>
            {t(
              'التداول الآلي ينفّذ صفقات حقيقية بحسابك مباشرة، بدون تأكيد يدوي لكل صفقة. المخاطرة على مسؤوليتك الكاملة. لا نحتفظ بأي صلاحية سحب أموال — نرفض تخزين أي مفتاح يقدر يسحب فلوس.',
              'Auto-trading executes real trades on your account directly, with no manual confirmation per trade. The risk is entirely your own. We never hold withdrawal permission — any key with withdrawal enabled is auto-rejected.'
            )}
          </p>
        </div>

        {exchanges.map(({ key, title, subtitle }) => {
          const s = state[key]
          return (
            <Card key={key}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: s.linked ? '14px' : '10px' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: '15px' }}>{title}</div>
                  <div style={{ fontSize: '12px', color: 'var(--muted)' }}>{subtitle[0]}</div>
                </div>
                <span style={{ color: s.linked ? 'var(--green)' : 'var(--muted)', fontSize: '18px' }}>
                  {s.linked ? '✓' : '⛓️‍💥'}
                </span>
              </div>

              {!s.linked ? (
                <button
                  onClick={() => setLinkModal({ exchange: key, step: 'warning' })}
                  style={{
                    width: '100%', padding: '11px', fontSize: '13px', fontWeight: 700, cursor: 'pointer',
                    background: 'transparent', border: '1px solid var(--cyan)', color: 'var(--cyan)', borderRadius: '10px', fontFamily: 'inherit',
                  }}
                >
                  {t('ربط الحساب', 'Link account')}
                </button>
              ) : (
                <>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--green)', marginBottom: '12px' }}>
                    {t('مربوط', 'Linked')}
                    {(s.can_futures || s.can_spot) && ' — '}
                    {[s.can_futures && t('فيوتشر', 'Futures'), s.can_spot && t('سبوت', 'Spot')].filter(Boolean).join(' · ')}
                  </div>

                  {key === 'binance' && (
                    <WalletBlock
                      wallet={wallet} loading={walletLoading} error={walletError} onRefresh={loadWallet}
                      t={t}
                    />
                  )}

                  <Toggle
                    checked={s.auto_trade_enabled}
                    onChange={(v) => updateSettings(key, { auto_trade_enabled: v })}
                    label={t('التنفيذ الآلي', 'Auto-execution')}
                  />
                  {settingsError[key] && (
                    <div role="alert" style={{ marginTop: '10px', padding: '10px 12px', fontSize: '12.5px', lineHeight: 1.6, borderRadius: '10px', background: 'rgba(255,68,85,0.10)', border: '1px solid rgba(255,68,85,0.45)', color: '#ff8a95' }}>
                      {settingsError[key]}
                    </div>
                  )}

                  {key === 'binance' && (
                    <>
                      <GroupTitle>{t('إعدادات عامة', 'General settings')}</GroupTitle>

                      <div style={{ fontSize: '13px', margin: '8px 0 6px' }}>{t('السوق', 'Market')}</div>
                      <SegRow
                        value={s.market_pref}
                        onChange={(v) => updateSettings(key, { market_pref: v })}
                        options={[['BOTH', t('كلاهما', 'Both')], ['SPOT_ONLY', t('سبوت فقط', 'Spot only')], ['FUTURES_ONLY', t('فيوتشر فقط', 'Futures only')]]}
                      />
                      <Hint>{t('أي سوق ينفّذ فيه البوت صفقاتك.', 'Which market the bot trades in for you.')}</Hint>

                      <div style={{ fontSize: '13px', margin: '14px 0 6px' }}>{t('أقصى عدد صفقات مفتوحة', 'Max open trades')}</div>
                      <SelectRow
                        value={String(s.max_open_trades ?? 0)}
                        onChange={(v) => updateSettings(key, { max_open_trades: Number(v) })}
                        options={[[ '0', t('بلا حد', 'No limit') ], ...Array.from({ length: 50 }, (_, i) => [String(i + 1), String(i + 1)] as [string, string])]}
                      />
                      <Hint>{t('لو وصلت العدد ما يفتح البوت صفقات جديدة لين تنغلق وحدة.', 'At the limit, the bot opens no new trades until one closes.')}</Hint>

                      <div style={{ fontSize: '13px', margin: '14px 0 6px' }}>{t('إيقاف عند الخسارة العائمة', 'Floating-loss stop')}</div>
                      <SelectRow
                        value={String([5, 10, 15, 20, 30, 50].includes(num(s.max_floating_loss_pct, 0)) ? num(s.max_floating_loss_pct, 0) : 0)}
                        onChange={(v) => updateSettings(key, { max_floating_loss_pct: Number(v) })}
                        options={[['0', t('مطفي', 'Off')], ...[5, 10, 15, 20, 30, 50].map((n) => [String(n), `${n}%`] as [string, string])]}
                      />
                      <Hint>{t(
                        'لو وصلت الخسارة العائمة لصفقاتك الآلية هذي النسبة من محفظتك، تُغلق كل الصفقات الآلية بسعر السوق ويتوقف التنفيذ الآلي.',
                        'If the floating loss of your auto-trades reaches this % of your wallet, all auto-trades are closed at market and auto-execution is turned off.')}</Hint>
                      {num(s.max_floating_loss_pct, 0) > 0 && ![5, 10, 15, 20, 30, 50].includes(num(s.max_floating_loss_pct, 0)) && (
                        <Hint>{t(`القيمة الحالية ${num(s.max_floating_loss_pct, 0)}% (مضبوطة من مكان آخر). اختر قيمة من القائمة لتغييرها.`, `Current value is ${num(s.max_floating_loss_pct, 0)}% (set elsewhere). Pick from the list to change it.`)}</Hint>
                      )}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '14px 0 4px' }}>
                        <span style={{ fontSize: '13px' }}>{t('طريقة المخاطرة', 'Risk mode')}</span>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          {(['PERCENT', 'FIXED_USD'] as const).map((m) => {
                            const selected = s.risk_mode === m
                            return (
                              <button key={m} onClick={() => updateSettings(key, { risk_mode: m })} style={{
                                padding: '5px 12px', minHeight: '44px', fontSize: '12px', fontWeight: 700, cursor: 'pointer',
                                background: selected ? 'rgba(0,229,255,0.15)' : 'transparent',
                                border: `1px solid ${selected ? 'var(--cyan)' : 'var(--border)'}`,
                                color: selected ? 'var(--cyan)' : 'var(--muted)', borderRadius: '8px', fontFamily: 'inherit',
                              }}>
                                {m === 'PERCENT' ? t('نسبة%', 'Percent') : t('مبلغ ثابت', 'Fixed $')}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                      <Hint>{t('نسبة من محفظتك لكل صفقة، أو مبلغ ثابت بالدولار.', 'A percent of your wallet per trade, or a fixed dollar amount.')}</Hint>
                      {s.risk_mode === 'FIXED_USD' && (
                        <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                          <input
                            type="number" min={1} max={100000} dir="ltr"
                            placeholder={t('مبلغ ثابت لكل صفقة', 'Fixed amount per trade')}
                            defaultValue={s.risk_amount_usd ?? ''}
                            onChange={(e) => setFixedRiskInput({ ...fixedRiskInput, [key]: e.target.value })}
                            style={{ flex: 1, minHeight: '44px', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: '8px', padding: '9px 12px', color: 'var(--text)', fontSize: '13px', fontFamily: 'inherit' }}
                          />
                          <button
                            onClick={() => {
                              const v = parseFloat(fixedRiskInput[key] ?? s.risk_amount_usd ?? '')
                              if (v >= 1 && v <= 100000) updateSettings(key, { risk_amount_usd: v })
                            }}
                            style={{ padding: '9px 16px', minHeight: '44px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', background: 'var(--cyan)', color: '#000', border: 'none', borderRadius: '8px', fontFamily: 'inherit' }}
                          >
                            {t('حفظ', 'Save')}
                          </button>
                        </div>
                      )}
                      {s.risk_mode === 'FIXED_USD' && <Hint>{t('هذا حجم الصفقة الكامل. بالفيوتشر المخصوم من رصيدك = المبلغ ÷ الرافعة (مثال: 150 برافعة 5 = 30). تبي ينخصم 150؟ اكتب 750.', 'This is the full trade size. In futures the margin taken from your balance = amount ÷ leverage (e.g. 150 at 5x = 30). To have 150 taken, enter 750.')}</Hint>}

                      <GroupTitle>{t('إعدادات الفيوتشر', 'Futures settings')}</GroupTitle>

                      <div style={{ fontSize: '13px', margin: '8px 0 6px' }}>{t('نوع الرافعة', 'Leverage mode')}</div>
                      <SegRow
                        value={s.leverage_mode ?? 'BOT'}
                        onChange={(v) => updateSettings(key, { leverage_mode: v })}
                        options={[['BOT', t('حسب البوت', 'Bot decides')], ['FIXED', t('ثابتة', 'Fixed')]]}
                      />
                      <Hint>{(s.leverage_mode ?? 'BOT') === 'FIXED'
                        ? t('كل الصفقات بنفس الرافعة اللي تحددها تحت.', 'Every trade uses the leverage you set below.')
                        : t('كل إشارة بالرافعة اللي يحددها البوت، بحد أقصى الرافعة اللي تحددها تحت.', "Each signal uses the bot's own leverage, capped at the value you set below.")}</Hint>

                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', margin: '14px 0 6px' }}>
                        <span>{(s.leverage_mode ?? 'BOT') === 'FIXED' ? t('الرافعة الثابتة', 'Fixed leverage') : t('أقصى رافعة', 'Max leverage')}</span>
                        <span style={{ color: 'var(--cyan)', fontWeight: 700 }}>{s.leverage_pref}x</span>
                      </div>
                      <SegRow
                        value={String(s.leverage_pref)}
                        onChange={(v) => updateSettings(key, { leverage_pref: Number(v) })}
                        options={[1, 2, 3, 5, 10, 15, 20, 25, 30, 35].map((n) => [String(n), `${n}x`] as [string, string])}
                      />
                      <Hint>{t('الرافعة العالية ترفع الربح والخسارة معاً.', 'Higher leverage magnifies both gains and losses.')}</Hint>

                      <div style={{ fontSize: '13px', margin: '14px 0 6px' }}>{t('نوع الهامش', 'Margin mode')}</div>
                      <SegRow
                        value={s.margin_mode ?? 'AS_IS'}
                        onChange={(v) => updateSettings(key, { margin_mode: v })}
                        options={[['AS_IS', t('حسب بايننس', 'As on Binance')], ['ISOLATED', t('معزول', 'Isolated')], ['CROSSED', t('متبادل', 'Cross')]]}
                      />
                      <Hint>{t('«حسب بايننس» ما يغيّر شي من إعداداتك الحالية على بايننس.', '"As on Binance" leaves your current Binance setting unchanged.')}</Hint>

                      {s.risk_mode === 'PERCENT' && (
                        <RiskSlider
                          label={t('نسبة الدخول (فيوتشر)', 'Futures size %')}
                          hint={t('نسبة من رصيدك المتاح تدخل بها كل صفقة فيوتشر.', 'Share of your available balance used for each futures trade.')}
                          value={num(s.risk_pct_futures, num(s.risk_pct_per_trade, 1))}
                          onCommit={(v) => updateSettings(key, { risk_pct_futures: v })}
                        />
                      )}

                      <GroupTitle>{t('إعدادات السبوت', 'Spot settings')}</GroupTitle>
                      {s.risk_mode === 'PERCENT' ? (
                        <RiskSlider
                          label={t('نسبة الدخول (سبوت)', 'Spot size %')}
                          hint={t('نسبة من رصيدك المتاح تدخل بها كل صفقة سبوت.', 'Share of your available balance used for each spot trade.')}
                          value={num(s.risk_pct_spot, num(s.risk_pct_per_trade, 1))}
                          onCommit={(v) => updateSettings(key, { risk_pct_spot: v })}
                        />
                      ) : (
                        <Hint>{t('طريقة المخاطرة الحالية «مبلغ ثابت»؛ غيّرها لـ«نسبة%» لتعديل نسبة السبوت.', 'Risk mode is "Fixed $"; switch to "Percent" to edit the spot risk %.')}</Hint>
                      )}
                    </>
                  )}

                  <div style={{ textAlign: 'left', marginTop: '10px' }}>
                    <button
                      onClick={() => setUnlinkTarget(key)}
                      style={{ background: 'none', border: 'none', color: 'var(--red)', fontSize: '12.5px', cursor: 'pointer', fontFamily: 'inherit', padding: 0 }}
                    >
                      {t('فك الربط', 'Unlink')}
                    </button>
                  </div>
                </>
              )}
            </Card>
          )
        })}
      </div>

      {/* ── نافذة تحذير المخاطرة ── */}
      {linkModal?.step === 'warning' && (
        <Modal onClose={() => setLinkModal(null)}>
          <h3 style={{ marginTop: 0, marginBottom: '14px' }}>{t('تنبيه مخاطر التداول الآلي', 'Auto-trade risk notice')}</h3>
          <p style={{ fontSize: '13px', color: 'var(--muted)', lineHeight: 1.7 }}>
            {t(
              'راح يقوم الحساب بفتح وإغلاق صفقات حقيقية تلقائياً بدون تأكيد يدوي لكل صفقة، بناءً على إشارات DevelBot. التداول بالرافعة خصوصاً عالي المخاطر وقد يؤدي لخسارة كامل رأس المال المخصَّص. هذا قرارك الكامل، DevelBot أداة تحليل ولا يضمن أي نتيجة.',
              'Your account will open and close real trades automatically with no manual confirmation per trade, based on DevelBot signals. Leveraged trading especially is high-risk and can lose your entire allocated capital. This is your own decision — DevelBot is an analysis tool and guarantees no outcome.'
            )}
            <br /><br />
            {t(
              'المفتاح لازم يكون بدون صلاحية سحب أموال (Withdrawal) — سنرفضه تلقائياً لو كانت مفعّلة.',
              'The key must not have withdrawal permission — we auto-reject it if enabled.'
            )}
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '18px' }}>
            <button onClick={() => setLinkModal(null)} style={btnGhost}>{t('إلغاء', 'Cancel')}</button>
            <button onClick={() => setLinkModal({ exchange: linkModal.exchange, step: 'form' })} style={btnPrimary}>
              {t('أوافق، أكمل', 'I agree, continue')}
            </button>
          </div>
        </Modal>
      )}

      {/* ── نافذة إدخال المفتاح ── */}
      {linkModal?.step === 'form' && (
        <Modal onClose={() => !submitting && setLinkModal(null)}>
          <h3 style={{ marginTop: 0, marginBottom: '14px' }}>
            {t('مفاتيح', 'Keys for')} {linkModal.exchange === 'binance' ? 'Binance' : 'Alpaca'}
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <input
              value={apiKey} onChange={(e) => setApiKey(e.target.value)} dir="ltr" placeholder="API Key"
              style={inputStyle}
            />
            <input
              value={apiSecret} onChange={(e) => setApiSecret(e.target.value)} dir="ltr" type="password" placeholder="API Secret"
              style={inputStyle}
            />
          </div>
          {formError && <div style={{ color: 'var(--red)', fontSize: '12px', marginTop: '10px' }}>{formError}</div>}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '18px' }}>
            <button onClick={() => setLinkModal(null)} disabled={submitting} style={btnGhost}>{t('إلغاء', 'Cancel')}</button>
            <button onClick={submitLink} disabled={submitting || !apiKey.trim() || !apiSecret.trim()} style={btnPrimary}>
              {submitting ? t('جاري الربط...', 'Linking...') : t('ربط', 'Link')}
            </button>
          </div>
        </Modal>
      )}

      {/* ── تأكيد فك الربط ── */}
      {unlinkTarget && (
        <Modal onClose={() => setUnlinkTarget(null)}>
          <h3 style={{ marginTop: 0, marginBottom: '10px' }}>{t('فك الربط؟', 'Unlink?')}</h3>
          <p style={{ fontSize: '13px', color: 'var(--muted)' }}>
            {t('راح يتوقف التنفيذ الآلي فوراً ويُحذف المفتاح المخزَّن.', 'Auto-execution stops immediately and the stored key is deleted.')}
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '18px' }}>
            <button onClick={() => setUnlinkTarget(null)} style={btnGhost}>{t('إلغاء', 'Cancel')}</button>
            <button onClick={doUnlink} style={{ ...btnPrimary, background: 'var(--red)' }}>{t('فك الربط', 'Unlink')}</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function RiskSlider({ label, hint, value, onCommit }: { label: string; hint: string; value: number; onCommit: (v: number) => void }) {
  // قيمة محلية أثناء السحب، وحفظ واحد عند الإفلات (بدل طلب لكل خطوة)
  const [draft, setDraft] = useState<number | null>(null)
  const shown = draft ?? value
  const commit = () => { if (draft !== null) { onCommit(draft); setDraft(null) } }
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', margin: '14px 0 4px' }}>
        <span>{label}</span>
        <span style={{ color: 'var(--cyan)', fontWeight: 700 }}>{shown.toFixed(1)}%</span>
      </div>
      <input
        type="range" min={0.1} max={40} step={0.1} dir="ltr" aria-label={label}
        value={shown}
        onChange={(e) => setDraft(parseFloat(e.target.value))}
        onPointerUp={commit} onKeyUp={commit} onBlur={commit}
        style={{ width: '100%', minHeight: '44px', accentColor: 'var(--cyan)' }}
      />
      <Hint>{hint}</Hint>
    </>
  )
}

function WalletBlock({ wallet, loading, error, onRefresh, t }: {
  wallet: Wallet | null; loading: boolean; error: string; onRefresh: () => void
  t: (ar: string, en: string) => string
}) {
  const row = (label: string, value: React.ReactNode) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', fontSize: '12.5px', padding: '3px 0' }}>
      <span style={{ color: 'var(--muted)' }}>{label}</span>
      <span dir="ltr" style={{ fontWeight: 600 }}>{value}</span>
    </div>
  )
  const pnlColor = (n: number) => (n >= 0 ? 'var(--green)' : 'var(--red)')
  const w = wallet
  return (
    <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: '12px', padding: '14px', marginBottom: '14px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
        <span style={{ fontSize: '14px', fontWeight: 800 }}>{t('محفظتي', 'My wallet')}</span>
        <button
          onClick={onRefresh} disabled={loading}
          style={{ minHeight: '44px', minWidth: '44px', padding: '0 14px', fontSize: '12px', fontWeight: 700, cursor: loading ? 'default' : 'pointer', background: 'transparent', border: '1px solid var(--border)', color: 'var(--cyan)', borderRadius: '10px', fontFamily: 'inherit', opacity: loading ? 0.6 : 1 }}
        >
          {loading ? t('جاري التحديث...', 'Refreshing...') : t('تحديث', 'Refresh')}
        </button>
      </div>

      {error && (
        <div role="alert" style={{ padding: '10px 12px', fontSize: '12.5px', lineHeight: 1.6, borderRadius: '10px', background: 'rgba(255,68,85,0.10)', border: '1px solid rgba(255,68,85,0.45)', color: '#ff8a95', marginBottom: '8px' }}>
          {error}
        </div>
      )}

      {!w && loading && <div style={{ fontSize: '12.5px', color: 'var(--muted)' }}>{t('جاري قراءة المحفظة...', 'Reading wallet...')}</div>}
      {!w && !loading && !error && <div style={{ fontSize: '12.5px', color: 'var(--muted)' }}>{t('لا توجد بيانات بعد.', 'No data yet.')}</div>}

      {w && (
        <div style={{ opacity: loading ? 0.6 : 1 }}>
          <div dir="ltr" style={{ textAlign: 'start', fontSize: '24px', fontWeight: 900 }}>{usd(w.total_usd)}</div>
          {w.change_usd !== null && w.change_usd !== undefined ? (
            <div dir="ltr" style={{ textAlign: 'start', fontSize: '12.5px', fontWeight: 700, color: pnlColor(w.change_usd), marginBottom: '4px' }}>
              {w.change_usd >= 0 ? '+' : ''}{usd(w.change_usd)}
              {w.change_pct !== null && w.change_pct !== undefined && ` (${w.change_pct >= 0 ? '+' : ''}${w.change_pct.toFixed(2)}%)`}
              <span style={{ color: 'var(--muted)', fontWeight: 500 }}> {t('منذ الربط', 'since linking')}</span>
            </div>
          ) : (
            <div style={{ fontSize: '12px', color: 'var(--muted)', marginBottom: '4px' }}>{t('التغيّر منذ الربط يظهر بعد أول قراءة.', 'Change since linking appears after the first read.')}</div>
          )}

          <div style={{ borderTop: '1px solid var(--border)', marginTop: '8px', paddingTop: '8px' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, marginBottom: '2px' }}>{t('الفيوتشر', 'Futures')}</div>
            {w.futures ? (
              <>
                {row(t('الرصيد', 'Balance'), usd(w.futures.wallet_balance))}
                {row(t('ربح/خسارة عائم', 'Unrealized PnL'), <span style={{ color: pnlColor(w.futures.unrealized_pnl) }}>{usd(w.futures.unrealized_pnl)}</span>)}
                {row(t('صفقات مفتوحة', 'Open positions'), w.futures.open_positions)}
              </>
            ) : <div style={{ fontSize: '12px', color: 'var(--muted)' }}>{t('غير متاح', 'Not available')}</div>}
          </div>

          <div style={{ borderTop: '1px solid var(--border)', marginTop: '8px', paddingTop: '8px' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, marginBottom: '2px' }}>{t('السبوت', 'Spot')}</div>
            {w.spot ? (
              <>
                {row(t('الإجمالي', 'Total'), usd(w.spot.total))}
                {row('USDT', usd(w.spot.usdt))}
                {row(t('العملات', 'Coins'), usd(w.spot.assets_value))}
              </>
            ) : <div style={{ fontSize: '12px', color: 'var(--muted)' }}>{t('غير متاح', 'Not available')}</div>}
          </div>

          <div style={{ borderTop: '1px solid var(--border)', marginTop: '8px', paddingTop: '8px' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, marginBottom: '2px' }}>{t('صفقات البوت', 'Bot trades')}</div>
            {row(t('ربح محقق', 'Realized profit'), <span style={{ color: pnlColor(w.bot_realized_usd) }}>{w.bot_realized_usd >= 0 ? '+' : ''}{usd(w.bot_realized_usd)}</span>)}
            {row(t('رابحة / خاسرة / مفتوحة', 'Wins / losses / open'), `${w.bot_wins} / ${w.bot_losses} / ${w.bot_open_trades}`)}
          </div>

          {w.errors && w.errors.length > 0 && (
            <div style={{ fontSize: '11.5px', color: '#ff8a95', marginTop: '8px', lineHeight: 1.6 }}>{w.errors.join(' · ')}</div>
          )}
        </div>
      )}

      <div style={{ fontSize: '11px', color: 'var(--muted)', lineHeight: 1.6, marginTop: '10px' }}>
        {t(
          'التغيّر منذ الربط يشمل إيداعاتك وسحوباتك أنت. الربح المحقق قبل الرسوم.',
          'Change since linking includes your own deposits and withdrawals. Realized profit is before fees.')}
      </div>
    </div>
  )
}

function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex',
      alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 100,
    }}>
      <div onClick={(e) => e.stopPropagation()} style={{
        background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '16px',
        padding: '22px', maxWidth: '420px', width: '100%',
      }}>
        {children}
      </div>
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: '8px',
  padding: '10px 12px', color: 'var(--text)', fontSize: '13px', fontFamily: 'inherit',
}
const btnGhost: React.CSSProperties = {
  padding: '9px 18px', fontSize: '13px', fontWeight: 600, cursor: 'pointer',
  background: 'transparent', border: 'none', color: 'var(--muted)', fontFamily: 'inherit',
}
const btnPrimary: React.CSSProperties = {
  padding: '9px 18px', fontSize: '13px', fontWeight: 700, cursor: 'pointer',
  background: 'var(--cyan)', color: '#000', border: 'none', borderRadius: '8px', fontFamily: 'inherit',
}

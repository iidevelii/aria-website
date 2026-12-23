'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useLang, useAuth } from '../ClientShell'
import { API_ORIGIN as API } from '../lib/api'
import { apiFetch } from '../lib/apiFetch'

type Billing = { wallet: string; plans: { key: string; price: number; months: number }[] }
type Done = { subscription_end: string; invite_link: string | null }

export default function PayForm() {
  const { t } = useLang()
  const { refresh } = useAuth()
  const [b, setB] = useState<Billing | null>(null)
  const [failed, setFailed] = useState(false)
  const [plan, setPlan] = useState('1')
  const [txid, setTxid] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [copied, setCopied] = useState(false)
  const [done, setDone] = useState<Done | null>(null)

  useEffect(() => {
    apiFetch<Billing>(`${API}/v1/billing/plans`).then(r => { if (r.ok) setB(r.data); else setFailed(true) })
  }, [])

  const name = (m: number) => m === 1 ? t('شهر', '1 month') : m === 12 ? t('سنة', '1 year') : t(`${m} أشهر`, `${m} months`)
  const copy = () => navigator.clipboard.writeText(b?.wallet ?? '').then(() => {
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }).catch(() => {})
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setMsg('')
    try {
      const r = await fetch(`${API}/v1/billing/verify`, {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ txid }),
      })
      const j = await r.json().catch(() => null)
      if (r.ok) { setDone(j); refresh() }
      else setMsg(typeof j?.detail === 'string' ? j.detail : t('ما قدرنا نتحقق الآن، جرّب بعد دقيقة', 'Could not verify right now, try again in a minute'))
    } catch {
      setMsg(t('تعذّر الاتصال بالخادم. جرّب مرة ثانية بنفس رقم التحويل.', 'Could not reach the server. Try again with the same transfer number.'))
    }
    setBusy(false)
  }

  if (failed) return <div className="glass-card" role="alert">{t('تعذّر تحميل الباقات، حدّث الصفحة.', 'Could not load the plans, refresh the page.')}</div>
  if (!b) return <div className="glass-card">{t('جاري التحميل...', 'Loading...')}</div>
  if (done) return (
    <div className="glass-card" style={{ textAlign: 'center' }} role="status">
      <h2 style={{ fontSize: 22, fontWeight: 900, color: 'var(--green)', marginBottom: 8 }}>{t('تفعّل اشتراكك', 'Your subscription is active')}</h2>
      <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>{t('ينتهي في', 'Ends on')} <bdi dir="ltr">{done.subscription_end.slice(0, 10)}</bdi></p>
      {done.invite_link ? (
        <a className="btn-primary" style={{ display: 'flex', justifyContent: 'center', padding: 14, marginBottom: 12 }} href={done.invite_link} target="_blank" rel="noopener noreferrer">{t('ادخل قناة المشتركين', 'Join the subscriber channel')}</a>
      ) : (
        <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 12 }}>{t('راسل @DEVEL_SUPPORT عشان يعطيك رابط قناة المشتركين.', 'Message @DEVEL_SUPPORT for the subscriber channel link.')}</p>
      )}
      <Link href="/dashboard" style={{ color: 'var(--cyan)', fontSize: 14 }}>{t('كمّل من لوحة التحكم', 'Continue in the dashboard')}</Link>
    </div>
  )

  const price = b.plans.find(p => p.key === plan)?.price
  const h = { fontSize: 15, fontWeight: 800, margin: '22px 0 10px', color: 'var(--text)' } as const
  return (
    <form className="glass-card" onSubmit={submit}>
      <h2 style={{ ...h, marginTop: 0 }}>{t('1. اختر الباقة', '1. Choose a plan')}</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
        {b.plans.map(p => (
          <button key={p.key} type="button" aria-pressed={plan === p.key} onClick={() => setPlan(p.key)} style={{
            background: plan === p.key ? 'var(--cyan-soft)' : 'var(--surface-2)', border: `2px solid ${plan === p.key ? 'var(--cyan)' : 'var(--border)'}`,
            borderRadius: 14, padding: 16, cursor: 'pointer', fontFamily: 'inherit', color: 'var(--text)',
          }}>
            <span style={{ display: 'block', fontSize: 26, fontWeight: 900 }}>${p.price}</span>
            <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{name(p.months)}</span>
          </button>
        ))}
      </div>

      <h2 style={h}>{t('2. حوّل', '2. Transfer')} <bdi dir="ltr">{price} USDT</bdi></h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, lineHeight: 1.8, margin: '0 0 10px' }}>
        {t('على شبكة TRC20 (Tron) فقط. التحويل على أي شبكة ثانية ممكن يضيع.', 'On the TRC20 (Tron) network only. Funds sent on another network can be lost.')}
      </p>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 12, padding: 10 }}>
        <code dir="ltr" style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere', fontSize: 13 }}>{b.wallet}</code>
        <button type="button" className="btn-primary" style={{ padding: '12px 14px', fontSize: 13 }} onClick={copy}>{copied ? t('انتسخ ✓', 'Copied ✓') : t('نسخ', 'Copy')}</button>
      </div>

      <h2 style={h}><label htmlFor="txid">{t('3. الصق رقم التحويل (TXID)', '3. Paste the transfer number (TXID)')}</label></h2>
      <input id="txid" className="input" dir="ltr" required value={txid} onChange={e => setTxid(e.target.value)} autoComplete="off" />
      <p style={{ color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.8, margin: '8px 0 14px' }}>
        {t('تلقاه في تفاصيل عملية السحب في بايننس أو محفظتك.', 'You will find it in the withdrawal details in Binance or your wallet.')}
      </p>
      {msg && (
        <div role="alert" style={{ background: 'var(--red-soft)', border: '1px solid rgba(240,64,96,.4)', borderRadius: 10, padding: 12, fontSize: 13.5, lineHeight: 1.7, marginBottom: 14, whiteSpace: 'pre-line' }}>{msg}</div>
      )}
      <button className="btn-primary" disabled={busy || !txid.trim()} style={{ width: '100%', padding: 14, justifyContent: 'center' }}>
        {busy ? t('نتحقق من التحويل...', 'Checking the transfer...') : t('فعّل اشتراكي', 'Activate my subscription')}
      </button>
      <p style={{ color: 'var(--text-secondary)', fontSize: 13, textAlign: 'center', marginTop: 14 }}>
        {t('واجهتك مشكلة؟', 'Having trouble?')} <a href="https://t.me/devel_support" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--cyan)' }}>@devel_support</a>
      </p>
    </form>
  )
}

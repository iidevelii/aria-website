'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useLang, useAuth } from '../ClientShell'
import { API_ORIGIN } from '../lib/api'
import { isLiveTrade } from '../lib/engines'

export default function Stats() {
  const { t, lang } = useLang()
  const { user } = useAuth()
  const [period, setPeriod] = useState<'LIVE' | 'DEV'>('LIVE')
  const [market, setMarket] = useState<'ALL' | 'SPOT' | 'FUTURES'>('ALL')
  const [signals, setSignals] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [activeMonth, setActiveMonth] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'WIN' | 'LOSS'>('ALL')

  useEffect(() => {
    fetch(`${API_ORIGIN}/signals?limit=1000`)
      .then(r => r.json())
      .then(d => {
        setSignals(Array.isArray(d) ? d : [])
        setLoading(false)
      })
      .catch(() => { setLoadError(true); setLoading(false) })
  }, [])

  // تجميع الصفقات حسب الشهر
  const months: Record<string, any[]> = {}
  const hasDev = signals.some(s => !isLiveTrade(s))
  signals.filter(s => isLiveTrade(s) === (period === 'LIVE') && (market === 'ALL' || (s.market || 'FUTURES') === market)).forEach(s => {
    const date = new Date(s.created_at)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    if (!months[key]) months[key] = []
    months[key].push(s)
  })

  const monthKeys = Object.keys(months).sort().reverse()
  // الافتراضي: مجموع كل الأشهر
  const currentMonth = months[activeMonth] ? activeMonth : 'ALL'
  const currentSignals = currentMonth === 'ALL' ? monthKeys.flatMap(k => months[k]) : months[currentMonth]

  const wins = currentSignals.filter(s => s.status === 'WIN')
  const losses = currentSignals.filter(s => s.status === 'LOSS')
  const open = currentSignals.filter(s => s.status === 'OPEN')
  const closed = wins.length + losses.length
  const winRate = closed > 0 ? Math.round(wins.length / closed * 100) : 0
  const totalPnlWin = wins.reduce((sum, s) => sum + parseFloat(s.pnl_pct || '0'), 0)
  const totalPnlLoss = losses.reduce((sum, s) => sum + parseFloat(s.pnl_pct || '0'), 0)
  const netPnl = totalPnlWin + totalPnlLoss

  const tableSignals = statusFilter === 'ALL' ? currentSignals : currentSignals.filter(s => s.status === statusFilter)

  const getDuration = (s: any) => {
    if (!s.closed_at) return '—'
    const diff = new Date(s.closed_at).getTime() - new Date(s.created_at).getTime()
    const hours = Math.floor(diff / 3600000)
    const mins = Math.floor((diff % 3600000) / 60000)
    return lang === 'ar' ? `${hours}س ${mins}د` : `${hours}h ${mins}m`
  }

  const monthName = (key: string) => {
    if (key === 'ALL') return t('كل الأشهر', 'All months')
    const [year, month] = key.split('-')
    const namesAr = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر']
    const namesEn = ['January','February','March','April','May','June','July','August','September','October','November','December']
    const names = lang === 'ar' ? namesAr : namesEn
    return `${names[parseInt(month) - 1]} ${year}`
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ color: 'var(--cyan)', fontWeight: 700 }}>{t('جاري التحميل...', 'Loading...')}</div>
    </div>
  )

  if (loadError) return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)' }}>
      <div style={{ fontSize: '32px' }}>⚠️</div>
      <div>{t('تعذّر تحميل البيانات، تحقق من اتصالك وحاول مرة ثانية', 'Failed to load data, check your connection and try again')}</div>
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--text)', padding: '24px 20px' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
          <div>
            <h1 style={{ fontSize: '28px', fontWeight: 900, marginBottom: '4px' }}>{t('📊 إحصائيات الصفقات', '📊 Trade Statistics')}</h1>
            <p style={{ color: 'var(--muted)', fontSize: '14px' }}>{period === 'LIVE'
              ? t('كل صفقات الاستراتيجيات المفعّلة الآن، الرابحة والخاسرة. نسبة الفيوتشر محسوبة بالرافعة. لغير المشتركين تظهر الصفقة بعد 24 ساعة من إغلاقها.', 'Every trade from the strategies running now, wins and losses. Futures percentages include leverage. Non-subscribers see a trade 24 hours after it closes.')
              : t('صفقات استراتيجيات قديمة موقوفة من فترة تطوير البوت.', 'Trades from retired strategies during the development period.')}</p>
          </div>
          <Link href={user ? '/dashboard' : '/'} style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', color: 'var(--text)', textDecoration: 'none', padding: '10px 20px', borderRadius: '12px', fontSize: '13px', fontWeight: 700 }}>{user ? t('← الداشبورد', '← Dashboard') : t('← الرئيسية', '← Home')}</Link>
        </div>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
          {([
            ['ALL', t('الكل', 'All')], ['FUTURES', t('🔵 فيوتشر', '🔵 Futures')], ['SPOT', t('🟡 سبوت', '🟡 Spot')],
          ] as [typeof market, string][]).map(([key, label]) => (
            <button key={key} onClick={() => setMarket(key)} style={{ padding: '8px 18px', borderRadius: '10px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', border: `1px solid ${market === key ? 'var(--cyan)' : 'var(--border)'}`, background: 'var(--surface-2)', color: market === key ? 'var(--cyan)' : 'var(--muted)' }}>{label}</button>
          ))}
          {hasDev && (
            <button onClick={() => setPeriod(period === 'LIVE' ? 'DEV' : 'LIVE')} style={{ padding: '8px 18px', borderRadius: '10px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', border: '1px dashed var(--border)', background: 'transparent', color: 'var(--muted)' }}>
              {period === 'LIVE' ? t('نتائج فترة التطوير', 'Development-period results') : t('← البوت الحالي', '← Current bot')}
            </button>
          )}
        </div>

        {/* Months Tabs */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', overflowX: 'auto', paddingBottom: '4px' }}>
          {['ALL', ...monthKeys].map(key => (
            <button key={key} onClick={() => setActiveMonth(key)} style={{ padding: '8px 20px', borderRadius: '10px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', border: 'none', fontFamily: 'inherit', whiteSpace: 'nowrap', background: currentMonth === key ? 'var(--cyan)' : 'var(--surface-2)', color: currentMonth === key ? '#000' : 'var(--muted)', transition: 'all 0.2s' }}>
              {monthName(key)}
            </button>
          ))}
        </div>

        {/* Monthly Summary */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '12px', marginBottom: '24px' }}>
          {[
            { label: t('الصفقات', 'Trades'), value: closed + open.length, color: 'var(--text)' },
            { label: t('رابحة', 'Wins'), value: wins.length, color: 'var(--green)' },
            { label: t('خاسرة', 'Losses'), value: losses.length, color: 'var(--red)' },
            { label: t('مفتوحة', 'Open'), value: open.length, color: 'var(--yellow)' },
            { label: t('نسبة الفوز', 'Win Rate'), value: `${winRate}%`, color: winRate >= 60 ? 'var(--green)' : 'var(--yellow)' },
            { label: t('إجمالي الربح', 'Total Profit'), value: `+${totalPnlWin.toFixed(1)}%`, color: 'var(--green)' },
            { label: t('إجمالي الخسارة', 'Total Loss'), value: `${totalPnlLoss.toFixed(1)}%`, color: 'var(--red)' },
            { label: t('صافي الربح', 'Net Profit'), value: `${netPnl >= 0 ? '+' : ''}${netPnl.toFixed(1)}%`, color: netPnl >= 0 ? 'var(--green)' : 'var(--red)' },
          ].map((s, i) => (
            <div key={i} className="stat-card">
              <div style={{ fontSize: '20px', fontWeight: 900, color: s.color, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.value}</div>
              <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '4px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Signals Table */}
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '20px', overflow: 'hidden' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ fontWeight: 700, fontSize: '15px' }}>{t('سجل الصفقات', 'Trade Log')} · {monthName(currentMonth)}</div>
            <div style={{ display: 'flex', gap: '8px' }}>
              {([
                ['ALL', t('الكل', 'All'), currentSignals.length, 'var(--cyan)', 'rgba(0,196,239,0.15)'],
                ['WIN', t('رابحة', 'Winning'), wins.length, 'var(--green)', 'rgba(0,230,100,0.15)'],
                ['LOSS', t('خاسرة', 'Losing'), losses.length, 'var(--red)', 'rgba(255,85,85,0.15)'],
              ] as [typeof statusFilter, string, number, string, string][]).map(([key, label, count, color, bg]) => (
                <button key={key} onClick={() => setStatusFilter(key)} style={{
                  padding: '7px 16px', borderRadius: '10px', fontSize: '12px', fontWeight: 700,
                  cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s',
                  background: statusFilter === key ? bg : 'var(--surface-2)',
                  color: statusFilter === key ? color : 'var(--muted)',
                  border: statusFilter === key ? `1px solid ${color}` : '1px solid var(--border)',
                }}>
                  {label} ({count})
                </button>
              ))}
            </div>
          </div>
          {tableSignals.length === 0 ? (
            <div style={{ padding: '48px', textAlign: 'center', color: 'var(--muted)' }}>{t('لا توجد صفقات مطابقة لهذا الفلتر', 'No trades match this filter')}</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--muted)' }}>
                    {([
                      ['العملة', 'Coin'], ['الاتجاه', 'Direction'], ['الدخول', 'Entry'], ['الهدف', 'Target'],
                      ['الوقف', 'Stop'], ['الحالة', 'Status'], ['الربح/الخسارة', 'P/L'], ['تاريخ الدخول', 'Entry Date'],
                      ['تاريخ الإغلاق', 'Close Date'], ['المدة', 'Duration'], ['Score', 'Score'],
                    ] as [string, string][]).map(([ar, en]) => (
                      <th key={ar} style={{ padding: '12px 16px', textAlign: lang === 'en' ? 'left' : 'right', fontWeight: 600, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t(ar, en)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tableSignals.map((s: any) => (
                    <tr key={s.id} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.15s' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-2)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                      <td style={{ padding: '14px 16px', fontWeight: 800 }}>{s.pair}</td>
                      <td style={{ padding: '14px 16px' }}>
                        <span style={{ background: s.side === 'LONG' ? 'rgba(0,230,100,0.12)' : 'rgba(255,85,85,0.12)', color: s.side === 'LONG' ? 'var(--green)' : 'var(--red)', borderRadius: '6px', padding: '3px 10px', fontSize: '11px', fontWeight: 800 }}>{s.side}</span>
                      </td>
                      <td style={{ padding: '14px 16px', fontFamily: 'monospace' }}>${s.entry}</td>
                      <td style={{ padding: '14px 16px', fontFamily: 'monospace', color: 'var(--green)' }}>${s.tp}</td>
                      <td style={{ padding: '14px 16px', fontFamily: 'monospace', color: 'var(--red)' }}>${s.sl}</td>
                      <td style={{ padding: '14px 16px' }}>
                        <span title={s.status === 'VOID' ? t('أُلغيت إدارياً — عطل تقني (رمز مُلغى)، مو نتيجة تحليل', 'Administratively voided — a technical issue, not a trading outcome') : undefined} style={{ background: s.status === 'WIN' ? 'rgba(0,230,100,0.1)' : s.status === 'LOSS' ? 'rgba(255,85,85,0.1)' : s.status === 'VOID' ? 'rgba(255,255,255,0.06)' : 'rgba(251,191,36,0.1)', color: s.status === 'WIN' ? 'var(--green)' : s.status === 'LOSS' ? 'var(--red)' : s.status === 'VOID' ? 'var(--muted)' : 'var(--yellow)', borderRadius: '6px', padding: '3px 10px', fontSize: '11px', fontWeight: 700 }}>
                          {s.status === 'WIN' ? t('✓ ربح', '✓ Win') : s.status === 'LOSS' ? t('✗ خسارة', '✗ Loss') : s.status === 'VOID' ? t('⊘ ملغاة', '⊘ Void') : t('● مفتوحة', '● Open')}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px', fontWeight: 700, color: s.pnl_pct ? (parseFloat(s.pnl_pct) > 0 ? 'var(--green)' : 'var(--red)') : 'var(--muted)' }}>
                        {s.pnl_pct ? `${parseFloat(s.pnl_pct) > 0 ? '+' : ''}${parseFloat(s.pnl_pct).toFixed(2)}%` : '—'}
                      </td>
                      <td style={{ padding: '14px 16px', color: 'var(--muted)', fontFamily: 'monospace', fontSize: '12px' }}>
                        {new Date(s.created_at).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US')} {new Date(s.created_at).toLocaleTimeString(lang === 'ar' ? 'ar-SA' : 'en-US', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td style={{ padding: '14px 16px', color: 'var(--muted)', fontFamily: 'monospace', fontSize: '12px' }}>
                        {s.closed_at ? `${new Date(s.closed_at).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US')} ${new Date(s.closed_at).toLocaleTimeString(lang === 'ar' ? 'ar-SA' : 'en-US', { hour: '2-digit', minute: '2-digit' })}` : '—'}
                      </td>
                      <td style={{ padding: '14px 16px', color: 'var(--muted)', fontSize: '12px' }}>{getDuration(s)}</td>
                      <td style={{ padding: '14px 16px', color: 'var(--cyan)', fontWeight: 700 }}>{s.ai_score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <style>{`.stat-card { background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 20px; }`}</style>
    </div>
  )
}

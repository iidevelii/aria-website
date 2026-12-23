'use client'
import Link from 'next/link'
import PayForm from './PayForm'
import { useLang, useAuth } from '../ClientShell'

export default function Subscribe() {
  const { t } = useLang()
  const { user } = useAuth()
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', position: 'relative' }}>

      <div style={{ width: '100%', maxWidth: '560px', position: 'relative', zIndex: 1 }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h1 style={{ fontSize: '36px', fontWeight: 900, marginBottom: '8px', color: 'var(--text)' }}>{t('الاشتراك الاحترافي', 'Pro Subscription')}</h1>
          <p style={{ color: 'var(--muted)', fontSize: '15px' }}>{t('أول 14 يوم مجاناً. كل الباقات تفتح كل المميزات.', 'First 14 days free. Every plan unlocks every feature.')}</p>
        </div>

        {user ? <PayForm /> : (<>
        {/* Plans — نفس أسعار PLANS في subscription_bot.py */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginBottom: '20px' }}>
          {([
            [45, t('شهر', '1 month')], [120, t('3 أشهر', '3 months')], [210, t('6 أشهر', '6 months')], [380, t('سنة', '1 year')],
          ] as [number, string][]).map(([price, label]) => (
            <div key={price} style={{ background: 'var(--surface-2)', border: '1px solid rgba(0,196,239,0.2)', borderRadius: '16px', padding: '20px', textAlign: 'center' }}>
              <div style={{ fontSize: '30px', fontWeight: 900, color: 'var(--text)' }}>${price}</div>
              <div style={{ color: 'var(--muted)', fontSize: '14px' }}>{label}</div>
            </div>
          ))}
        </div>

        {/* Steps */}
        <div className="glass-card">
          <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '16px', color: 'var(--text)' }}>{t('كيف أشترك؟', 'How do I subscribe?')}</h2>
          <ol style={{ paddingInlineStart: '20px', margin: '0 0 24px', color: 'var(--muted)', fontSize: '14px', lineHeight: 2.1 }}>
            <li>{t('سجّل حسابك هنا، وتبدأ معك 14 يوم مجاناً.', 'Create your account here and start 14 free days.')}</li>
            <li>{t('اربط تلقرام من لوحة التحكم.', 'Link Telegram from the dashboard.')}</li>
            <li>{t('اختر الباقة وحوّل USDT على شبكة TRC20 فقط.', 'Choose a plan and transfer USDT on the TRC20 network only.')}</li>
            <li>{t('الصق رقم التحويل، ويتفعل اشتراكك ويطلع لك رابط قناة المشتركين.', 'Paste the transfer number. Your subscription activates and you get the subscriber channel link.')}</li>
          </ol>
          <Link href="/register" className="btn-primary" style={{ display: 'flex', justifyContent: 'center', padding: '14px' }}>
            {t('سجّل وابدأ مجاناً ←', 'Sign up and start free →')}
          </Link>
          <p style={{ textAlign: 'center', marginTop: '14px', fontSize: '14px' }}><Link href="/login" style={{ color: 'var(--cyan)' }}>{t('عندي حساب، دخول', 'I have an account, log in')}</Link></p>
          <p style={{ color: 'var(--muted)', fontSize: '13px', textAlign: 'center', marginTop: '16px' }}>
            {t('واجهتك مشكلة؟', 'Having trouble?')}{' '}
            <a href="https://t.me/devel_support" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--cyan)' }}>@devel_support</a>
          </p>
        </div>
        </>)}

        <p style={{ textAlign: 'center', marginTop: '24px' }}>
          <Link href={user ? '/dashboard' : '/'} style={{ color: 'var(--muted)', fontSize: '13px', textDecoration: 'none' }}>{user ? t('رجوع للداشبورد ←', '← Back to dashboard') : t('رجوع للرئيسية ←', '← Back to home')}</Link>
        </p>
      </div>
    </div>
  )
}

'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useLang } from '../ClientShell'

type Step = { t: [string, string]; tips?: [string, string][]; warns?: [string, string][] }
type Chapter = {
  id: string; icon: string; color: string
  title: [string, string]; subtitle: [string, string]
  steps: Step[]
  note?: [string, string]
}

const CHAPTERS: Chapter[] = [
  {
    id: 'register', icon: '📝', color: '#00c4ef',
    title: ['تسجيل حساب على Binance', 'Creating a Binance account'],
    subtitle: ['أول خطوة — حساب مجاني يأخذ دقايق', 'The first step — a free account, takes a few minutes'],
    steps: [
      { t: ['افتح binance.com أو حمّل تطبيق Binance من متجر التطبيقات.', 'Open binance.com or install the Binance app from your app store.'] },
      { t: ['اضغط "التسجيل" (Register / Sign Up) وأدخل بريدك الإلكتروني أو رقم جوالك.', 'Tap "Register / Sign Up" and enter your email or phone number.'] },
      { t: ['اختر كلمة مرور قوية ووافق على الشروط والأحكام.', 'Choose a strong password and agree to the terms.'] },
      { t: ['أدخل رمز التحقق (OTP) اللي يوصلك على البريد أو الجوال.', 'Enter the OTP verification code sent to your email or phone.'] },
      {
        t: ['أكمل توثيق الهوية (KYC): صورة بطاقة الهوية أو الجواز + صورة سيلفي.', 'Complete identity verification (KYC): ID/passport photo + a selfie.'],
        tips: [['بدون KYC ما تقدر تستخدم P2P ولا تسحب مبالغ كبيرة — أنصحك تسويها فوراً بعد التسجيل.', 'Without KYC you can\'t use P2P or withdraw larger amounts — do it right after signing up.']],
      },
    ],
    note: ['🔒 فعّل التحقق بخطوتين (2FA) من الإعدادات فور التسجيل — يحمي حسابك حتى لو انسرقت كلمة مرورك.', '🔒 Enable Two-Factor Authentication (2FA) from settings right after signup — it protects your account even if your password leaks.'],
  },
  {
    id: 'p2p', icon: '💵', color: '#22d06e',
    title: ['تعبئة الرصيد عن طريق P2P', 'Adding funds via P2P'],
    subtitle: ['تشتري USDT مباشرة من شخص موثوق بفلوسك المحلية', 'Buy USDT directly from a trusted person using your local currency'],
    steps: [
      { t: ['من الصفحة الرئيسية، اضغط "Buy Crypto" ثم اختر "P2P".', 'From the home screen, tap "Buy Crypto" then choose "P2P".'] },
      { t: ['اختر العملة اللي تبي تشتريها (غالباً USDT) والعملة المحلية اللي بتدفع فيها (SAR).', 'Pick the crypto you want to buy (usually USDT) and your local payment currency (SAR).'] },
      { t: ['اختر طريقة الدفع المتوفرة عندك (تحويل بنكي، إلخ).', 'Select an available payment method (bank transfer, etc.).'] },
      {
        t: ['من قائمة البائعين، اختر بائع بمعدل إتمام صفقات (Completion Rate) مرتفع وعدد صفقات كبير.', 'From the list of merchants, pick one with a high completion rate and a large trade count.'],
        tips: [['كلما كان البائع أنشط وسجله أنظف، قل احتمال أي مشكلة بالصفقة.', 'The more active and clean a merchant\'s record, the less likely you\'ll run into issues.']],
      },
      { t: ['أدخل المبلغ واضغط "شراء" — تفتح صفقة وتظهر لك بيانات حساب البائع البنكي.', 'Enter the amount and tap "Buy" — an order opens showing the merchant\'s bank details.'] },
      {
        t: ['حوّل المبلغ بالضبط لنفس الحساب المعروض، ثم اضغط "تم التحويل / لقد دفعت" داخل التطبيق.', 'Transfer the exact amount to that same account, then tap "Transferred / I\'ve Paid" inside the app.'],
        warns: [['لا تحوّل إلا لحساب مطابق تماماً للاسم الظاهر بصفحة الصفقة، ولا تضغط "تم الدفع" إلا بعد التحويل الفعلي.', 'Only transfer to an account name that exactly matches what\'s shown in the order, and never tap "Paid" before you\'ve actually transferred.']],
      },
      { t: ['انتظر البائع يتأكد من الاستلام ويطلق العملة — تظهر تلقائياً برصيد محفظتك (Fiat/Spot).', 'Wait for the merchant to confirm receipt and release the crypto — it appears automatically in your Fiat/Spot wallet.'] },
    ],
    note: ['⚠️ لو صار أي خلاف مع البائع، اضغط "Appeal" (تقديم شكوى) داخل المنصة — لا تتفق مع البائع خارج Binance أبداً.', '⚠️ If a dispute happens with the merchant, tap "Appeal" inside the platform — never settle it outside Binance.'],
  },
  {
    id: 'transfer', icon: '🔄', color: '#7c3aed',
    title: ['تحويل الرصيد لمحفظة الفيوتشر', 'Transferring funds to the Futures wallet'],
    subtitle: ['رصيدك الجديد يجي بمحفظة السبوت — لازم تحوّله لو الإشارة Futures', 'New funds land in your Spot wallet — move them if the signal is Futures'],
    steps: [
      { t: ['روح لصفحة "Wallet" (المحفظة) من القائمة الرئيسية.', 'Go to the "Wallet" page from the main menu.'] },
      { t: ['اضغط "Transfer" (تحويل).', 'Tap "Transfer".'] },
      { t: ['اختر From: Spot Wallet، وTo: USDT-M Futures Wallet.', 'Choose From: Spot Wallet, and To: USDT-M Futures Wallet.'] },
      { t: ['أدخل المبلغ واضغط تأكيد — يظهر فوراً بمحفظة الفيوتشر جاهز للتداول.', 'Enter the amount and confirm — it appears instantly in your Futures wallet, ready to trade.'] },
    ],
    note: ['💡 ابدأ بمبلغ صغير تتحمل خسارته وأنت تتعلم. البوت يحدد لك نوع كل إشارة (SPOT أو FUTURES) — حوّل بس لو الإشارة Futures.', '💡 Start with a small amount you can afford to lose while learning. The bot tells you each signal\'s type (SPOT or FUTURES) — only transfer when the signal is Futures.'],
  },
  {
    id: 'trade', icon: '📈', color: '#f59e0b',
    title: ['تنفيذ صفقة بناءً على إشارة DevelBot', 'Placing a trade from a DevelBot signal'],
    subtitle: ['الإشارة تعطيك كل شي، أنت بس تنفّذ نفس الأرقام', 'The signal gives you everything — you just execute the same numbers'],
    steps: [
      { t: ['لما توصلك إشارة (بالداشبورد أو تلقرام)، سجّل: العملة، الاتجاه (LONG/SHORT)، سعر الدخول، والرافعة المقترحة.', 'When a signal arrives (dashboard or Telegram), note: the pair, direction (LONG/SHORT), entry price, and suggested leverage.'] },
      { t: ['افتح Binance → Futures (أو Spot لو نوع الإشارة Spot) وابحث عن نفس العملة.', 'Open Binance → Futures (or Spot if the signal is Spot type) and search for the same pair.'] },
      { t: ['لو Futures: اضغط رقم الرافعة أعلى الشارت واضبطه على نفس رقم الإشارة بالضبط.', 'If Futures: tap the leverage number above the chart and set it to exactly match the signal.'] },
      { t: ['اختر Limit Order لو تبي تدخل بنفس سعر الإشارة بالضبط، أو Market Order لو تبي تدخل فوراً بسعر السوق.', 'Choose a Limit order to enter at the exact signal price, or a Market order to enter immediately at the current price.'] },
      {
        t: ['حدد حجم الصفقة (Size) حسب رأس المال اللي تقبل المخاطرة فيه.', 'Set the trade size based on capital you\'re willing to risk.'],
        warns: [['لا تخاطر بكل رصيدك بصفقة وحدة — مهما كانت ثقتك بالإشارة.', 'Never risk your entire balance on a single trade — no matter how confident the signal looks.']],
      },
      { t: ['اضغط Buy/Long لو الإشارة LONG، أو Sell/Short لو SHORT.', 'Tap Buy/Long if the signal is LONG, or Sell/Short if it\'s SHORT.'] },
    ],
  },
  {
    id: 'tpsl', icon: '🎯', color: 'var(--red)',
    title: ['تفعيل الهدف (Take Profit) والوقف (Stop Loss)', 'Setting Take Profit and Stop Loss'],
    subtitle: ['الخطوة اللي تخليك ما تحتاج تراقب الشاشة كل ثانية', 'The step that means you don\'t need to watch the screen every second'],
    steps: [
      { t: ['بعد فتح الصفقة، تلقاها بقائمة "Positions" أسفل شاشة التداول.', 'After opening the trade, find it under the "Positions" list at the bottom of the trading screen.'] },
      { t: ['اضغط على "TP/SL" بجانب الصفقة المفتوحة.', 'Tap "TP/SL" next to the open position.'] },
      { t: ['بخانة Take Profit، أدخل نفس سعر الهدف اللي بالإشارة بالضبط.', 'In the Take Profit field, enter the exact target price from the signal.'] },
      { t: ['بخانة Stop Loss، أدخل نفس سعر الوقف اللي بالإشارة بالضبط.', 'In the Stop Loss field, enter the exact stop price from the signal.'] },
      { t: ['اترك أساس التنفيذ على Mark Price (الافتراضي) — يقلل التأثر بتقلبات سعرية مؤقتة وهمية.', 'Leave the trigger basis on Mark Price (the default) — it reduces sensitivity to brief, misleading price wicks.'] },
      { t: ['اضغط تأكيد. الصفقة الحين تُغلق تلقائياً سواء وصلت الهدف أو ضربت الوقف — حتى لو ما كنت متابع.', 'Confirm. The trade now closes automatically whether it hits the target or the stop — even if you\'re not watching.'] },
    ],
    note: ['🤖 بالضبط زي فكرة DevelBot: البوت يراقب السوق ويرسل لك، وTP/SL يراقب صفقتك ويحميها — النتيجة إنك ما تحتاج تجلس أمام الشاشة.', '🤖 This mirrors DevelBot itself: the bot watches the market and alerts you, and TP/SL watches your open trade and protects it — so you never need to sit glued to the screen.'],
  },
]

function Accordion({ ch, open, onToggle, lang }: { ch: Chapter; open: boolean; onToggle: () => void; lang: string }) {
  const L = (pair: [string, string]) => (lang === 'en' ? pair[1] : pair[0])
  return (
    <div style={{ background: 'var(--surface)', border: `1px solid ${open ? ch.color + '55' : 'var(--border)'}`, borderRadius: '16px', overflow: 'hidden', transition: 'border-color 0.15s' }}>
      <button onClick={onToggle} style={{
        width: '100%', display: 'flex', alignItems: 'center', gap: '16px', padding: '20px 22px',
        background: 'transparent', border: 'none', cursor: 'pointer', textAlign: lang === 'en' ? 'left' : 'right', fontFamily: 'inherit',
      }}>
        <div style={{
          width: '46px', height: '46px', borderRadius: '12px', flexShrink: 0, fontSize: '21px',
          background: `${ch.color}18`, border: `1px solid ${ch.color}33`, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>{ch.icon}</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 800, fontSize: '15.5px' }}>{L(ch.title)}</div>
          <div style={{ color: 'var(--muted)', fontSize: '12.5px', marginTop: '2px' }}>{L(ch.subtitle)}</div>
        </div>
        <span style={{ color: ch.color, fontSize: '13px', fontWeight: 700, flexShrink: 0, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>▼</span>
      </button>

      {open && (
        <div style={{ padding: '0 22px 24px' }}>
          <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {ch.steps.map((s, i) => (
              <li key={i} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <span style={{
                  width: '24px', height: '24px', borderRadius: '50%', flexShrink: 0, marginTop: '1px',
                  background: `${ch.color}18`, border: `1px solid ${ch.color}40`, color: ch.color,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11.5px', fontWeight: 800,
                }}>{i + 1}</span>
                <div style={{ flex: 1, paddingTop: '2px' }}>
                  <div style={{ fontSize: '13.5px', lineHeight: 1.7, color: 'var(--text)' }}>{L(s.t)}</div>
                  {s.tips?.map((tip, j) => (
                    <div key={j} style={{ marginTop: '8px', background: 'rgba(0,196,239,0.06)', border: '1px solid rgba(0,196,239,0.18)', borderRadius: '9px', padding: '8px 11px', fontSize: '12px', color: 'var(--cyan)', lineHeight: 1.6 }}>
                      💡 {L(tip)}
                    </div>
                  ))}
                  {s.warns?.map((w, j) => (
                    <div key={j} style={{ marginTop: '8px', background: 'rgba(255,68,85,0.06)', border: '1px solid rgba(255,68,85,0.18)', borderRadius: '9px', padding: '8px 11px', fontSize: '12px', color: 'var(--red)', lineHeight: 1.6 }}>
                      ⚠️ {L(w)}
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ol>

          {ch.note && (
            <div style={{ marginTop: '18px', background: `${ch.color}0f`, border: `1px solid ${ch.color}30`, borderRadius: '10px', padding: '12px 14px', fontSize: '12.5px', color: ch.color, lineHeight: 1.7 }}>
              {L(ch.note)}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function BinanceGuidePage() {
  const { t, lang } = useLang()
  const [openId, setOpenId] = useState(CHAPTERS[0].id)

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--text)' }}>
      <div style={{ background: 'linear-gradient(135deg, rgba(0,196,239,0.06) 0%, rgba(107,31,255,0.06) 100%)', borderBottom: '1px solid var(--border)', padding: '36px 24px' }}>
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
          <Link href="/dashboard" style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '13px', fontWeight: 600 }}>
            {t('← الداشبورد', '← Dashboard')}
          </Link>
          <h1 style={{ fontSize: 'clamp(24px, 4vw, 34px)', fontWeight: 900, letterSpacing: '-0.02em', margin: '12px 0 8px' }}>
            🏦 {t('دليل استخدام Binance من الصفر', 'A beginner\'s guide to using Binance')}
          </h1>
          <p style={{ color: 'var(--muted)', fontSize: '14.5px', maxWidth: '620px', lineHeight: 1.7, margin: 0 }}>
            {t('خطوة بخطوة: افتح حساب، عبّي رصيدك، نفّذ أول صفقة من إشارة DevelBot، واحمِ نفسك تلقائياً بالهدف والوقف. ما تحتاج خبرة سابقة.', 'Step by step: open an account, fund it, execute your first trade from a DevelBot signal, and protect yourself automatically with target and stop orders. No prior experience needed.')}
          </p>
        </div>
      </div>

      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '28px 24px 60px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '12px', padding: '14px 16px', marginBottom: '28px' }}>
          <span style={{ fontSize: '16px', flexShrink: 0 }}>⚠️</span>
          <p style={{ margin: 0, fontSize: '12.5px', lineHeight: 1.7, color: 'var(--yellow)' }}>
            {t('هذا شرح تعليمي لاستخدام منصة Binance فقط. DevelBot لا يدير أموالك، لا يتحكم بحسابك، ولا ينفّذ صفقات نيابةً عنك — أنت من يملك حسابه وقراراته بالكامل. التداول ينطوي على مخاطر حقيقية.', 'This is an educational guide to using the Binance platform only. DevelBot never manages your funds, controls your account, or executes trades on your behalf — you fully own your account and decisions. Trading carries real risk.')}
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {CHAPTERS.map(ch => (
            <Accordion key={ch.id} ch={ch} open={openId === ch.id} onToggle={() => setOpenId(v => v === ch.id ? '' : ch.id)} lang={lang} />
          ))}
        </div>

        <div style={{ marginTop: '36px', textAlign: 'center', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '16px', padding: '28px' }}>
          <div style={{ fontWeight: 800, fontSize: '16px', marginBottom: '8px' }}>{t('جاهز؟ روح شوف إشاراتك', 'Ready? Check your signals')}</div>
          <div style={{ color: 'var(--muted)', fontSize: '13px', marginBottom: '18px' }}>{t('كل إشارة توصلك فيها كل الأرقام اللي تحتاجها بالضبط لتطبيق هالخطوات.', 'Every signal you receive already has every number you need to apply these steps.')}</div>
          <Link href="/dashboard" className="btn-primary" style={{ padding: '11px 26px', fontSize: '14px' }}>{t('فتح الداشبورد ←', 'Open dashboard →')}</Link>
        </div>
      </div>
    </div>
  )
}

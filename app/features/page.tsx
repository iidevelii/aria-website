'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useLang } from '../ClientShell'
import { TgBubble, TgScreen, TgPhoto } from '../ui/TelegramBubble'
import Diagram from '../academy/Diagrams'

type Group = 'site' | 'telegram'
type Feature = {
  id: string; group: Group; icon: string; color: string
  title: [string, string]; short: [string, string]; long: [string, string]
  href?: string
}

const FEATURES: Feature[] = [
  {
    id: 'dashboard', group: 'site', icon: '📡', color: '#00c4ef', href: '/dashboard',
    title: ['الداشبورد', 'Dashboard'],
    short: ['كل إشاراتك الحية بمكان واحد.', 'All your live signals in one place.'],
    long: [
      'كل إشارة تجيك على شكل بطاقة فيها: العملة، الاتجاه (LONG = نتوقع صعود، SHORT = نتوقع هبوط)، سعر الدخول، الهدف (TP)، الوقف (SL)، والسعر الحالي محدَّث لحظياً مع نسبة الربح/الخسارة. ما تحتاج تفتح منصة تداول ثانية عشان تعرف وضع صفقتك.',
      'Every signal arrives as a card showing: the pair, direction (LONG = expecting a rise, SHORT = expecting a drop), entry price, target (TP), stop (SL), and the live current price with your running profit/loss. No need to open a separate trading platform to check your position.',
    ],
  },
  {
    id: 'binance-guide', group: 'site', icon: '🏦', color: '#00c4ef', href: '/binance-guide',
    title: ['دليل Binance', 'Binance Guide'],
    short: ['ما تعرف تستخدم Binance؟ خطوة بخطوة من الصفر.', 'Don\'t know how to use Binance? Step by step from zero.'],
    long: [
      'شرح مبسّط لكل شي تحتاجه عشان تحوّل إشارة DevelBot لصفقة حقيقية: فتح حساب، تعبئة رصيد عن طريق P2P (تشتري USDT مباشرة من شخص موثوق بفلوسك المحلية)، تحويله لمحفظة الفيوتشر، تنفيذ الصفقة، وتفعيل الهدف والوقف تلقائياً. مصمَّم لشخص أول مرة يتعامل مع منصة تداول.',
      'A simple walkthrough for everything needed to turn a DevelBot signal into a real trade: opening an account, funding it via P2P (buying USDT directly from a trusted person using local currency), moving it to the Futures wallet, placing the trade, and setting the target/stop automatically. Built for someone using a trading platform for the first time.',
    ],
  },
  {
    id: 'scanner', group: 'site', icon: '🔍', color: '#00c4ef', href: '/scanner',
    title: ['السكانر', 'Scanner'],
    short: ['يفحص عشرات العملات ويعطيها درجة من -100 إلى +100.', 'Scans dozens of coins and scores each from -100 to +100.'],
    long: [
      'السكانر يفحص السوق لحظياً ويحسب لكل عملة مؤشرات فنية معروفة: RSI (يقيس إذا العملة "متعَبة" من الشراء أو البيع الزائد)، MACD (يقيس زخم الاتجاه)، ADX (يقيس قوة الاتجاه)، وSupertrend (يحدد الاتجاه العام صاعد أو هابط). يجمعها كلها بدرجة واحدة (Score): فوق +60 يعني إشارات شراء قوية مجتمعة، تحت -60 يعني إشارات بيع قوية.',
      'The scanner checks the market in real time and computes well-known technical indicators for every coin: RSI (measures if a coin is "overbought" or "oversold"), MACD (measures trend momentum), ADX (measures trend strength), and Supertrend (the overall direction, up or down). It combines them into one Score: above +60 means strong combined buy signals, below -60 means strong combined sell signals.',
    ],
  },
  {
    id: 'strategy', group: 'site', icon: '⚙️', color: '#7c3aed', href: '/strategy-builder',
    title: ['منشئ الاستراتيجيات', 'Strategy Builder'],
    short: ['تبني شروطك الخاصة وتفحص بيها كل السوق.', 'Build your own conditions and scan the whole market with them.'],
    long: [
      'بدل ما تعتمد بس على استراتيجيات البوت الجاهزة، تقدر تبني شروطك أنت: مثلاً "RSI أقل من 30 و Supertrend صاعد"، وتربطها بـ AND (كل الشروط لازم تتحقق) أو OR (شرط واحد يكفي). تضغط "ابدأ المسح" ويفحص لك كل العملات ويطلع لك اللي تطابق شروطك.',
      'Instead of relying only on the bot\'s built-in strategies, you can build your own conditions — e.g. "RSI under 30 AND Supertrend is up" — combined with AND (all conditions must match) or OR (one is enough). Click "Start Scan" and it checks every coin against your rules.',
    ],
  },
  {
    id: 'paper', group: 'site', icon: '💼', color: '#00c4ef', href: '/paper-trading',
    title: ['محفظة تجريبية', 'Paper Trading'],
    short: ['تتمرّن بفلوس وهمية قبل ما تخاطر بفلوسك الحقيقية.', 'Practice with virtual money before risking real funds.'],
    long: [
      'محفظة محاكاة برصيد افتراضي — تفتح صفقات LONG/SHORT برافعة وحجم تختاره، والأسعار تتحدث كل 15 ثانية بالضبط زي السوق الحقيقي، والصفقات تُغلق تلقائياً عند الهدف أو الوقف. الفكرة إنك تفهم كيف تتصرف الإشارات قبل ما تدخل بفلوس حقيقية.',
      'A simulated portfolio with a virtual balance — open LONG/SHORT trades with your chosen leverage and size, prices update every 15 seconds just like the real market, and trades close automatically at target or stop. The point is to understand how signals behave before committing real money.',
    ],
  },
  {
    id: 'tracker', group: 'site', icon: '🔔', color: '#f59e0b', href: '/coin-tracker',
    title: ['تتبع العملات', 'Coin Tracker'],
    short: ['تنبيه شخصي لما عملة توصل سعر معين.', 'A personal alert when a coin hits a price you set.'],
    long: [
      'تضيف أي عملة وتحدد شرط: السعر يوصل فوق أو تحت قيمة معينة، أو نسبة تغيّر خلال 24 ساعة. يُفحص التنبيه كل 30 ثانية، ولما يتحقق ينتقل من تبويب "النشطة" لتبويب "المُشغَّلة" وتوصلك رسالة.',
      'Add any coin and set a condition: price above/below a value, or a 24-hour change percentage. Alerts are checked every 30 seconds; once triggered, it moves from the "Active" tab to "Triggered" and you get notified.',
    ],
  },
  {
    id: 'ai', group: 'site', icon: '🤖', color: '#f04060', href: '/ai-assistant',
    title: ['مساعد AI', 'AI Assistant'],
    short: ['تسأله عن أي مؤشر أو إشارة ما فهمتها.', 'Ask it about any indicator or signal you didn\'t understand.'],
    long: [
      'مساعد ذكاء اصطناعي مبني خصيصاً يعرف تفاصيل استراتيجيات البوت (نسب النجاح، المؤشرات المستخدمة). تسأله "ليش هذي الإشارة طلعت؟" أو "وش يعني RSI؟" ويشرحلك بالعربي بشكل مبسّط، مع تذكير دائم إنه تحليل تعليمي مو نصيحة مالية.',
      'A purpose-built AI assistant that knows the bot\'s strategy details (win rates, indicators used). Ask it "why did this signal appear?" or "what does RSI mean?" and it explains simply, always reminding you this is educational analysis, not financial advice.',
    ],
  },
  {
    id: 'backtest', group: 'site', icon: '📊', color: '#22d06e', href: '/backtest-results',
    title: ['نتائج الباك تست', 'Backtest Results'],
    short: ['شفافية كاملة: أداء كل عملة قبل ما تثق فيها.', 'Full transparency: every coin\'s track record before you trust it.'],
    long: [
      'باك تست (Backtest) يعني تشغيل الاستراتيجية على بيانات سعرية حقيقية من الماضي عشان نشوف كانت راح تربح أو تخسر لو طبقناها فعلاً. هذي الصفحة تعرض نتيجة كل عملة على حدة (مو رقم واحد عام)، والعملات الضعيفة تُستبعد تلقائياً من الإشارات الحية.',
      'Backtesting means running the strategy on real historical price data to see whether it would have won or lost if actually applied. This page shows results per individual coin (not one vague overall number), and weak coins get automatically excluded from live signals.',
    ],
  },
  {
    id: 'academy', group: 'site', icon: '🎓', color: '#7c3aed', href: '/academy',
    title: ['الأكاديمية', 'Academy'],
    short: ['تتعلم التحليل الفني من الصفر، مجاناً.', 'Learn technical analysis from zero, for free.'],
    long: [
      'كل أساسيات التحليل الفني: الشموع اليابانية، أنماط الشارت (قمة مزدوجة، رأس وكتفين...)، المؤشرات (RSI، MACD...)، ومستويات السعر — بالعربي وبأمثلة، وكل مفهوم مربوط بمكان تشوفه فعلياً بالبوت.',
      'Every technical analysis basic: candlesticks, chart patterns (double top, head & shoulders...), indicators (RSI, MACD...), and price levels — in Arabic with examples, each concept tied to where you actually see it in the bot.',
    ],
  },
]

const TG_COMMANDS: { cmd: string; desc: [string, string] }[] = [
  { cmd: '/start',    desc: ['تسجيل حسابك وربطه بموقع DevelBot لأول مرة.', 'Register and link your account to DevelBot for the first time.'] },
  { cmd: '/status',   desc: ['حالة اشتراكك الحالية وتاريخ انتهائه.', 'Your current subscription status and expiry date.'] },
  { cmd: '/pay',      desc: ['تعليمات الدفع لتفعيل أو تجديد الاشتراك.', 'Payment instructions to activate or renew your subscription.'] },
  { cmd: '/verify',   desc: ['تأكيد عملية دفع أرسلتها.', 'Confirm a payment you\'ve sent.'] },
  { cmd: '/settings', desc: ['تخصيص تفضيلات الإشعارات (Spot/Futures/إيقاف مؤقت).', 'Customize notification preferences (Spot/Futures/pause).'] },
  { cmd: '/patterns', desc: ['إدارة تنبيهات الأنماط الفنية المخصصة.', 'Manage custom chart-pattern alerts.'] },
  { cmd: '/alerts',   desc: ['إدارة تنبيهات المؤشرات المخصصة (من منشئ الاستراتيجيات).', 'Manage custom indicator alerts (from the Strategy Builder).'] },
  { cmd: '/language', desc: ['التبديل بين العربي والإنجليزي.', 'Switch between Arabic and English.'] },
  { cmd: '/website',  desc: ['رابط سريع لموقع وداشبورد DevelBot.', 'A quick link to the DevelBot website and dashboard.'] },
  { cmd: '/help',     desc: ['قائمة بكل الأوامر المتاحة.', 'A list of every available command.'] },
]

function FeatureCard({ f, lang }: { f: Feature; lang: string }) {
  const [open, setOpen] = useState(false)
  const L = (p: [string, string]) => (lang === 'en' ? p[1] : p[0])
  return (
    <div id={f.id} className="signal-card" style={{ scrollMarginTop: '90px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
        <div style={{ width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0, background: `${f.color}18`, border: `1px solid ${f.color}33`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px' }}>{f.icon}</div>
        <div style={{ fontWeight: 800, fontSize: '15px' }}>{L(f.title)}</div>
      </div>
      <div style={{ color: 'var(--muted)', fontSize: '13px', lineHeight: 1.7 }}>{L(f.short)}</div>
      <button onClick={() => setOpen(v => !v)} style={{ marginTop: '10px', background: 'transparent', border: 'none', color: f.color, fontSize: '12px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', padding: 0 }}>
        {open ? (lang === 'en' ? 'Hide details ▲' : 'إخفاء التفاصيل ▲') : (lang === 'en' ? 'Read more ▼' : 'اقرأ التفاصيل ▼')}
      </button>
      {open && <p style={{ marginTop: '10px', fontSize: '12.5px', color: 'var(--muted)', lineHeight: 1.75 }}>{L(f.long)}</p>}
      {f.href && (
        <Link href={f.href} style={{ display: 'inline-block', marginTop: '12px', fontSize: '12px', fontWeight: 700, color: f.color, textDecoration: 'none' }}>
          {lang === 'en' ? 'Open →' : 'فتح ←'}
        </Link>
      )}
    </div>
  )
}

function TgRow({ id, title, desc, children, reverse }: { id: string; title: [string, string]; desc: [string, string]; children: React.ReactNode; reverse?: boolean }) {
  const { t } = useLang()
  return (
    <div id={id} style={{ scrollMarginTop: '90px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px', alignItems: 'center', padding: '32px 0', borderBottom: '1px solid var(--border)' }} className="tg-row">
      <div style={{ order: reverse ? 2 : 1 }} className="tg-row-text">
        <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '10px' }}>{t(...title)}</h3>
        <p style={{ color: 'var(--muted)', fontSize: '13.5px', lineHeight: 1.75, margin: 0 }}>{t(...desc)}</p>
      </div>
      <div style={{ order: reverse ? 1 : 2 }}>{children}</div>
    </div>
  )
}

export default function FeaturesPage() {
  const { t, lang } = useLang()
  const site = FEATURES.filter(f => f.group === 'site')

  const quickLinks: { id: string; icon: string; label: [string, string] }[] = [
    ...site.map(f => ({ id: f.id, icon: f.icon, label: f.title })),
    { id: 'tg-signal',  icon: '🟢', label: ['فتح إشارة', 'Signal opened'] },
    { id: 'tg-close',   icon: '🏆', label: ['إغلاق صفقة', 'Trade closed'] },
    { id: 'tg-post',    icon: '🧠', label: ['تحليل ما بعد الصفقة', 'Post-trade analysis'] },
    { id: 'tg-pattern', icon: '📐', label: ['تنبيه نموذج فني', 'Pattern alert'] },
    { id: 'tg-indicator', icon: '🎯', label: ['تنبيه مخصص', 'Custom alert'] },
    { id: 'tg-summary', icon: '📊', label: ['الملخص الدوري', 'Periodic summary'] },
    { id: 'tg-commands', icon: '⌨️', label: ['أوامر البوت', 'Bot commands'] },
  ]

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', color: 'var(--text)' }}>
      <div style={{ background: 'linear-gradient(135deg, rgba(0,196,239,0.06) 0%, rgba(107,31,255,0.06) 100%)', borderBottom: '1px solid var(--border)', padding: '36px 24px' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <Link href="/" style={{ color: 'var(--muted)', textDecoration: 'none', fontSize: '13px', fontWeight: 600 }}>{t('← الرئيسية', '← Home')}</Link>
          <h1 style={{ fontSize: 'clamp(26px, 4vw, 38px)', fontWeight: 900, letterSpacing: '-0.02em', margin: '12px 0 8px' }}>
            🧭 {t('كل مميزات DevelBot', 'Every DevelBot feature')}
          </h1>
          <p style={{ color: 'var(--muted)', fontSize: '15px', maxWidth: '680px', lineHeight: 1.7, margin: 0 }}>
            {t('ما تحتاج تفهم السوق عشان تفهم هالصفحة. كل أداة بالموقع، وكل رسالة يرسلها بوت تلقرام، مشروحة ببساطة: وش تسوي، وليش تفيدك.', 'You don\'t need to understand the market to understand this page. Every tool on the site, and every message the Telegram bot sends, explained simply: what it does, and why it helps you.')}
          </p>
        </div>
      </div>

      <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '28px 24px 80px' }}>
        {/* ── ملخص سريع (روابط قفز) ── */}
        <div style={{ marginBottom: '48px' }}>
          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '12px' }}>
            {t('بسرعة — كل الميزات بنظرة واحدة', 'At a glance — every feature in one look')}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {quickLinks.map(q => (
              <a key={q.id} href={`#${q.id}`} style={{
                display: 'flex', alignItems: 'center', gap: '6px', textDecoration: 'none',
                background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '20px',
                padding: '7px 14px', fontSize: '12.5px', fontWeight: 600, color: 'var(--text)',
              }}>
                <span>{q.icon}</span> {t(...q.label)}
              </a>
            ))}
          </div>
        </div>

        {/* ── مميزات الموقع ── */}
        <div style={{ marginBottom: '20px' }}>
          <div className="section-eyebrow">{t('🌐 على الموقع', '🌐 On the website')}</div>
          <h2 className="section-title" style={{ fontSize: '26px' }}>{t('أدوات تحليل ما تدفع لها إضافي', 'Analysis tools you don\'t pay extra for')}</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '14px', marginBottom: '60px' }}>
          {site.map(f => <FeatureCard key={f.id} f={f} lang={lang} />)}
        </div>

        {/* ── مميزات تلقرام ── */}
        <div style={{ marginBottom: '20px' }}>
          <div className="section-eyebrow">{t('📱 بوت تلقرام', '📱 Telegram bot')}</div>
          <h2 className="section-title" style={{ fontSize: '26px' }}>{t('كل رسالة يرسلها البوت، وش تعني', 'Every message the bot sends, explained')}</h2>
          <p className="section-sub">{t('الرسائل أدناه أمثلة توضيحية بأرقام افتراضية — مو صفقات حقيقية.', 'The messages below are illustrative examples with sample numbers — not real trades.')}</p>
        </div>

        <TgRow id="tg-signal" title={['🟢 فتح إشارة جديدة', '🟢 New signal opened']}
          desc={[
            'أول رسالة توصلك لما البوت يلقى فرصة تطابق استراتيجياته. فيها كل شي تحتاجه تنفّذ الصفقة بنفسك على Binance: العملة، الاتجاه، سعر الدخول، الهدف، الوقف، الرافعة المقترحة، و"Score" (درجة قوة الإشارة من 0 إلى 100 — كل ما زادت زادت قوة توافق المؤشرات).',
            'The first message you get when the bot finds an opportunity matching its strategies. It has everything you need to place the trade yourself on Binance: pair, direction, entry, target, stop, suggested leverage, and a "Score" (signal strength from 0-100 — higher means stronger indicator agreement).',
          ]}>
          <TgScreen>
            <TgBubble time="14:22">
              {`🟢 LONG · FUTURES\n━━━━━━━━━━━━━━\n📌 INJ/USDT\n\n🎯 ${t('دخول','Entry')}:   $24.31\n✅ ${t('هدف','Target')}:    $27.89 (+14.8%)\n🛑 ${t('وقف','Stop')}:    $22.80 (-6.2%)\n⚡ ${t('رافعة','Leverage')}:  ×5\n\n🤖 Score: 82/100\n📊 RSI Dip · Spot v11`}
            </TgBubble>
          </TgScreen>
        </TgRow>

        <TgRow id="tg-close" title={['🏆 إغلاق الصفقة (ربح أو وقف)', '🏆 Trade closed (win or stop)']} reverse
          desc={[
            'لما السعر يوصل الهدف أو الوقف، توصلك رسالة فيها النتيجة كاملة: سعر الإغلاق، نسبة الربح/الخسارة بدون رافعة ومع الرافعة المستخدمة، ومدة الصفقة. تنبيه: الخسارة جزء طبيعي من أي استراتيجية تداول — الأهم نسبة النجاح على المدى الطويل، مو كل صفقة لحالها.',
            'When price hits the target or the stop, you get the full result: closing price, profit/loss percentage without and with leverage, and trade duration. Note: losses are a normal part of any trading strategy — what matters is the long-run win rate, not any single trade.',
          ]}>
          <TgScreen>
            <TgBubble time="18:34">
              {`🏆 *INJ/USDT* — ${t('ربح','Win')}\n🔵 FUTURES\n\n📍 ${t('دخول','Entry')}: $24.31\n🔚 ${t('إغلاق','Close')}: $27.89\n🎯 ${t('هدف','Target')}\n\n💰 ${t('بدون رافعة','No leverage')}: +14.8%\n⚡ ${t('برافعة','Leveraged')} x5: +74%\n⏱ ${t('مدة الصفقة','Duration')}: 4${t('س','h')} 12${t('د','m')}`}
            </TgBubble>
          </TgScreen>
        </TgRow>

        <TgRow id="tg-post" title={['🧠 تحليل ما بعد الصفقة', '🧠 Post-trade analysis']}
          desc={[
            'بعد ما تنقفل أي صفقة، توصلك رسالة تعليمية توضح سبب الدخول (أي اتجاه ومؤشرات دعمت القرار) مع شارت يقارن سعر الإغلاق بالسعر الحالي — عشان تتأكد هل التحليل كان صحيح حتى لو الصفقة خسرت. هذا تحليل تعليمي بس، مو دعوة لإعادة فتح الصفقة.',
            'After any trade closes, you get an educational message explaining why the entry was taken (which trend and indicators supported the decision) with a chart comparing the close price to the current price — so you can judge whether the read was right even if the trade lost. This is educational only, not a call to re-enter.',
          ]} reverse>
          <TgScreen>
            <TgBubble time="22:40">
              {`📊 *${t('تحليل ما بعد الصفقة','Post-trade analysis')}* — INJ/USDT\nLONG FUTURES | 🏆 ${t('ربح','Win')}\n\n🧠 ${t('سبب الدخول','Why we entered')}: ${t('اتجاه صاعد متفق عليه على الفريمين (1H/4H)','Bullish alignment across timeframes (1H/4H)')}\n⭐ Score: 82/100\n⏱ ${t('المدة','Duration')}: 4${t('س','h')} 12${t('د','m')}\n\n📍 ${t('سعر الإغلاق','Close')}: 27.89\n📈 ${t('السعر الآن','Price now')}: 28.42 (+1.9%)`}
            </TgBubble>
          </TgScreen>
        </TgRow>

        <TgRow id="tg-pattern" title={['📐 تنبيه نموذج فني مخصص', '📐 Custom pattern alert']}
          desc={[
            'لو فعّلت تنبيه نموذج (من أمر /patterns) على نمط معيّن زي "قمة مزدوجة" أو "رأس وكتفين"، البوت يفحص السوق باستمرار ولما النموذج يتكوّن ويتأكد فعلياً (بكسر سعري حقيقي، مو مجرد شكل)، يرسل لك تنبيه مع صورة شارت توضح نقاط النموذج بالضبط.',
            'If you enable a pattern alert (via /patterns) for a specific pattern like "double top" or "head & shoulders", the bot continuously scans the market, and once the pattern actually confirms (a real price break, not just the shape), it sends an alert with a chart image marking the exact pattern points.',
          ]}>
          <TgScreen>
            <TgPhoto caption={t('📎 صورة الشارت — مرسلة أولاً', '📎 Chart image — sent first')}>
              <Diagram type="double-top" />
            </TgPhoto>
            <TgBubble time="11:05">
              {`📐 ${t('تنبيه نمط','Pattern Alert')}\n${t('قمة مزدوجة','Double Top')}\n\n💱 ${t('العملة','Pair')}: ETHUSDT\n⏱ ${t('الفريم','Timeframe')}: 4h\n💰 ${t('السعر الحالي','Price')}: 3120.5\n\n${t('خط الرقبة','Neckline')}: 3020 (${t('كسر هبوطي ↓','broke down ↓')})`}
            </TgBubble>
          </TgScreen>
        </TgRow>

        <TgRow id="tg-indicator" title={['🎯 تنبيه استراتيجية مخصصة', '🎯 Custom strategy alert']} reverse
          desc={[
            'الشروط اللي تبنيها بمنشئ الاستراتيجيات (الموقع) تشتغل بالخلفية على تلقرام كمان. لما أي عملة تطابق شروطك، توصلك رسالة فيها كل قيم المؤشرات وقت التحقق — بدون ما تحتاج تفتح الموقع وتتابع بنفسك.',
            'The conditions you build in the Strategy Builder (website) also run in the background on Telegram. When any coin matches your rules, you get a message with every indicator value at the moment it matched — no need to keep the website open and watch it yourself.',
          ]}>
          <TgScreen>
            <TgBubble time="16:50">
              {`🎯 ${t('تنبيه مخصص','Custom Alert')}\n${t('استراتيجيتي','My Strategy')}\n\n💱 ${t('العملة','Pair')}: SOLUSDT\n⏱ ${t('الفريم','Timeframe')}: 1h\n💰 ${t('السعر','Price')}: 162.4\n\nRSI: 28.4  |  ADX: 31.2\nSupertrend: ▲ ${t('صاعد','Up')}\nMACD: ▲ ${t('صعودي','Bullish')}\nScore: 76`}
            </TgBubble>
          </TgScreen>
        </TgRow>

        <TgRow id="tg-summary" title={['📊 الملخص الدوري', '📊 Periodic summary']}
          desc={[
            'كل يومين تقريباً، البوت يرسل ملخص أداء شامل: عدد الصفقات (إجمالي/رابحة/خاسرة/مفتوحة)، نسبة الفوز، وصافي الربح — مقسّم بين فيوتشر وسبوت. عشان تشوف الصورة الكاملة بدون ما تتابع كل صفقة لحالها.',
            'About every two days, the bot sends a full performance summary: trade counts (total/won/lost/open), win rate, and net profit — split between Futures and Spot. So you see the big picture without tracking every single trade.',
          ]} reverse>
          <TgScreen>
            <TgBubble time="09:00">
              {`📊 ${t('ملخص آخر 2 يوم','Last 2-day summary')}\n🔢 ${t('الإجمالي','Total')}: 14 | ✅ 9 | ❌ 3 | 🔄 2\n🎯 ${t('نسبة الفوز','Win rate')}: 75%\n📈 ${t('صافي','Net')}: +38.4%\n\n🔵 ${t('رابحة فيوتشر','Futures wins')}: 6\n🟡 ${t('رابحة سبوت','Spot wins')}: 3`}
            </TgBubble>
          </TgScreen>
        </TgRow>

        {/* ── أوامر البوت ── */}
        <div id="tg-commands" style={{ scrollMarginTop: '90px', marginTop: '48px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '6px' }}>⌨️ {t('أوامر بوت تلقرام', 'Telegram bot commands')}</h3>
          <p style={{ color: 'var(--muted)', fontSize: '13.5px', marginBottom: '20px' }}>{t('اكتب أي أمر من هذي مباشرة داخل محادثة البوت.', 'Type any of these directly inside your chat with the bot.')}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '10px' }}>
            {TG_COMMANDS.map(c => (
              <div key={c.cmd} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '10px', padding: '12px 14px' }}>
                <span style={{ fontFamily: 'var(--mono)', fontSize: '12.5px', color: 'var(--cyan)', background: 'rgba(0,196,239,0.06)', border: '1px solid rgba(0,196,239,0.16)', borderRadius: '6px', padding: '3px 8px', flexShrink: 0 }}>{c.cmd}</span>
                <span style={{ fontSize: '12.5px', color: 'var(--muted)', lineHeight: 1.6 }}>{t(...c.desc)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── قناة عامة ── */}
        <div style={{ marginTop: '40px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '14px', padding: '20px 24px', display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '24px' }}>📢</span>
          <div style={{ flex: 1, minWidth: '220px' }}>
            <div style={{ fontWeight: 800, fontSize: '14px', marginBottom: '4px' }}>{t('قناة تلقرام عامة', 'Public Telegram channel')}</div>
            <div style={{ color: 'var(--muted)', fontSize: '12.5px', lineHeight: 1.6 }}>{t('نفس إشارات فتح/إغلاق الصفقات تُبث كمان على قناة عامة — مفيدة لو تبي تتابع بدون حساب شخصي بعد.', 'The same open/close signals are also broadcast on a public channel — useful if you want to follow along without a personal account yet.')}</div>
          </div>
        </div>

        {/* CTA */}
        <div style={{ marginTop: '48px', textAlign: 'center', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '16px', padding: '32px' }}>
          <div style={{ fontWeight: 800, fontSize: '18px', marginBottom: '8px' }}>{t('جرّب كل هذا بنفسك', 'Try all of this yourself')}</div>
          <div style={{ color: 'var(--muted)', fontSize: '13px', marginBottom: '20px' }}>{t('14 يوم تجربة كاملة، بدون بطاقة ائتمان.', 'A full 14-day trial, no credit card required.')}</div>
          <Link href="/register" className="btn-primary" style={{ padding: '12px 28px', fontSize: '14px' }}>{t('ابدأ مجاناً ←', 'Start free →')}</Link>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .tg-row { grid-template-columns: 1fr !important; gap: 20px !important; }
          .tg-row > div { order: unset !important; }
        }
      `}</style>
    </div>
  )
}

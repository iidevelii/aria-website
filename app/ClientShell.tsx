'use client'
import { useState, useEffect, useLayoutEffect, createContext, useContext } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { API_ORIGIN as API } from './lib/api'

// ── Auth Context ──────────────────────────────────────────
// شكل رد /user/{id} بباك اند DevelBot (main.py get_user) -- موحّد هنا
// عشان كل الصفحات اللي تستخدم useAuth() تعرف شكله بدل any مبعثرة بكل مكان.
export type User = {
  id: number; email: string; username: string; telegram_id: string | null
  is_active: boolean; days_left: number; subscription_end: string | null
  is_paid?: boolean; has_password?: boolean
  is_admin: boolean; notify_prefs: Record<string, boolean>; personal_blacklist: string[]
}
type AuthCtx = { user: User | null; loading: boolean; refresh: () => void }
const AuthContext = createContext<AuthCtx>({ user: null, loading: true, refresh: () => {} })
export const useAuth = () => useContext(AuthContext)

// ── Language Context ──────────────────────────────────────
// t(ar, en) يرجّع النص المناسب حسب اللغة الحالية — بديل خفيف عن قاموس مفاتيح
// كامل، مناسب أكثر لكود فيه نصوص عربية مكتوبة مباشرة داخل JSX بكل صفحة.
type LangCtx = { lang: 'ar' | 'en'; setLang: (l: 'ar' | 'en') => void; t: (ar: string, en: string) => string }
const LanguageContext = createContext<LangCtx>({ lang: 'ar', setLang: () => {}, t: (ar) => ar })
export const useLang = () => useContext(LanguageContext)

const PUBLIC = ['/', '/login', '/register', '/forgot-password', '/reset-password', '/activate', '/auth/tg', '/backtest-results', '/academy', '/features', '/faq', '/about', '/contact', '/privacy', '/terms', '/risk-disclaimer', '/stats', '/subscribe', '/binance-guide']
// صفحات "standalone" — تُفتح كنافذة منبثقة مستقلة (window.open) وعندها هيدر خاص فيها،
// فما نبي القائمة الجانبية/التيكر/الهيدر العام يتكرر فوقها
const STANDALONE = ['/chart']

// ── SVG Icons ─────────────────────────────────────────────
const Icons = {
  dashboard: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
  scanner:   <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  strategy:  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
  paper:     <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
  tracker:   <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></svg>,
  ai:        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/></svg>,
  api:       <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>,
  subscribe: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  settings:  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
  backtest:  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
  academy:   <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c0 1.66 2.69 3 6 3s6-1.34 6-3v-5"/></svg>,
  bank:      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="21" x2="21" y2="21"/><line x1="5" y1="21" x2="5" y2="10"/><line x1="10" y1="21" x2="10" y2="10"/><line x1="14" y1="21" x2="14" y2="10"/><line x1="19" y1="21" x2="19" y2="10"/><polygon points="12 2 21 8 3 8"/></svg>,
  usMarket:  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="19" x2="20" y2="19"/><polyline points="4 15 9 9 13 12 20 5"/><polyline points="15 5 20 5 20 10"/></svg>,
  autoTrade: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2 3 14h7l-1 8 10-12h-7l1-8Z"/></svg>,
  moon:      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>,
  sun:       <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>,
  logout:    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
  menu:      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>,
  help:      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
}

// ── Ticker Bar ────────────────────────────────────────────
const TICKER_PAIRS = ['BTCUSDT','ETHUSDT','BNBUSDT','SOLUSDT','XRPUSDT','DOGEUSDT','AVAXUSDT','ADAUSDT','LINKUSDT','LTCUSDT']

function TickerBar() {
  const [ticks, setTicks] = useState<{s:string;p:string;c:string;up:boolean}[]>([])
  useEffect(() => {
    const load = async () => {
      try {
        const r = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbols=${JSON.stringify(TICKER_PAIRS)}`)
        const d: { symbol: string; lastPrice: string; priceChangePercent: string }[] = await r.json()
        setTicks(d.map((t) => ({
          s: t.symbol.replace('USDT',''),
          p: parseFloat(t.lastPrice)>=1000 ? parseFloat(t.lastPrice).toLocaleString('en',{maximumFractionDigits:0}) : parseFloat(t.lastPrice)>=1 ? parseFloat(t.lastPrice).toFixed(2) : parseFloat(t.lastPrice).toFixed(4),
          c: (parseFloat(t.priceChangePercent)>=0?'+':'')+parseFloat(t.priceChangePercent).toFixed(2)+'%',
          up: parseFloat(t.priceChangePercent)>=0,
        })))
      } catch {}
    }
    load(); const id=setInterval(load,30000); return ()=>clearInterval(id)
  },[])
  if(!ticks.length) return <div style={{height:'32px',background:'var(--surface)',borderBottom:'1px solid var(--border)'}}/>
  const items=[...ticks,...ticks]
  return (
    <div style={{height:'32px',background:'var(--surface)',borderBottom:'1px solid var(--border)',overflow:'hidden',display:'flex',alignItems:'center'}}>
      <div style={{display:'flex',animation:'ticker 40s linear infinite',whiteSpace:'nowrap',willChange:'transform'}}>
        {items.map((t,i)=>(
          <span key={i} style={{padding:'0 22px',fontSize:'11px',fontWeight:600,fontFamily:'var(--mono)',display:'inline-flex',alignItems:'center',gap:'6px',borderRight:'1px solid var(--border)',color:'var(--muted)'}}>
            <span style={{color:'var(--text)',fontWeight:700}}>{t.s}</span>
            <span dir="ltr">${t.p}</span>
            <span dir="ltr" style={{color:t.up?'var(--green)':'var(--red)',fontWeight:700}}>{t.c}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

// ── Nav Config ────────────────────────────────────────────
// مجمّعة بأقسام (التداول/الأداء/الأدوات/الحساب) بدل قائمة مسطّحة واحدة --
// 13 عنصر بقائمة وحدة بدون تقسيم كان صعب المسح البصري السريع.
const NAV_GROUPS: { group: [string, string]; items: { href: string; label: string; labelEn: string; icon: React.ReactNode }[] }[] = [
  { group: ['التداول', 'Trading'], items: [
    { href:'/dashboard',        label:'الداشبورد',       labelEn:'Dashboard',       icon:Icons.dashboard },
    { href:'/scanner',          label:'السكانر',         labelEn:'Scanner',         icon:Icons.scanner },
    { href:'/strategy-builder', label:'ستراتيجي',        labelEn:'Strategy',        icon:Icons.strategy },
    { href:'/paper-trading',    label:'التداول',          labelEn:'Paper Trading',   icon:Icons.paper },
    { href:'/coin-tracker',     label:'تتبع العملات',    labelEn:'Coin Tracker',    icon:Icons.tracker },
    { href:'/us-market',        label:'السوق الأمريكي',  labelEn:'US Market',       icon:Icons.usMarket },
    { href:'/exchange-link',    label:'التداول الآلي',   labelEn:'Auto-Trade',      icon:Icons.autoTrade },
  ]},
  { group: ['الأداء', 'Performance'], items: [
    { href:'/backtest-results', label:'نتائج الباك تست', labelEn:'Backtest Results',icon:Icons.backtest },
  ]},
  { group: ['الأدوات', 'Tools'], items: [
    { href:'/ai-assistant',     label:'مساعد AI',        labelEn:'AI Assistant',    icon:Icons.ai },
    { href:'/academy',          label:'الأكاديمية',      labelEn:'Academy',         icon:Icons.academy },
    { href:'/binance-guide',    label:'شرح Binance',     labelEn:'Binance Guide',   icon:Icons.bank },
  ]},
  { group: ['الحساب', 'Account'], items: [
    { href:'/subscribe',        label:'اشتراك',          labelEn:'Subscribe',       icon:Icons.subscribe },
    { href:'/settings',         label:'الإعدادات',       labelEn:'Settings',        icon:Icons.settings },
  ]},
]
const NAV = NAV_GROUPS.flatMap(g => g.items)

// ── Help Content ──────────────────────────────────────────
const PAGE_HELP: Record<string,{title:[string,string];sections:{icon:string;heading:[string,string];body:[string,string]}[]}> = {
  '/dashboard':        {title:['دليل الداشبورد','Dashboard Guide'],sections:[{icon:'📡',heading:['الإشارات النشطة','Active Signals'],body:['آخر إشارات الشراء والبيع من البوت مع سعر الدخول، الهدف، ووقف الخسارة.','The bot\'s latest buy/sell signals with entry price, target, and stop loss.']},{icon:'📊',heading:['الإحصائيات','Statistics'],body:['معدل الربح (Win Rate) وعامل الربح (Profit Factor) من جميع الصفقات المغلقة.','Win Rate and Profit Factor computed from all closed trades.']},{icon:'🎯',heading:['نوع الإشارة','Signal Type'],body:['SPOT = تداول فوري. FUTURES = عقود آجلة مع رافعة.','SPOT = instant trading. FUTURES = leveraged contracts.']}]},
  '/scanner':          {title:['دليل السكانر','Scanner Guide'],sections:[{icon:'🔍',heading:['كيف يعمل','How it works'],body:['يفحص عشرات العملات ويحسب RSI وMACD وADX وSupertrend ويعطي score من -100 إلى +100.','Scans dozens of coins, computes RSI/MACD/ADX/Supertrend, and gives a score from -100 to +100.']},{icon:'📈',heading:['Score','Score'],body:['+60 وأكثر = شراء قوي. -60 وأقل = بيع قوي.','+60 or higher = strong buy. -60 or lower = strong sell.']},{icon:'💥',heading:['Pump & Dump','Pump & Dump'],body:['حجم أكثر من 3× المعدل مع تغير سعر أكبر من 3%.','Volume over 3× average with a price move greater than 3%.']}]},
  '/strategy-builder': {title:['دليل منشئ الاستراتيجيات','Strategy Builder Guide'],sections:[{icon:'⚙️',heading:['بناء الشروط','Building conditions'],body:['اختر مؤشراً ثم حدد الشرط (أكبر من، أصغر من، بين قيمتين).','Pick an indicator, then set the condition (greater than, less than, between two values).']},{icon:'🔗',heading:['AND vs OR','AND vs OR'],body:['AND = جميع الشروط. OR = شرط واحد يكفي.','AND = all conditions must match. OR = one condition is enough.']},{icon:'▶',heading:['التشغيل','Running it'],body:['اضغط "ابدأ المسح" لفحص جميع العملات.','Click "Start Scan" to check every coin.']}]},
  '/paper-trading':    {title:['دليل محفظة التداول','Paper Trading Guide'],sections:[{icon:'💰',heading:['الرصيد','Balance'],body:['محفظة تداول تجريبية (محاكاة)، ابدأ برصيد افتراضي وجرّب استراتيجياتك بدون مخاطرة حقيقية.','A simulated trading portfolio: start with a virtual balance and test your strategies with no real risk.']},{icon:'📋',heading:['فتح صفقة','Opening a trade'],body:['اختر العملة، الاتجاه (LONG/SHORT)، الرافعة (1-20×)، والحجم.','Pick the coin, direction (LONG/SHORT), leverage (1-20×), and size.']},{icon:'⏱',heading:['التحديث','Updates'],body:['الأسعار تتحدث كل 15 ثانية، وتُغلق الصفقات تلقائياً عند TP/SL.','Prices refresh every 15 seconds; trades close automatically at TP/SL.']}]},
  '/coin-tracker':     {title:['دليل تتبع العملات','Coin Tracker Guide'],sections:[{icon:'🔔',heading:['إنشاء تنبيه','Creating an alert'],body:['أضف عملة وحدد نوع التنبيه: السعر فوق/تحت قيمة، أو نسبة تغير 24h.','Add a coin and set the alert type: price above/below a value, or 24h change percentage.']},{icon:'⚡',heading:['التشغيل','How it runs'],body:['يُفحص التنبيه كل 30 ثانية.','Alerts are checked every 30 seconds.']},{icon:'📋',heading:['التبويبات','Tabs'],body:['النشطة: لم تتحقق. المُشغَّلة: تحققت.','Active: not yet triggered. Triggered: already fired.']}]},
  '/ai-assistant':     {title:['دليل المساعد الذكي','AI Assistant Guide'],sections:[{icon:'🤖',heading:['ما يستطيع فعله','What it can do'],body:['شرح المؤشرات، تفسير الإشارات، نصائح إدارة المخاطر.','Explaining indicators, interpreting signals, and risk-management tips.']},{icon:'⚠️',heading:['تنبيه','Notice'],body:['تحليل تعليمي فقط، ليس نصيحة مالية.','Educational analysis only, not financial advice.']}]},
  '/api-docs':         {title:['دليل API','API Guide'],sections:[{icon:'🔗',heading:['Base URL','Base URL'],body:[`جميع الطلبات ترسل لـ ${API}`,`All requests are sent to ${API}`]},{icon:'📋',heading:['الصيغة','Format'],body:['Content-Type: application/json','Content-Type: application/json']}]},
  '/exchange-link':    {title:['دليل التداول الآلي','Auto-Trade Guide'],sections:[{icon:'🔑',heading:['ربط المفتاح','Linking your key'],body:['مفتاح API بصلاحية تداول فقط، بدون صلاحية سحب أموال (Withdrawal) — نرفضه تلقائياً لو كانت مفعّلة.','A trade-only API key, no withdrawal permission — we auto-reject keys that have it enabled.']},{icon:'⚠️',heading:['المخاطرة','Risk'],body:['ينفّذ صفقات حقيقية بحسابك مباشرة بدون تأكيد يدوي. المسؤولية كاملة عليك.','Executes real trades on your account directly with no manual confirmation. Full responsibility is yours.']},{icon:'⚙️',heading:['الإعدادات','Settings'],body:['نسبة مخاطرة أو مبلغ ثابت لكل صفقة، رافعة قصوى، وأي سوق (سبوت/فيوتشر) يشتغل عليه.','Risk percent or a fixed amount per trade, max leverage, and which market (spot/futures) it trades.']}]},
}

function HelpModal({path,onClose}:{path:string;onClose:()=>void}) {
  const { t } = useLang()
  const help=PAGE_HELP[path]; if(!help) return null
  return (
    <div onClick={onClose} style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.75)',zIndex:99999,display:'flex',alignItems:'center',justifyContent:'center',padding:'20px'}}>
      <div onClick={e=>e.stopPropagation()} style={{background:'var(--surface)',border:'1px solid var(--border)',borderRadius:'16px',width:'100%',maxWidth:'500px',maxHeight:'85vh',overflow:'auto'}}>
        <div style={{padding:'18px 22px',borderBottom:'1px solid var(--border)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <span style={{fontWeight:800,fontSize:'15px'}}>{t(...help.title)}</span>
          <button onClick={onClose} style={{background:'transparent',border:'none',color:'var(--muted)',fontSize:'18px',cursor:'pointer'}}>✕</button>
        </div>
        <div style={{padding:'18px 22px',display:'flex',flexDirection:'column',gap:'14px'}}>
          {help.sections.map((s,i)=>(
            <div key={i} style={{display:'flex',gap:'12px',alignItems:'flex-start'}}>
              <div style={{width:'34px',height:'34px',borderRadius:'8px',background:'var(--surface-2)',border:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'17px',flexShrink:0}}>{s.icon}</div>
              <div>
                <div style={{fontWeight:700,fontSize:'13px',marginBottom:'3px'}}>{t(...s.heading)}</div>
                <div style={{fontSize:'12px',color:'var(--muted)',lineHeight:1.6}}>{t(...s.body)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Auth Gate ─────────────────────────────────────────────
function AuthGate({children,user,loading,pathname}:{children:React.ReactNode;user:User|null;loading:boolean;pathname:string}) {
  const router=useRouter()
  const isPublic=PUBLIC.includes(pathname)
  useEffect(()=>{if(!loading&&!user&&!isPublic)router.push('/login')},[loading,user,isPublic,router])
  if(loading) return null
  if(!user&&!isPublic) return null
  return <>{children}</>
}

// ── Sidebar ───────────────────────────────────────────────
function Sidebar({theme,toggleTheme,user,pathname,helpOpen,setHelpOpen,collapsed,setCollapsed,isMobile,mobileOpen,setMobileOpen}:{
  theme:string; toggleTheme:()=>void; user:User|null; pathname:string;
  helpOpen:boolean; setHelpOpen:(v:boolean)=>void; collapsed:boolean; setCollapsed:(v:boolean)=>void
  isMobile:boolean; mobileOpen:boolean; setMobileOpen:(v:boolean)=>void
}) {
  const { lang, setLang, t } = useLang()
  const logout=()=>{
    // كوكي HttpOnly ما تُمسح من جافاسكربت -- لازم نداء سيرفري يمسحها فعلياً
    fetch(`${API}/logout`,{method:'POST',credentials:'include'}).catch(()=>{})
    localStorage.removeItem('token');localStorage.removeItem('user_id');window.location.href='/'
  }
  const isApp = !PUBLIC.includes(pathname)
  if (!isApp) return null

  // على الجوال: القائمة دائماً بعرضها الكامل، تنسحب من الشاشة بدل ما تُطوى لأيقونات
  const collapsedEff = isMobile ? false : collapsed
  const W = collapsedEff ? 58 : 220

  return (
    <>
      {/* خلفية معتمة عند فتح القائمة بالجوال */}
      {isMobile && mobileOpen && (
        <div onClick={()=>setMobileOpen(false)} style={{position:'fixed',top:32,right:0,left:0,bottom:0,background:'rgba(0,0,0,0.6)',zIndex:8999}}/>
      )}
      <aside style={{
        position:'fixed', top:32, right:0, bottom:0, width:W, zIndex:9000,
        background:'var(--surface)', borderLeft:'1px solid var(--border)',
        display:'flex', flexDirection:'column', transition:'width 0.2s ease, transform 0.25s ease',
        overflow:'hidden',
        transform: isMobile ? (mobileOpen ? 'translateX(0)' : 'translateX(100%)') : 'translateX(0)',
      }}>
        {/* Logo — يرجّع للصفحة الرئيسية */}
        <Link href="/" title={t('الصفحة الرئيسية','Homepage')} onClick={()=>setMobileOpen(false)} style={{padding: collapsedEff?'14px 0':'14px 16px', display:'flex', alignItems:'center', gap:'10px', borderBottom:'1px solid var(--border)', justifyContent: collapsedEff?'center':'flex-start', textDecoration:'none'}}>
          <img src="/logo.png" alt="DevelBot" style={{height:44,width:'auto',display:'block',borderRadius:'9px',background:'#fff',padding:'4px',flexShrink:0}}/>
        </Link>

        {/* Nav — مجمّعة بأقسام (التداول/الأداء/الأدوات/الحساب) */}
        <nav style={{flex:1,padding:'8px 6px',display:'flex',flexDirection:'column',gap:'2px',overflowY:'auto'}}>
          {NAV_GROUPS.map(({group, items}) => {
            const visible = items.filter(l => l.href !== '/paper-trading' || user?.is_admin)
            if (!visible.length) return null
            return (
              <div key={group[0]}>
                {!collapsedEff && (
                  <div style={{padding:'10px 12px 4px',fontSize:'10px',fontWeight:700,color:'var(--muted)',letterSpacing:'0.06em',textTransform:'uppercase'}}>
                    {t(group[0], group[1])}
                  </div>
                )}
                {visible.map(l=>{
                  const active=pathname===l.href
                  return (
                    <Link key={l.href} href={l.href} onClick={()=>setMobileOpen(false)} title={collapsedEff?t(l.label,l.labelEn):undefined} style={{
                      display:'flex', alignItems:'center', gap:'10px',
                      padding: collapsedEff?'10px 0':'9px 12px',
                      justifyContent: collapsedEff?'center':'flex-start',
                      borderRadius:'8px', textDecoration:'none',
                      background: active?'rgba(0,196,239,0.1)':'transparent',
                      color: active?'var(--cyan)':'var(--muted)',
                      fontWeight: active?700:500, fontSize:'13px',
                      transition:'all 0.15s', whiteSpace:'nowrap',
                      borderRight: active?'2px solid var(--cyan)':'2px solid transparent',
                    }}
                      onMouseEnter={e=>{if(!active){e.currentTarget.style.background='var(--surface-2)';e.currentTarget.style.color='var(--text)'}}}
                      onMouseLeave={e=>{if(!active){e.currentTarget.style.background='transparent';e.currentTarget.style.color='var(--muted)'}}}
                    >
                      <span style={{flexShrink:0,display:'flex'}}>{l.icon}</span>
                      {!collapsedEff && t(l.label,l.labelEn)}
                    </Link>
                  )
                })}
              </div>
            )
          })}
        </nav>

        {/* Bottom */}
        <div style={{borderTop:'1px solid var(--border)',padding:'8px 6px',display:'flex',flexDirection:'column',gap:'4px'}}>
          {/* Help */}
          {PAGE_HELP[pathname] && (
            <button onClick={()=>setHelpOpen(!helpOpen)} title={t('مساعدة','Help')}
              style={{display:'flex',alignItems:'center',gap:'10px',padding:collapsedEff?'9px 0':'9px 12px',justifyContent:collapsedEff?'center':'flex-start',borderRadius:'8px',background:'transparent',border:'none',color:'var(--muted)',cursor:'pointer',fontFamily:'inherit',fontSize:'12px',fontWeight:500,transition:'all 0.15s'}}
              onMouseEnter={e=>{e.currentTarget.style.background='var(--surface-2)';e.currentTarget.style.color='var(--text)'}}
              onMouseLeave={e=>{e.currentTarget.style.background='transparent';e.currentTarget.style.color='var(--muted)'}}>
              <span style={{display:'flex',flexShrink:0}}>{Icons.help}</span>
              {!collapsedEff && t('مساعدة','Help')}
            </button>
          )}
          {/* Theme */}
          <button onClick={toggleTheme} title={t('الثيم','Theme')}
            style={{display:'flex',alignItems:'center',gap:'10px',padding:collapsedEff?'9px 0':'9px 12px',justifyContent:collapsedEff?'center':'flex-start',borderRadius:'8px',background:'transparent',border:'none',color:'var(--muted)',cursor:'pointer',fontFamily:'inherit',fontSize:'12px',fontWeight:500,transition:'all 0.15s'}}
            onMouseEnter={e=>{e.currentTarget.style.background='var(--surface-2)';e.currentTarget.style.color='var(--text)'}}
            onMouseLeave={e=>{e.currentTarget.style.background='transparent';e.currentTarget.style.color='var(--muted)'}}>
            <span style={{display:'flex',flexShrink:0}}>{theme==='dark'?Icons.sun:Icons.moon}</span>
            {!collapsedEff && (theme==='dark'?t('وضع النهار','Light Mode'):t('وضع الليل','Dark Mode'))}
          </button>
          {/* Language */}
          <button onClick={()=>setLang(lang==='ar'?'en':'ar')} title="Language / اللغة"
            style={{display:'flex',alignItems:'center',gap:'10px',padding:collapsedEff?'9px 0':'9px 12px',justifyContent:collapsedEff?'center':'flex-start',borderRadius:'8px',background:'transparent',border:'none',color:'var(--muted)',cursor:'pointer',fontFamily:'inherit',fontSize:'12px',fontWeight:700,transition:'all 0.15s'}}
            onMouseEnter={e=>{e.currentTarget.style.background='var(--surface-2)';e.currentTarget.style.color='var(--text)'}}
            onMouseLeave={e=>{e.currentTarget.style.background='transparent';e.currentTarget.style.color='var(--muted)'}}>
            <span style={{display:'flex',flexShrink:0,width:'15px',justifyContent:'center'}}>{lang==='ar'?'EN':'ع'}</span>
            {!collapsedEff && (lang==='ar'?'English':'العربية')}
          </button>
          {/* User */}
          {user && (
            <div style={{display:'flex',flexDirection:'column',gap:'4px',padding:collapsedEff?'6px 0':'6px 12px',alignItems:collapsedEff?'center':'flex-start'}}>
              {!collapsedEff && (
                <div style={{display:'flex',alignItems:'center',gap:'6px',marginBottom:'2px'}}>
                  <div style={{width:'26px',height:'26px',borderRadius:'50%',background:'linear-gradient(135deg,#00c4ef33,var(--purple)33)',border:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'11px',fontWeight:800,color:'var(--cyan)'}}>
                    {user.username?.[0]?.toUpperCase()}
                  </div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:'12px',fontWeight:700,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{user.username}</div>
                    {user.is_admin && <div style={{fontSize:'9px',color:'var(--yellow)',fontWeight:800}}>ADMIN</div>}
                  </div>
                </div>
              )}
              <button onClick={logout} title={t('خروج','Logout')}
                style={{display:'flex',alignItems:'center',gap:'8px',padding:collapsedEff?'7px 0':'7px 10px',justifyContent:collapsedEff?'center':'flex-start',borderRadius:'7px',background:'rgba(255,68,85,0.06)',border:'1px solid rgba(255,68,85,0.15)',color:'var(--red)',cursor:'pointer',fontFamily:'inherit',fontSize:'11px',fontWeight:600,width:'100%',transition:'all 0.15s'}}
                onMouseEnter={e=>{e.currentTarget.style.background='rgba(255,68,85,0.12)'}}
                onMouseLeave={e=>{e.currentTarget.style.background='rgba(255,68,85,0.06)'}}>
                <span style={{display:'flex',flexShrink:0}}>{Icons.logout}</span>
                {!collapsedEff && t('تسجيل الخروج','Logout')}
              </button>
            </div>
          )}
          {/* Collapse toggle — يظهر بسطح المكتب بس، بالجوال القائمة دايم كاملة العرض */}
          {!isMobile && (
            <button onClick={()=>setCollapsed(!collapsed)}
              style={{display:'flex',alignItems:'center',gap:'10px',padding:collapsedEff?'9px 0':'9px 12px',justifyContent:collapsedEff?'center':'flex-start',borderRadius:'8px',background:'transparent',border:'none',color:'var(--muted)',cursor:'pointer',fontFamily:'inherit',fontSize:'12px',marginTop:'2px',transition:'all 0.15s'}}
              onMouseEnter={e=>{e.currentTarget.style.background='var(--surface-2)'}}
              onMouseLeave={e=>{e.currentTarget.style.background='transparent'}}>
              <span style={{display:'flex',transform:collapsedEff?'rotate(180deg)':'rotate(0deg)',transition:'transform 0.2s'}}>{Icons.menu}</span>
              {!collapsedEff && t('طي القائمة','Collapse')}
            </button>
          )}
        </div>
      </aside>
    </>
  )
}

// ── Top bar for app pages ─────────────────────────────────
function TopBar({pathname,user,isMobile,onMenuClick}:{pathname:string;user:User|null;isMobile:boolean;onMenuClick:()=>void}) {
  const { t } = useLang()
  const pageNames: Record<string,[string,string]> = {
    '/dashboard':['الداشبورد','Dashboard'],'/binance-guide':['شرح Binance','Binance Guide'],'/scanner':['السكانر','Scanner'],'/strategy-builder':['منشئ الاستراتيجيات','Strategy Builder'],
    '/paper-trading':['التداول التجريبي','Paper Trading'],'/coin-tracker':['تتبع العملات','Coin Tracker'],'/ai-assistant':['مساعد AI','AI Assistant'],
    '/academy':['الأكاديمية','Academy'], '/us-market':['السوق الأمريكي','US Market'],
    '/api-docs':['توثيق API','API Docs'],'/subscribe':['الاشتراك','Subscribe'],'/backtest-results':['نتائج الباك تست','Backtest Results'],
    '/settings':['الإعدادات','Settings'],'/exchange-link':['التداول الآلي','Auto-Trade'],
  }
  const name=pageNames[pathname]
  if(!name && !isMobile) return null
  return (
    <div style={{height:'48px',borderBottom:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 20px',background:'var(--surface)'}}>
      <div style={{display:'flex',alignItems:'center',gap:'12px'}}>
        {isMobile && (
          <button onClick={onMenuClick} aria-label={t('القائمة','Menu')}
            style={{width:'32px',height:'32px',display:'flex',alignItems:'center',justifyContent:'center',background:'transparent',border:'1px solid var(--border)',borderRadius:'7px',color:'var(--text)',cursor:'pointer',flexShrink:0}}>
            {Icons.menu}
          </button>
        )}
        {name && <span style={{fontWeight:800,fontSize:'15px',letterSpacing:'-0.02em'}}>{t(name[0],name[1])}</span>}
      </div>
      {user && (
        <div style={{display:'flex',alignItems:'center',gap:'8px'}}>
          <div style={{width:'7px',height:'7px',borderRadius:'50%',background:'var(--green)',animation:'pulse 2s infinite'}}/>
          <span style={{fontSize:'11px',color:'var(--muted)',fontWeight:600}}>{t('مباشر','Live')}</span>
        </div>
      )}
    </div>
  )
}

// ── Client Shell — كل التفاعلية (contexts, sidebar, ticker, auth gate) ────
// layout.tsx (Server Component) يلف هذا الكومبوننت عشان يقدر يصدّر metadata --
// نفس محتوى RootLayout سابقاً، بس بدون <html>/<head>/<body> (صار مكانهم بـlayout.tsx).
export default function ClientShell({children}:{children:React.ReactNode}) {
  const [theme,setTheme]         = useState('dark')
  const [mounted,setMounted]     = useState(false)
  const [user,setUser]           = useState<User|null>(null)
  const [authLoading,setAuthLoading] = useState(true)
  const [helpOpen,setHelpOpen]   = useState(false)
  const [collapsed,setCollapsed] = useState(false)
  const [lang,setLangState]      = useState<'ar'|'en'>('ar')
  const [isMobile,setIsMobile]   = useState(false)
  const [mobileNavOpen,setMobileNavOpen] = useState(false)
  const pathname = usePathname()

  useLayoutEffect(()=>{
    const check=()=>setIsMobile(window.innerWidth <= 860)
    check()
    window.addEventListener('resize',check)
    return ()=>window.removeEventListener('resize',check)
  },[])

  useEffect(()=>{setMobileNavOpen(false)},[pathname])

  const fetchUser = async () => {
    // الهوية تُشتق من كوكي الجلسة (HttpOnly) عبر /me -- ما نحتاج نعرف
    // user_id أو نقرأ توكن من localStorage قبل المحاولة أصلاً. credentials:
    // 'include' إلزامي هنا (وعبر كل نداء API محمي بالموقع) عشان المتصفح يرسل
    // الكوكي. الـ API على دومين فرعي بنفس النطاق المسجّل (api.devel-bot.space)
    // فالكوكي same-site -- بدون هذا الدومين المخصص كان الطلب cross-site
    // (devel-bot.space -> دومين Railway مختلف) وكان يُحظر بمتصفحات
    // Safari ITP/Brave/Chrome Incognito/Firefox strict (راجع P0-2).
    try{
      const r=await fetch(`${API}/me`,{credentials:'include'})
      if(!r.ok){localStorage.removeItem('token');localStorage.removeItem('user_id');setUser(null);setAuthLoading(false);return}
      const d=await r.json();if(d.username){setUser(d);localStorage.setItem('user_id',String(d.id))}else setUser(null)
    }
    catch{setUser(null)}
    setAuthLoading(false)
  }

  const setLang = (l:'ar'|'en') => {
    setLangState(l); localStorage.setItem('lang', l)
    document.documentElement.setAttribute('lang', l)
    document.documentElement.setAttribute('dir', l==='ar'?'rtl':'ltr')
  }
  const t = (ar:string, en:string) => lang==='en' ? en : ar

  useEffect(()=>{
    const saved=localStorage.getItem('theme')||'dark'
    setTheme(saved); document.documentElement.setAttribute('data-theme',saved)
    const savedLang = (localStorage.getItem('lang') as 'ar'|'en') || 'ar'
    setLangState(savedLang)
    document.documentElement.setAttribute('lang', savedLang)
    document.documentElement.setAttribute('dir', savedLang==='ar'?'rtl':'ltr')
    setMounted(true); fetchUser()
  },[])

  useEffect(()=>{setHelpOpen(false)},[pathname])

  const toggleTheme=()=>{
    const next=theme==='dark'?'light':'dark'
    setTheme(next); localStorage.setItem('theme',next); document.documentElement.setAttribute('data-theme',next)
  }

  const isApp=!PUBLIC.includes(pathname)
  const isStandalone=STANDALONE.includes(pathname)
  const sideW=collapsed?58:220

  return (
    <div style={{background:'var(--bg)',color:'var(--text)',visibility:mounted?'visible':'hidden'}}>
      <LanguageContext.Provider value={{lang,setLang,t}}>
      <AuthContext.Provider value={{user,loading:authLoading,refresh:fetchUser}}>

        {/* Ticker — full width, fixed at top (مو بالصفحات standalone) */}
        {!isStandalone && (
          <div style={{position:'fixed',top:0,right:0,left:0,zIndex:9999}}>
            <TickerBar/>
          </div>
        )}

        {/* Sidebar — right side, below ticker */}
        {!isStandalone && (
          <Sidebar
            theme={theme} toggleTheme={toggleTheme} user={user}
            pathname={pathname} helpOpen={helpOpen} setHelpOpen={setHelpOpen}
            collapsed={collapsed} setCollapsed={setCollapsed}
            isMobile={isMobile} mobileOpen={mobileNavOpen} setMobileOpen={setMobileNavOpen}
          />
        )}

        {/* Main content */}
        <div style={{
          marginTop: isStandalone ? 0 : '32px',
          marginRight: isApp && !isMobile && !isStandalone ? sideW+'px' : 0,
          minHeight: isStandalone ? '100vh' : 'calc(100vh - 32px)',
          transition:'margin-right 0.2s ease',
          display:'flex', flexDirection:'column',
        }}>
          {isApp && !isStandalone && <TopBar pathname={pathname} user={user} isMobile={isMobile} onMenuClick={()=>setMobileNavOpen(true)}/>}

          {/* Public header (login/register/etc) — الرئيسية "/" مستثناة لأن
              page.tsx عندها نافبار كامل خاص فيها، عرضهم مع بعض يسبب هيدر مكرر */}
          {!isApp && pathname !== '/' && (
            <header style={{padding:'0 24px',height:'60px',display:'flex',alignItems:'center',justifyContent:'space-between',borderBottom:'1px solid var(--border)',background:'var(--surface)'}}>
              <Link href="/" title="الصفحة الرئيسية" style={{display:'flex',alignItems:'center',gap:'10px',textDecoration:'none',color:'var(--text)'}}>
                <img src="/logo.png" alt="DevelBot" style={{height:34,width:'auto',display:'block',borderRadius:'8px',background:'#fff',padding:'3px',flexShrink:0}}/>
              </Link>
              <div style={{display:'flex',gap:'8px',alignItems:'center'}}>
                <button onClick={()=>setLang(lang==='ar'?'en':'ar')} title="Language / اللغة" style={{minWidth:'32px',height:'32px',padding:'0 8px',borderRadius:'8px',border:'1px solid var(--border)',background:'transparent',cursor:'pointer',color:'var(--muted)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'12px',fontWeight:700,fontFamily:'inherit'}}>
                  {lang==='ar'?'EN':'ع'}
                </button>
                <button onClick={toggleTheme} style={{width:'32px',height:'32px',borderRadius:'8px',border:'1px solid var(--border)',background:'transparent',cursor:'pointer',color:'var(--muted)',display:'flex',alignItems:'center',justifyContent:'center'}}>
                  {theme==='dark'?Icons.sun:Icons.moon}
                </button>
                <Link href="/login" style={{color:'var(--muted)',textDecoration:'none',fontSize:'13px',padding:'7px 14px',borderRadius:'8px',fontWeight:600}}>{t('دخول','Login')}</Link>
                <Link href="/register" style={{background:'var(--cyan)',color:'#000',textDecoration:'none',fontWeight:800,fontSize:'13px',padding:'7px 18px',borderRadius:'8px'}}>{t('مجاناً','Free')}</Link>
              </div>
            </header>
          )}

          <AuthGate user={user} loading={authLoading} pathname={pathname}>
            <main style={{flex:1}}>
              {children}
            </main>
          </AuthGate>
        </div>

        {helpOpen && <HelpModal path={pathname} onClose={()=>setHelpOpen(false)}/>}

        <style>{`
          @keyframes ticker{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}
          @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}
        `}</style>
      </AuthContext.Provider>
      </LanguageContext.Provider>
    </div>
  )
}

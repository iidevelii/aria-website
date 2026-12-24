// المفعّل حالياً (راجع trading_bot.py ومتغير ACTIVE_ENGINE_SPOT بخدمة trader):
//  فيوتشر: SMC_MTF + RETEST_MTF + نسخة صفقات السبوت
//  سبوت:   BOLLINGER_REVERSION + الصفقة المرافقة (Companion) للفيوتشر
// الموقوف: SMC_MTF كاستراتيجية سبوت مستقلة (أغسطس وسبتمبر)، وBACKTEST_V11 المحفوظة باسم CLASSICAL (24 ديسمبر). يظهر تحت "فترة التطوير"، لا يُخفى.
// أي تغيير بالمحركات المفعّلة لازم ينعكس هنا.
type T = { engine?: string | null; market?: string | null; strategy?: string | null }
const LIVE = ['SMC_MTF', 'RETEST_MTF', 'BOLLINGER_REVERSION']
export const isLiveTrade = (s: T) =>
  LIVE.includes(s.engine || '') &&
  !(s.engine === 'SMC_MTF' && s.market === 'SPOT' && !(s.strategy || '').includes('Companion'))

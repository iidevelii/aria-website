// المفعّل حالياً (راجع trading_bot.py ومتغير ACTIVE_ENGINE_SPOT بخدمة trader):
//  فيوتشر: SMC_MTF + RETEST_MTF + نسخة صفقات السبوت
//  سبوت:   BOLLINGER_REVERSION + BACKTEST_V11 (تُحفظ باسم CLASSICAL) + الصفقة المرافقة (Companion) للفيوتشر
// الموقوف: SMC_MTF كاستراتيجية سبوت مستقلة (أغسطس وسبتمبر). يظهر تحت "فترة التطوير"، لا يُخفى.
// أي تغيير بالمحركات المفعّلة لازم ينعكس هنا.
type T = { engine?: string | null; market?: string | null; strategy?: string | null }
const LIVE = ['SMC_MTF', 'RETEST_MTF', 'BOLLINGER_REVERSION', 'CLASSICAL']
export const isLiveTrade = (s: T) =>
  LIVE.includes(s.engine || '') &&
  !(s.engine === 'SMC_MTF' && s.market === 'SPOT' && !(s.strategy || '').includes('Companion'))

// محركات البوت المفعّلة حالياً. أي محرك خارجها = صفقات فترة التطوير (تُعرض منفصلة، لا تُخفى).
export const LIVE_ENGINES = ['SMC_MTF', 'RETEST_MTF', 'BOLLINGER_REVERSION']
export const isLiveEngine = (engine?: string | null) => LIVE_ENGINES.includes(engine || '')

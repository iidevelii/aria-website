'use client'
import { ReactNode } from 'react'

/** فقاعة رسالة تلقرام مصمَّمة (mockup) — نفس شكل رسائل البوت الحقيقية بالضبط،
 * لكن مبنية بالكود مو صورة حقيقية (نص/إيموجي قابل للترجمة وثابت بالتصميم). */
export function TgBubble({ children, time }: { children: ReactNode; time: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '8px' }}>
      <div style={{ background: 'var(--surface-2)', borderRadius: '12px 12px 12px 2px', padding: '10px 14px', maxWidth: '340px' }}>
        <div style={{ fontFamily: 'var(--mono)', fontSize: '12px', lineHeight: 1.7, color: 'var(--muted)', whiteSpace: 'pre-wrap' }}>{children}</div>
        <div style={{ fontSize: '10px', color: '#3d4d66', marginTop: '4px', textAlign: 'right' }}>{time} ✓✓</div>
      </div>
    </div>
  )
}

/** فقاعة صورة (شارت مرفق) — البوت الحقيقي يرسل صورة الشارت كرسالة منفصلة قبل
 * النص مباشرة (send_photo ثم send_message)، فنفس الترتيب هنا. */
export function TgPhoto({ children, caption }: { children: ReactNode; caption?: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '8px' }}>
      <div style={{ background: 'var(--surface-2)', borderRadius: '12px 12px 12px 2px', padding: '5px', maxWidth: '260px', width: '100%' }}>
        <div style={{ background: '#0b0e14', borderRadius: '8px', padding: '10px', height: '110px' }}>{children}</div>
        {caption && <div style={{ fontSize: '10px', color: 'var(--dim)', padding: '4px 4px 2px' }}>{caption}</div>}
      </div>
    </div>
  )
}

/** إطار "شاشة تلقرام" كامل — هيدر بالشعار + اسم البوت + الحالة، وجسم للرسائل. */
export function TgScreen({ children, title = 'DevelBot', status = 'online' }: { children: ReactNode; title?: string; status?: string }) {
  return (
    <div style={{ background: '#0e1218', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', overflow: 'hidden' }}>
      <div style={{ background: 'var(--surface-2)', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: '10px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'linear-gradient(135deg, #00c4ef, var(--purple))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '14px', flexShrink: 0 }}>D</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: '13px' }}>{title}</div>
          <div style={{ fontSize: '11px', color: '#3d8b6e' }}>{status}</div>
        </div>
      </div>
      <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {children}
      </div>
    </div>
  )
}

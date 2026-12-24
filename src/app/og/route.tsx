import { ImageResponse } from 'next/og'

const SIZE = { width: 1200, height: 630 }

/** Share image for any public page: /og?title=... */
export function GET(request: Request) {
  const title = (new URL(request.url).searchParams.get('title') || 'Miss a day. Keep the year.').slice(0, 90)

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          padding: 72, color: '#1d1d1f', background: 'linear-gradient(100deg, #d3e6ff 0%, #e2f7fc 55%, #f5fcff 100%)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 22, fontSize: 40 }}>
          <svg width="68" height="68" viewBox="0 0 512 512">
            <rect width="512" height="512" rx="108" fill="#6f63f3" />
            <path d="M148 268 L218 338 L364 192" fill="none" stroke="white" strokeWidth="48" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Habitos
        </div>
        <div style={{ display: 'flex', fontSize: title.length > 45 ? 68 : 88, lineHeight: 1.08, letterSpacing: -3, maxWidth: 1000 }}>
          {title}
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {Array.from({ length: 21 }, (_, i) => (
            <div key={i} style={{ width: 40, height: 40, borderRadius: 10, background: i === 13 ? '#c9d3dc' : i === 20 ? '#0a84ff' : '#34c759' }} />
          ))}
        </div>
      </div>
    ),
    { ...SIZE, headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=31536000' } }
  )
}

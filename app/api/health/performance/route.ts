import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { rateLimit } from '@/lib/rate-limit'

export async function GET() {
  const supabase = createClient()

  // Sécurité : cette route expose des métriques internes de performance.
  // Elle doit être protégée pour éviter la reconnaissance d'infrastructure
  // par un attaquant (timing des requêtes DB, état du serveur, etc.)
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    )
  }

  // Rate limiting : limiter à 5 requêtes par minute par utilisateur
  // pour éviter l'abus de cette route de monitoring (DoS / scraping)
  const { success: rateLimitOk, remaining } = rateLimit(
    `perf:${user.id}`,
    5,      // 5 requêtes max
    60000   // par fenêtre de 60 secondes
  )

  if (!rateLimitOk) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      {
        status: 429,
        headers: {
          'Retry-After': '60',
          'X-RateLimit-Remaining': '0',
        },
      }
    )
  }

  const apiStart = performance.now()
  const samples: Array<{ index: number; duration_ms: number; ok: boolean }> = []
  const sampleCount = 5
  const sampleTimeoutMs = 2500

  for (let index = 0; index < sampleCount; index++) {
    const queryStart = performance.now()
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), sampleTimeoutMs)

    const query = supabase
      .from('products')
      .select('id', { head: true })
      .limit(1)
      .abortSignal(controller.signal)

    const result = await Promise.race([
      query,
      new Promise<{ error: { name: string; message: string } }>((resolve) => {
        setTimeout(() => {
          controller.abort()
          resolve({
            error: {
              name: 'TimeoutError',
              message: `Supabase measurement timed out after ${sampleTimeoutMs}ms`,
            },
          })
        }, sampleTimeoutMs)
      }),
    ])

    clearTimeout(timeout)

    const duration = Number((performance.now() - queryStart).toFixed(2))
    const error = result.error
    samples.push({ index: index + 1, duration_ms: duration, ok: !error })

    if (error) {
      const message = error.name === 'AbortError' || error.name === 'TimeoutError'
        ? `Supabase measurement timed out after ${sampleTimeoutMs}ms`
        : error.message

      console.error('[PERFORMANCE LOG] Supabase measurement failed:', message)
      return NextResponse.json(
        {
          status: 'error',
          timestamp: new Date().toISOString(),
          message,
          samples,
        },
        { status: error.name === 'AbortError' || error.name === 'TimeoutError' ? 504 : 500 }
      )
    }
  }

  const sortedDurations = samples
    .map((sample) => sample.duration_ms)
    .sort((a, b) => a - b)

  const percentile = (ratio: number) => {
    const index = Math.min(sortedDurations.length - 1, Math.ceil(sortedDurations.length * ratio) - 1)
    return sortedDurations[index] ?? 0
  }

  const average = sortedDurations.reduce((sum, value) => sum + value, 0) / sortedDurations.length
  const apiDurationMs = Number((performance.now() - apiStart).toFixed(2))
  const p50 = percentile(0.5)
  const p90 = percentile(0.9)

  console.log(
    `[PERFORMANCE LOG] products HEAD x${sampleCount} avg=${average.toFixed(2)}ms p50=${p50}ms p90=${p90}ms`
  )

  return NextResponse.json({
    status: 'success',
    timestamp: new Date().toISOString(),
    metrics: {
      source: 'live_supabase_head_query',
      query: 'HEAD products SELECT id LIMIT 1',
      sample_count: sampleCount,
      sample_timeout_ms: sampleTimeoutMs,
      api_duration_ms: apiDurationMs,
      database_average_ms: Number(average.toFixed(2)),
      database_p50_ms: p50,
      database_p90_ms: p90,
      target_threshold_ms: 100,
      scalability_status: p90 < 100 ? 'Optimal' : 'Warning',
    },
    samples,
  })
}

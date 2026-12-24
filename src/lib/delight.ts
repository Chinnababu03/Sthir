import type { GreetingTone, GroceryCategory, GroceryItem } from '@/types'

/** Deterministic day-of-year index (0..365) from YYYY-MM-DD. */
function dayIndexFromKey(dateKey: string): number {
  const parts = dateKey.split('-').map(Number)
  const y = parts[0] || 2026
  const m = parts[1] || 1
  const d = parts[2] || 1
  const start = Date.UTC(y, 0, 0)
  const cur = Date.UTC(y, m - 1, d)
  return Math.max(0, Math.floor((cur - start) / 86_400_000))
}

export interface DailyQuote {
  text: string
  author: string
  tag: 'Stoic' | 'Calm' | 'Craft' | 'Rhythm'
}

export const DAILY_QUOTES: readonly DailyQuote[] = [
  { text: 'How we spend our days is, of course, how we spend our lives.', author: 'Annie Dillard', tag: 'Rhythm' },
  { text: 'You have power over your mind—not outside events. Realize this, and you will find strength.', author: 'Marcus Aurelius', tag: 'Stoic' },
  { text: 'Small daily improvements over time lead to quiet, stunning results.', author: 'Robin Sharma', tag: 'Craft' },
  { text: 'Nature does not hurry, yet everything is accomplished.', author: 'Lao Tzu', tag: 'Calm' },
  { text: 'First say to yourself what you would be; and then do what you have to do.', author: 'Epictetus', tag: 'Stoic' },
  { text: 'Simplicity is about subtracting the obvious and adding the meaningful.', author: 'John Maeda', tag: 'Craft' },
  { text: 'Drink your tea slowly and reverently, as if it is the axis on which the world revolves.', author: 'Thich Nhat Hanh', tag: 'Calm' },
  { text: 'Discipline is choosing between what you want now and what you want most.', author: 'Abraham Lincoln', tag: 'Rhythm' },
  { text: 'Waste no more time arguing about what a good person should be. Be one.', author: 'Marcus Aurelius', tag: 'Stoic' },
  { text: 'Rest is not idleness; it is the soil from which steady work grows.', author: 'Sthir', tag: 'Calm' },
  { text: 'Amateurs sit and wait for inspiration; the rest of us just get up and go to work.', author: 'Stephen King', tag: 'Craft' },
  { text: 'One quiet hour of focus beats six scattered ones.', author: 'Cal Newport', tag: 'Rhythm' },
  { text: 'We suffer more often in imagination than in reality.', author: 'Seneca', tag: 'Stoic' },
  { text: 'Do less, better, and notice the light while you do it.', author: 'Sthir', tag: 'Calm' },
  { text: 'Consistency is gentler than intensity and goes ten times further.', author: 'Sthir', tag: 'Rhythm' },
  { text: 'Details are not the details. They make the design.', author: 'Charles Eames', tag: 'Craft' },
]

export function getDailyQuote(dateKey: string): DailyQuote {
  const idx = dayIndexFromKey(dateKey) % DAILY_QUOTES.length
  return DAILY_QUOTES[idx] ?? DAILY_QUOTES[0]
}

export interface TinyQuest {
  id: string
  label: string
  duration: string
}

export const TINY_QUESTS: readonly TinyQuest[] = [
  { id: 'stretch', label: 'Roll your shoulders & stretch your neck for 90 seconds', duration: '2 min' },
  { id: 'water-noon', label: 'Drink one full glass of water before your next screen switch', duration: '1 min' },
  { id: 'text-friend', label: 'Send a one-line check-in to someone you appreciate', duration: '2 min' },
  { id: 'sky-look', label: 'Step to a window and look at the farthest point for 60 seconds', duration: '1 min' },
  { id: 'desk-clear', label: 'Clear three stray items off your desk right now', duration: '2 min' },
  { id: 'breathe-4', label: 'Take four slow box breaths before opening the next tab', duration: '1 min' },
  { id: 'posture', label: 'Unclench your jaw, drop your shoulders, sit tall', duration: '30 sec' },
  { id: 'walk-hall', label: 'Walk 250 steps around the room or balcony', duration: '2 min' },
  { id: 'gratitude-1', label: 'Drop one quiet line into your Gratitude Jar', duration: '1 min' },
  { id: 'sunlight', label: 'Catch two minutes of natural daylight', duration: '2 min' },
]

export function getDailyTinyQuest(dateKey: string): TinyQuest {
  const idx = (dayIndexFromKey(dateKey) * 3) % TINY_QUESTS.length
  return TINY_QUESTS[idx] ?? TINY_QUESTS[0]
}

export const REFLECTION_ROULETTE_PROMPTS: readonly string[] = [
  'What did you gently avoid today, and why?',
  'Who made your day 10% easier recently?',
  'What gave you energy instead of draining it?',
  'If tomorrow could only have one win, what should it be?',
  'What small habit is quietly paying off right now?',
  'Where did you rush when you could have paused?',
  'What is one thing you are glad you said no to?',
  'What tiny comfort made today feel grounded?',
  'What would you tell a close friend in your exact shoes today?',
  'Which hour of today felt most like yourself?',
  'What can you drop from your list without guilt?',
  'What surprised you in a good way this week?',
]

export const WEEKLY_REFLECTION_QUESTIONS: readonly string[] = [
  'What one rhythm made this week feel steadier than last week?',
  'Where did your energy peak, and where did it dip?',
  'What small thing deserves a quiet celebration from the last 7 days?',
  'What friction can you remove before Monday morning?',
  'Who or what brought the calmest moment of your week?',
  'If next week had a single theme word, what would it be?',
]

export function getWeeklyReflectionQuestion(weekKey: string): string {
  const idx = dayIndexFromKey(weekKey) % WEEKLY_REFLECTION_QUESTIONS.length
  return WEEKLY_REFLECTION_QUESTIONS[idx] ?? WEEKLY_REFLECTION_QUESTIONS[0]
}

export interface SeasonalBanner {
  label: string
  line: string
  glyph: string
}

export function getSeasonalGreeting(dateKey: string): SeasonalBanner | null {
  const [, mStr, dStr] = dateKey.split('-')
  const m = Number(mStr)
  const d = Number(dStr)
  if (m === 1 && d === 1) return { label: 'New Year', line: 'A quiet, unhurried start to the year.', glyph: '✦' }
  if (m === 1 && (d === 14 || d === 15)) return { label: 'Sankranti', line: 'Warm sun, longer days, fresh harvests.', glyph: '☀' }
  if (m === 3 && d >= 13 && d <= 26) return { label: 'Holi season', line: 'Colour, warmth, and lighter evenings.', glyph: '✺' }
  if (m === 8 && d === 15) return { label: 'Independence Day', line: 'Take a slow breath and enjoy the day.', glyph: '❋' }
  if (m === 10 && d >= 18 && d <= 31) return { label: 'Festive season', line: 'Soft lights, warm sweets, steady hearts.', glyph: '✧' }
  if (m === 11 && d >= 1 && d <= 15) return { label: 'Diwali glow', line: 'May your days stay bright and calm.', glyph: '✦' }
  if (m === 12 && d >= 24 && d <= 26) return { label: 'Winter calm', line: 'Warm light and unhurried winter evenings.', glyph: '❄' }
  if (m >= 6 && m <= 9) return { label: 'Monsoon rhythm', line: 'Rain on glass, warm chai, steady focus.', glyph: '☂' }
  if (m === 12 || m === 1) return { label: 'Winter light', line: 'Crisp mornings and unhurried evenings.', glyph: '❄' }
  return null
}

export function formatGreetingByTone(baseGreeting: string, name: string, tone: GreetingTone): string {
  const cleanName = name.trim()
  if (tone === 'minimal') {
    return cleanName ? cleanName : baseGreeting
  }
  if (tone === 'cheerful') {
    return cleanName ? `${baseGreeting}, ${cleanName} — ready for a great one` : `${baseGreeting} — ready for a great one`
  }
  return cleanName ? `${baseGreeting}, ${cleanName}` : baseGreeting
}

/**
 * Default shelf-life in days for common Indian & global kitchen staples.
 * Used for instant expiry suggestions while typing in Groceries/Pantry.
 */
const EXPIRY_DEFAULT_DAYS: readonly [RegExp, number, GroceryCategory][] = [
  [/\b(milk|doodh)\b/i, 5, 'Dairy & Fresh'],
  [/\b(paneer|tofu)\b/i, 7, 'Dairy & Fresh'],
  [/\b(curd|dahi|yogurt|yoghurt)\b/i, 5, 'Dairy & Fresh'],
  [/\b(butter|makkhan)\b/i, 30, 'Dairy & Fresh'],
  [/\b(cheese|cheddar|mozzarella)\b/i, 21, 'Dairy & Fresh'],
  [/\b(egg|eggs)\b/i, 14, 'Dairy & Fresh'],
  [/\b(bread|pav|bun|roti|chapati)\b/i, 5, 'Staples & Pulses'],
  [/\b(coriander|dhania|mint|pudina|spinach|palak|methi|greens|lettuce)\b/i, 4, 'Vegetables & Fruits'],
  [/\b(tomato|tomatoes|cucumber|bhindi|okra|mushroom|berries|strawberry)\b/i, 5, 'Vegetables & Fruits'],
  [/\b(banana|bananas|avocado|mango|grapes|papaya)\b/i, 5, 'Vegetables & Fruits'],
  [/\b(apple|apples|orange|oranges|carrot|carrots|capsicum|bell pepper|lemon|lime)\b/i, 12, 'Vegetables & Fruits'],
  [/\b(onion|onions|potato|potatoes|garlic|ginger)\b/i, 21, 'Vegetables & Fruits'],
  [/\b(chicken|fish|mutton|prawns|meat)\b/i, 2, 'Dairy & Fresh'],
  [/\b(rice|dal|lentil|oats|atta|flour|pasta|noodles|oil|ghee|honey|coffee|tea)\b/i, 180, 'Staples & Pulses'],
  [/\b(biscuit|chips|makhana|almonds|nuts|chocolate|namkeen)\b/i, 60, 'Snacks'],
  [/\b(soap|detergent|tissue|foil|sponge|dishwash|cleaner)\b/i, 365, 'Household'],
]

export function addDaysToIso(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  const dt = new Date(y || 2026, (m || 1) - 1, (d || 1) + days)
  const yy = dt.getFullYear()
  const mm = String(dt.getMonth() + 1).padStart(2, '0')
  const dd = String(dt.getDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}`
}

export function suggestGroceryDefaults(
  label: string,
  todayKey: string,
): { days: number; expiryDate: string; category: GroceryCategory } | null {
  const clean = label.trim()
  if (clean.length < 2) return null
  for (const [pattern, days, category] of EXPIRY_DEFAULT_DAYS) {
    if (pattern.test(clean)) {
      return { days, expiryDate: addDaysToIso(todayKey, days), category }
    }
  }
  return null
}

export interface ParsedReceiptItem {
  label: string
  quantity?: string
  category: GroceryCategory
  expiryDate?: string
}

/**
 * Parses pasted grocery order / receipt / WhatsApp lists into structured pantry items
 * with smart category & expiry defaults.
 */
export function parseReceiptText(raw: string, todayKey: string): ParsedReceiptItem[] {
  const lines = raw
    .split(/\r?\n|,/)
    .map((l) => l.replace(/^[\s\-•*\d.)]+/, '').trim())
    .filter((l) => l.length >= 2 && l.length <= 90)
    .filter((l) => !/^(total|subtotal|gst|tax|delivery|order|invoice|paid|₹\s*\d+|rs\.?\s*\d+)$/i.test(l))
    .slice(0, 40)

  const results: ParsedReceiptItem[] = []
  for (const line of lines) {
    // Strip trailing price like "₹65" or "Rs 120" or "- 80.00"
    const withoutPrice = line.replace(/\s*(?:₹|rs\.?|inr)\s*\d+(?:\.\d+)?\s*$/i, '').trim()
    if (!withoutPrice) continue

    // Extract optional quantity like "500g", "1L", "2 packs", "x2"
    const qtyMatch = withoutPrice.match(
      /\b(\d+(?:\.\d+)?\s*(?:kg|g|gm|gms|ml|l|ltr|pack|packs|pcs|pc|dozen|bottle|bottles)|x\s*\d+)\b/i,
    )
    const quantity = qtyMatch?.[1]?.trim()
    const label = withoutPrice
      .replace(qtyMatch?.[0] ?? '', '')
      .replace(/[-–—:|]+$/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim()
      .slice(0, 70)

    if (label.length < 2) continue
    const suggestion = suggestGroceryDefaults(label, todayKey)
    results.push({
      label,
      quantity,
      category: suggestion?.category ?? 'Staples & Pulses',
      expiryDate: suggestion?.expiryDate,
    })
  }
  return results
}

/** Gentle mobile haptic feedback (no-op on desktop or when disabled). */
export function triggerHaptic(kind: 'light' | 'medium' | 'success', enabled: boolean): void {
  if (!enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return
  try {
    if (kind === 'light') navigator.vibrate(8)
    else if (kind === 'medium') navigator.vibrate(14)
    else navigator.vibrate([10, 45, 16])
  } catch {
    // Ignore unsupported vibration errors
  }
}

/** Encodes a grocery shopping list into a compact, read-only URL hash token. */
export function encodeSharedGroceries(items: GroceryItem[]): string {
  const minimal = items
    .filter((i) => !i.inPantry)
    .slice(0, 60)
    .map((i) => ({ l: i.label, q: i.quantity ?? '', c: i.category, d: i.checked ? 1 : 0 }))
  const json = JSON.stringify(minimal)
  const bytes = new TextEncoder().encode(json)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

export function decodeSharedGroceries(
  token: string,
): { label: string; quantity?: string; category: string; checked: boolean }[] | null {
  try {
    if (!token || token.length > 8000) return null
    const base64 = token.replaceAll('-', '+').replaceAll('_', '/')
    const pad = '='.repeat((4 - (base64.length % 4)) % 4)
    const bin = atob(base64 + pad)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i)
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes))
    if (!Array.isArray(parsed)) return null
    return parsed
      .slice(0, 60)
      .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
      .map((x) => ({
        label: typeof x.l === 'string' ? x.l.slice(0, 80) : 'Item',
        quantity: typeof x.q === 'string' && x.q ? x.q.slice(0, 30) : undefined,
        category: typeof x.c === 'string' ? x.c.slice(0, 40) : 'Staples & Pulses',
        checked: x.d === 1,
      }))
  } catch {
    return null
  }
}

/**
 * Generates and downloads a crisp Apple-style shareable PNG postcard / milestone card
 * using pure HTML5 Canvas (zero external libraries, 100% client-side privacy).
 */
export function downloadPostcardPng(opts: {
  eyebrow: string
  title: string
  subtitle: string
  stats: { label: string; value: string }[]
  footerNote?: string
  dark?: boolean
  filename?: string
}): void {
  const width = 1080
  const height = 1350
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const dark = opts.dark ?? true
  // Background gradient (macOS Sequoia aurora)
  const bg = ctx.createLinearGradient(0, 0, width, height)
  if (dark) {
    bg.addColorStop(0, '#0a0d16')
    bg.addColorStop(0.5, '#131b2e')
    bg.addColorStop(1, '#0d1522')
  } else {
    bg.addColorStop(0, '#e8ecf4')
    bg.addColorStop(0.5, '#dde7f8')
    bg.addColorStop(1, '#ece7f5')
  }
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, width, height)

  // Soft aurora orbs
  const drawOrb = (x: number, y: number, r: number, color: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, 'transparent')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  drawOrb(180, 220, 420, dark ? 'rgba(10,132,255,0.34)' : 'rgba(74,141,255,0.28)')
  drawOrb(900, 1080, 460, dark ? 'rgba(94,92,230,0.28)' : 'rgba(154,123,255,0.25)')
  drawOrb(860, 260, 340, dark ? 'rgba(48,209,88,0.18)' : 'rgba(79,209,230,0.24)')

  // Frosted center card
  const pad = 84
  const cardX = pad
  const cardY = 120
  const cardW = width - pad * 2
  const cardH = height - 240
  const radius = 48

  ctx.save()
  ctx.beginPath()
  ctx.roundRect(cardX, cardY, cardW, cardH, radius)
  ctx.fillStyle = dark ? 'rgba(26, 31, 46, 0.72)' : 'rgba(255, 255, 255, 0.76)'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.88)'
  ctx.stroke()
  ctx.restore()

  const ink = dark ? '#f5f7fc' : '#0e1117'
  const muted = dark ? '#a1aab9' : '#4e5668'
  const accent = dark ? '#0a84ff' : '#007aff'

  // Cairn pebble emblem at top
  const stones = [
    { w: 120, h: 30, y: cardY + 185, c: '#5ac8fa' },
    { w: 96, h: 27, y: cardY + 154, c: '#7d7aff' },
    { w: 72, h: 24, y: cardY + 126, c: '#ff9f6b' },
    { w: 48, h: 21, y: cardY + 101, c: '#30d158' },
  ]
  for (const s of stones) {
    ctx.beginPath()
    ctx.roundRect(width / 2 - s.w / 2, s.y, s.w, s.h, s.h / 2)
    ctx.fillStyle = s.c
    ctx.fill()
  }

  ctx.textAlign = 'center'
  ctx.fillStyle = accent
  ctx.font = '600 24px -apple-system, BlinkMacSystemFont, Inter, sans-serif'
  ctx.fillText(opts.eyebrow.toUpperCase(), width / 2, cardY + 280)

  ctx.fillStyle = ink
  ctx.font = '700 56px -apple-system, BlinkMacSystemFont, Inter, sans-serif'
  ctx.fillText(opts.title.slice(0, 28), width / 2, cardY + 356)

  ctx.fillStyle = muted
  ctx.font = '400 28px -apple-system, BlinkMacSystemFont, Inter, sans-serif'
  ctx.fillText(opts.subtitle.slice(0, 52), width / 2, cardY + 412)

  // Stat pills (2x2 grid)
  const cols = 2
  const boxW = (cardW - 140) / cols
  const boxH = 170
  opts.stats.slice(0, 4).forEach((st, idx) => {
    const col = idx % cols
    const row = Math.floor(idx / cols)
    const x = cardX + 54 + col * (boxW + 32)
    const y = cardY + 480 + row * (boxH + 28)

    ctx.beginPath()
    ctx.roundRect(x, y, boxW, boxH, 28)
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.06)' : 'rgba(14,17,23,0.04)'
    ctx.fill()
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.1)' : 'rgba(14,17,23,0.08)'
    ctx.lineWidth = 1.5
    ctx.stroke()

    ctx.textAlign = 'left'
    ctx.fillStyle = muted
    ctx.font = '500 22px -apple-system, BlinkMacSystemFont, Inter, sans-serif'
    ctx.fillText(st.label, x + 32, y + 58)

    ctx.fillStyle = ink
    ctx.font = '700 46px -apple-system, BlinkMacSystemFont, Inter, sans-serif'
    ctx.fillText(st.value, x + 32, y + 122)
  })

  // Footer
  ctx.textAlign = 'center'
  ctx.fillStyle = muted
  ctx.font = '500 24px -apple-system, BlinkMacSystemFont, Inter, sans-serif'
  ctx.fillText(opts.footerNote ?? 'Sthir · Calm Personal Rhythm', width / 2, cardY + cardH - 64)

  const link = document.createElement('a')
  link.download = opts.filename ?? 'sthir-postcard.png'
  link.href = canvas.toDataURL('image/png')
  link.click()
}

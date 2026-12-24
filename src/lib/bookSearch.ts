export interface BookSearchResult {
  id: string
  title: string
  author: string
  totalPages: number
  coverUrl?: string
  year?: number
}

interface OpenLibraryDoc {
  key?: string
  title?: string
  author_name?: string[]
  number_of_pages_median?: number
  cover_i?: number
  first_publish_year?: number
}

interface GoogleBooksItem {
  id?: string
  volumeInfo?: {
    title?: string
    authors?: string[]
    pageCount?: number
    publishedDate?: string
    imageLinks?: {
      thumbnail?: string
      smallThumbnail?: string
    }
  }
}

/**
 * Free, zero-API-key book cover & metadata lookup using Open Library
 * with automatic Google Books fallback.
 */
export async function searchBooksOnline(
  query: string,
  signal?: AbortSignal,
): Promise<BookSearchResult[]> {
  const clean = query.trim()
  if (clean.length < 2) return []

  // Primary: Open Library Search + High-Res Covers API
  try {
    const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(clean)}&limit=6&fields=key,title,author_name,number_of_pages_median,cover_i,first_publish_year`
    const res = await fetch(url, { signal })
    if (res.ok) {
      const data = (await res.json()) as { docs?: OpenLibraryDoc[] }
      const docs = Array.isArray(data.docs) ? data.docs : []
      const mapped: BookSearchResult[] = docs
        .filter((d) => Boolean(d.title))
        .map((d, idx) => ({
          id: d.key ?? `ol-${idx}`,
          title: (d.title ?? '').slice(0, 120),
          author: (d.author_name?.[0] ?? 'Unknown author').slice(0, 100),
          totalPages:
            typeof d.number_of_pages_median === 'number' && d.number_of_pages_median >= 20
              ? Math.min(5000, Math.round(d.number_of_pages_median))
              : 260,
          coverUrl:
            typeof d.cover_i === 'number'
              ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`
              : undefined,
          year: d.first_publish_year,
        }))
      if (mapped.length > 0) return mapped
    }
  } catch (err) {
    if (signal?.aborted) return []
    void err
  }

  // Fallback: Google Books public volumes API
  try {
    const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(clean)}&maxResults=6`
    const res = await fetch(url, { signal })
    if (!res.ok) return []
    const data = (await res.json()) as { items?: GoogleBooksItem[] }
    const items = Array.isArray(data.items) ? data.items : []
    return items
      .filter((it) => Boolean(it.volumeInfo?.title))
      .map((it, idx) => {
        const info = it.volumeInfo!
        const rawThumb = info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail
        const coverUrl = rawThumb
          ? rawThumb.replace(/^http:\/\//i, 'https://').replace('&edge=curl', '')
          : undefined
        const yearNum = info.publishedDate ? Number(info.publishedDate.slice(0, 4)) : undefined
        return {
          id: it.id ?? `gb-${idx}`,
          title: (info.title ?? '').slice(0, 120),
          author: (info.authors?.[0] ?? 'Unknown author').slice(0, 100),
          totalPages:
            typeof info.pageCount === 'number' && info.pageCount >= 20
              ? Math.min(5000, Math.round(info.pageCount))
              : 260,
          coverUrl,
          year: Number.isFinite(yearNum) ? yearNum : undefined,
        }
      })
  } catch {
    return []
  }
}

import { Injectable } from '@angular/core';

export interface WikiSummary { extract: string; thumbnail: string | null; url: string; }

// Optional author picture and short bio, read from Wikipedia's public API. Nothing is stored in our database.
// fetch() is used on purpose (not HttpClient): our login token must never be sent to another website.
@Injectable({ providedIn: 'root' })
export class WikipediaService {
  private readonly cache = new Map<string, WikiSummary | null>();

  async lookup(name: string): Promise<WikiSummary | null> {
    if (this.cache.has(name)) return this.cache.get(name)!;
    let result: WikiSummary | null = null;
    try {
      const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name.replace(/ /g, '_'))}`, { headers: { Accept: 'application/json' } });
      if (res.ok) result = this.read(await res.json());
    } catch { /* offline, blocked, unknown page: the page simply shows no photo */ }
    this.cache.set(name, result);
    return result;
  }

  // Only accept a normal article that is about a writer (not a disambiguation page, not a namesake)
  read(j: { type?: string; description?: string; extract?: string; thumbnail?: { source?: string }; content_urls?: { desktop?: { page?: string } } }): WikiSummary | null {
    if (!j || j.type !== 'standard' || !j.extract) return null;
    if (!/(author|writer|novelist|poet|playwright|essayist|journalist|screenwriter)/i.test(`${j.description ?? ''} ${j.extract.slice(0, 300)}`)) return null;
    const thumb = j.thumbnail?.source;
    return { extract: j.extract, thumbnail: thumb && thumb.startsWith('https://upload.wikimedia.org/') ? thumb : null, url: j.content_urls?.desktop?.page ?? 'https://en.wikipedia.org' };
  }
}

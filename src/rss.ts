import { extract } from '@extractus/feed-extractor'
import logger from 'consola'
import type { Friend } from './schema'

export interface Article {
  title: string
  link: string
  pubDate: Date
  description?: string
  source: string
}

const USER_AGENT =
  'Mozilla/5.0 (compatible; MaxChangFriendsBot/1.0; +https://friends.maxchang.me/)'
const CURRENT_YEAR = new Date().getFullYear()

const fetchFeed = (url: string) =>
  fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/rss+xml',
    },
    signal: AbortSignal.timeout(60_000),
  })

export const processFriendRSS = async (friend: Friend, maxArticles = 10) => {
  if (!friend.rss) return []
  try {
    const feed = await extract(friend.rss, { descriptionMaxLen: 0 }, fetchFeed)

    const articles: Article[] = (feed.entries ?? [])
      .map((entry) => {
        const dateStr = entry.published
        return {
          title: entry.title?.trim() || 'Untitled',
          link: entry.link?.trim() || '',
          // Fallback to Epoch 0 instead of new Date() to prevent undated articles from appearing at the top
          pubDate: dateStr ? new Date(dateStr) : new Date(0),
          description: entry.description || '',
          source: friend.name,
        }
      })
      .filter(
        (item) =>
          item.link && item.title && item.pubDate.getFullYear() <= CURRENT_YEAR,
      )
      .sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime())
      .slice(0, maxArticles)

    return articles
  } catch (error) {
    logger.warn(
      `[RSS Error] Failed to fetch ${friend.name} (${friend.rss}): ${Error.isError(error) ? error.message : String(error)}`,
    )
    return []
  }
}

import { useMemo, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import DefaultTitleBarContent from '@/components/DefaultTitleBarContent'
import { Hashtag, TagList } from '@/components/Tag'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useActivities } from '@/hooks/useActivities'
import { useNow } from '@/hooks/useNow'
import { useWorkItems } from '@/hooks/useWorkItems'
import TitleBarLayout from '@/layouts/TitleBarLayout'

export const Route = createFileRoute('/search')({
  component: RouteComponent,
})

function RouteComponent() {
  const { t } = useTranslation()
  const workItems = useWorkItems()
  const activities = useActivities()
  const now = useNow(60_000)
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('')
  const [day, setDay] = useState('')
  const [sort, setSort] = useState<'relevance' | 'updated'>('relevance')

  const tags = useMemo(() => [...new Set([
    ...workItems.flatMap(item => item.tags),
    ...activities.flatMap(({ activity }) => activity.tags),
  ])].sort((a, b) => a.localeCompare(b)), [workItems, activities])

  const results = useMemo(() => {
    const text = query.trim().toLowerCase()
    const start = day ? new Date(`${day}T00:00:00`) : null
    const end = start ? new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1).getTime() : null
    const activeActivities = day && start && end !== null
      ? new Set(activities.filter(({ sessions }) => sessions.some(session =>
        session.startAt < end && (session.endAt ?? now) > start.getTime()
      )).map(({ activity }) => activity.id))
      : null
    const activeWorkItems = activeActivities
      ? new Set(activities.filter(({ activity }) => activeActivities.has(activity.id)).map(({ activity }) => activity.workItemId))
      : null

    function score(title: string, description = '') {
      if (!text) return 0
      const normalizedTitle = title.toLowerCase()
      if (normalizedTitle === text) return 3
      if (normalizedTitle.includes(text)) return 2
      if (description.toLowerCase().includes(text)) return 1
      return -1
    }

    const items = workItems.map(item => ({
      type: 'item' as const, item, score: score(item.title, item.description),
    })).filter(result =>
      result.score >= 0 && (!tag || result.item.tags.includes(tag)) &&
      (!activeWorkItems || activeWorkItems.has(result.item.id))
    )
    const matchingActivities = activities.map(({ activity }) => ({
      type: 'activity' as const, item: activity, score: score(activity.title),
    })).filter(result =>
      result.score >= 0 && (!tag || result.item.tags.includes(tag)) &&
      (!activeActivities || activeActivities.has(result.item.id))
    )

    return [...items, ...matchingActivities].sort((a, b) =>
      (sort === 'relevance' ? b.score - a.score : 0) || b.item.updatedAt - a.item.updatedAt ||
      a.item.title.localeCompare(b.item.title) || a.item.id.localeCompare(b.item.id)
    )
  }, [workItems, activities, query, tag, day, sort, now])

  return (
    <TitleBarLayout titleBarContent={<DefaultTitleBarContent title={t($ => $.search.title)} />}>
      <div className="p-3 flex flex-col gap-4">
        <h1 className="text-3xl font-bold">{t($ => $.search.title)}</h1>
        <div className="grid gap-3">
          <label className="grid gap-1 text-sm font-medium">
            {t($ => $.search.query)}
            <Input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={t($ => $.search.placeholder)} />
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="grid gap-1 text-sm font-medium">
              {t($ => $.search.tag)}
              <select className="h-8 w-full rounded-lg border border-input bg-background px-2 text-sm" value={tag} onChange={event => setTag(event.target.value)}>
                <option value="">{t($ => $.search.allTags)}</option>
                {tags.map(value => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-sm font-medium">
              {t($ => $.search.activeOn)}
              <Input type="date" value={day} onChange={event => setDay(event.target.value)} />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              {t($ => $.search.sort)}
              <select className="h-8 w-full rounded-lg border border-input bg-background px-2 text-sm" value={sort} onChange={event => setSort(event.target.value as 'relevance' | 'updated')}>
                <option value="relevance">{t($ => $.search.relevance)}</option>
                <option value="updated">{t($ => $.search.lastUpdated)}</option>
              </select>
            </label>
          </div>
          <p className="text-sm text-muted-foreground">{t($ => $.search.activeOnHint)}</p>
        </div>
        <h2 className="text-xl font-bold">{t($ => $.search.results)}</h2>
        {results.length === 0 && <p className="text-muted-foreground">{t($ => $.search.noResults)}</p>}
        <div className="space-y-3">
          {results.map(result => {
            const content = <Card>
              <CardHeader>
                <CardDescription>{result.type === 'item' ? t($ => $.search.workItem) : t($ => $.search.activity)}</CardDescription>
                <CardTitle>{result.item.title || t($ => $.search.untitledActivity)}</CardTitle>
                {result.type === 'item' && result.item.description && <CardDescription>{result.item.description}</CardDescription>}
                <TagList>{result.item.tags.map(value => <Hashtag key={value} tag={value} />)}</TagList>
              </CardHeader>
            </Card>
            return result.type === 'item'
              ? <Link className="block" key={`item-${result.item.id}`} to="/items/$itemId" params={{ itemId: result.item.id }}>{content}</Link>
              : <Link className="block" key={`activity-${result.item.id}`} to="/activities/$activityId" params={{ activityId: result.item.id }}>{content}</Link>
          })}
        </div>
      </div>
    </TitleBarLayout>
  )
}

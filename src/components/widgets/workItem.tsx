import { useMemo } from "react"
import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { Hashtag, StatusTag, TagList } from "@/components/Tag"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { statusTranslation } from "@/lib/workItems"
import { statusBackgroundColor,statusTextColor } from "@/lib/workItems"
import type { WorkItem } from "@/types/domain"

export function WorkItemCardBase({ workItem, titleRef, action, fullDescription, footer, link, ancestorsData, size }: { workItem: WorkItem, titleRef?: React.Ref<HTMLElement | null>, ancestorsData?: { ancestors: WorkItem[], truncated: boolean }, action?: React.ReactNode, fullDescription?: boolean, footer?: React.ReactNode, link?: boolean, size?: "sm" | "default" }) {
  const descriptionLines = useMemo(() => {
    return workItem.description?.split(/\r?\n/) || []
  }, [workItem.description])

  const { t } = useTranslation()

  function linkNode() {
    if (!link) return null
    return (
      <Link
        to="/projects/$projectId"
        params={{ projectId: workItem.id }}
        className="absolute inset-0 z-0"
      />
    )
  }
  
  return (
    <Card size={size}>
      <CardHeader className="relative">
        {linkNode()}
        {ancestorsData && ancestorsData.ancestors.length > 0 && (
          <CardDescription>
            {ancestorsData.truncated && <span>... / </span>}
            {ancestorsData.ancestors.toReversed().map((ancestor) => (
              <span key={ancestor.id}>
                {link ? ancestor.title : <Link to="/projects/$projectId" params={{ projectId: ancestor.id }} className="underline">{ancestor.title}</Link>}
                {" / "}
              </span>
            ))}
          </CardDescription>
        )}
        <CardTitle ref={titleRef as React.RefObject<HTMLDivElement>}>{workItem?.title}</CardTitle>
        <TagList>
          {workItem.status && (
            <StatusTag
              status={statusTranslation(workItem.status, t)}
              textColor={statusTextColor(workItem.status)}
              backgroundColor={statusBackgroundColor(workItem.status)}
            />
          )}
          {workItem.tags?.map((tag) => (
            <Hashtag tag={tag} key={tag} />
          ))}
        </TagList>
        {action}
      </CardHeader>
      {workItem.description && (
        <CardContent className="relative">
          {linkNode()}
          {fullDescription ? (
            descriptionLines.map((line, index) => (
              <p key={index}>{line}</p>
            ))
          ) : <p className="line-clamp-2">{workItem.description}</p>}
        </CardContent>
      )}
      {footer}
    </Card>
  )
}

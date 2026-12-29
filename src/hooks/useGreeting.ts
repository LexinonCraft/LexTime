import { useContext } from "react"
import { useTranslation } from "react-i18next"

import { GreetingsContext, renderGreeting } from "@/lib/greetings"

export default function useGreeting(): string {
  const greeting = useContext(GreetingsContext)
  const { t } = useTranslation()
  return greeting ? renderGreeting(greeting, t) : ""
}

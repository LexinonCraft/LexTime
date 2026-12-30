import React from "react"
import type { TFunction } from "i18next"

export const GreetingsContext = React.createContext<Greeting | null>(null)

export type Weekday = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday"

export type Greeting =
  | { id: "welcome_back" }
  | { id: "hello_again" }
  | { id: "good_to_see_you" }
  | { id: "hey_there" }
  | { id: "what_will_you_do_today" }
  | { id: "lets_make_today_productive" }
  | { id: "have_a_great_WEEKDAY", weekday: Weekday }

export type GreetingType = Greeting["id"]

const allGreetingTypes: GreetingType[] = [
  "welcome_back",
  "hello_again",
  "good_to_see_you",
  "hey_there",
  "what_will_you_do_today",
  "lets_make_today_productive",
  "have_a_great_WEEKDAY",
]

export function chooseGreeting(parameters: {
    date: Date
}): Greeting {
  const eligibleGreetingTypes = allGreetingTypes.filter(id => {
    switch (id) {
    default:
      return true
    }
  })
  const greetingId = eligibleGreetingTypes[Math.floor(Math.random() * eligibleGreetingTypes.length)]
  switch (greetingId) {
  case "have_a_great_WEEKDAY": {
    const weekdays: Weekday[] = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]
    const weekday = weekdays[parameters.date.getDay()]
    return { id: greetingId, weekday }
  }
  default:
    return { id: greetingId }
  }
}

export function renderGreeting(greeting: Greeting, t: TFunction): string {
  switch (greeting.id) {
  case "welcome_back":
    return t($ => $.greetings.welcome_back)
  case "hello_again":
    return t($ => $.greetings.hello_again)
  case "good_to_see_you":
    return t($ => $.greetings.good_to_see_you)
  case "hey_there":
    return t($ => $.greetings.hey_there)
  case "what_will_you_do_today":
    return t($ => $.greetings.what_will_you_do_today)
  case "lets_make_today_productive":
    return t($ => $.greetings.lets_make_today_productive)
  case "have_a_great_WEEKDAY":
    return t($ => $.greetings.have_a_great_WEEKDAY, { context: greeting.weekday })
  }
}

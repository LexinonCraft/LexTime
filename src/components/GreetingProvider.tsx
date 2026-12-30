import { useState } from "react"

import { chooseGreeting, GreetingsContext } from "@/lib/greetings"

export default function GreetingProvider({ children }: { children: React.ReactNode }) {
  const [date] = useState(new Date())
  const [greeting] = useState(() => chooseGreeting({ date }))

  return (
    <GreetingsContext.Provider value={greeting}>
      {children}
    </GreetingsContext.Provider>
  )
}

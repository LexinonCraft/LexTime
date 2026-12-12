import { useLocation } from "@tanstack/react-router"

import Navbar from "@/components/Navbar"
import { ToastViewport } from "@/components/ui/toast"
import { cn } from "@/lib/utils"

export default function NavbarLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const hideNavbar = location.pathname.match(/^\/(projects\/create|settings)(\/.*)?$/) !== null

  return <div className="h-full">
    <div className={cn(hideNavbar ? "pb-4" : "pb-20", "h-full")}>
      {children}
    </div>
    <ToastViewport navbarVisible={!hideNavbar} />
    {!hideNavbar && <Navbar />}
  </div>
}
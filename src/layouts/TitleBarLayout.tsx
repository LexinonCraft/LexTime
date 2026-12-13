import TitleBar from "@/components/TitleBar";
import { useGlobalScrollPosition,useLocalScrollPosition } from "@/hooks/useScrollPosition";
import { cn } from "@/lib/utils";

export default function TitleBarLayout({ children, titleBarContent, hide, hideable, modal }: { children?: React.ReactNode, titleBarContent?: React.ReactNode, hide?: boolean, hideable?: boolean, modal?: boolean }) {
  const [localScrollPosition, localScrollRef] = useLocalScrollPosition()
  const globalScrollPosition = useGlobalScrollPosition()
    
  return <div className="flex flex-col h-full">
    <div className={cn(
      hideable ? "fixed" : "fixed z-10",
      "top-0 left-0 right-0 transition-all duration-300 ease-in-out",
      hideable ? (hide ? "-translate-y-full opacity-0 pointer-events-none" : "translate-y-0 opacity-100") : "",
    )}>
      <TitleBar showBorder={modal ? localScrollPosition > 0 : globalScrollPosition > 0}>{titleBarContent}</TitleBar>
    </div>
    <div className={cn("flex flex-col flex-1", hideable ? "" : "pt-13", "overflow-y-auto min-h-0")} ref={localScrollRef as React.Ref<HTMLDivElement>}>
      {children}
    </div>
  </div>
}
import { Link } from "@tanstack/react-router";
import { Heart, ListChecks, Search, User } from "lucide-react";
import { useViewer } from "@/lib/community";
import { DockSnow } from "@/components/DockSnow";

const item = "grid min-h-[54px] min-w-[4.5rem] flex-1 place-items-center content-center gap-0.5 rounded-full px-2.5 text-[11px] font-semibold text-foreground visited:text-foreground";
const active = { className: `${item} bg-foreground/10 text-primary visited:text-primary` };

/**
 * Phone-only shortcuts for signed-in members, drawn as the phone app's floating bar. In winter snow rests on it
 * (DockSnow). The class name also tells the page, Santa and the jump button to make room for it (styles.css).
 */
export function MobileDock() {
  const viewer = useViewer();
  if (!viewer.data) return null;
  return (
    <nav aria-label="My shortcuts" className="mobile-dock pointer-events-none fixed inset-x-0 z-[45] flex justify-center px-5 sm:hidden">
      <div className="pointer-events-auto relative flex h-[62px] max-w-full gap-0.5 rounded-full border border-foreground/10 bg-card/85 p-1 shadow-[0_8px_28px_rgb(0_0_0/0.45)] backdrop-blur-xl backdrop-saturate-150">
        <Link to="/me" hash="my-lists" className={item}><ListChecks aria-hidden="true" className="size-6" />My lists</Link>
        <Link to="/me" hash="fav-games" className={item}><Heart aria-hidden="true" className="size-6" />Favorites</Link>
        <Link to="/search" search={{}} className={item} activeProps={active}><Search aria-hidden="true" className="size-6" />Search</Link>
        <Link to="/me" className={item} activeProps={active} activeOptions={{ includeHash: true }}><User aria-hidden="true" className="size-6" />Profile</Link>
        <DockSnow radius={31} />
      </div>
    </nav>
  );
}

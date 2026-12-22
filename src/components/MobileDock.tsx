import { Link } from "@tanstack/react-router";
import { Heart, ListChecks, Search, User } from "lucide-react";
import { useViewer } from "@/lib/community";

const item = "grid min-h-14 place-items-center content-center gap-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground visited:text-muted-foreground";
const active = { className: `${item} text-primary visited:text-primary` };

/** Phone-only shortcuts for signed-in members. The class name also tells the snow and Santa to sit above it (styles.css). */
export function MobileDock() {
  const viewer = useViewer();
  if (!viewer.data) return null;
  return (
    <nav aria-label="My shortcuts" className="mobile-dock fixed inset-x-0 bottom-0 z-[45] grid grid-cols-4 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] sm:hidden">
      <Link to="/me" hash="my-lists" className={item}><ListChecks aria-hidden="true" className="size-5" />Best-of lists</Link>
      <Link to="/me" hash="fav-games" className={item}><Heart aria-hidden="true" className="size-5" />Favorites</Link>
      <Link to="/search" search={{}} className={item} activeProps={active}><Search aria-hidden="true" className="size-5" />Search</Link>
      <Link to="/me" className={item} activeProps={active} activeOptions={{ includeHash: true }}><User aria-hidden="true" className="size-5" />Profile</Link>
    </nav>
  );
}

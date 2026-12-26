import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { blocksQuery, ownMemberQuery } from "@/lib/community";
import { acceptFriend, blockMember, friendState, friendshipsQuery, removeFriend, requestFriend, unblockMember } from "@/lib/friends";
import { buttonClass } from "@/components/Community";

const quiet = "inline-flex min-h-11 items-center px-2 text-sm text-muted-foreground underline";

/** On someone else's profile: add, accept or remove them as a friend, or block them. */
export function FriendButton({ memberId, username, viewerId }: { memberId: string; username: string; viewerId: string }) {
  const qc = useQueryClient();
  const own = useQuery({ ...ownMemberQuery(viewerId), enabled: !!viewerId });
  const rows = useQuery({ ...friendshipsQuery(viewerId), enabled: !!viewerId });
  const blocks = useQuery({ ...blocksQuery(viewerId), enabled: !!viewerId });
  const state = friendState(rows.data ?? [], viewerId, memberId);
  const blocked = blocks.data?.some((b) => b.blocked_id === memberId) ?? false;
  const change = useMutation({
    mutationFn: async (action: "request" | "accept" | "remove" | "block" | "unblock") => {
      if (action === "request") return requestFriend(viewerId, memberId);
      if (action === "accept") return acceptFriend(viewerId, memberId);
      if (action === "remove") return removeFriend(viewerId, memberId);
      if (action === "block") return blockMember(viewerId, memberId);
      return unblockMember(viewerId, memberId);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["community"] }),
  });
  if (!viewerId) return <Link to="/auth" className={buttonClass + " mt-5"}>Sign in to add friend</Link>;
  if (own.isPending || rows.isPending) return null;
  if (!own.data || !own.data.username) return <Link to="/me" className={buttonClass + " mt-5"}>Choose a username to add friends</Link>;
  const busy = change.isPending;
  return (
    <div className="mt-5" data-testid="friend-controls">
      <div className="flex flex-wrap items-center gap-3">
        {blocked ? <p className="text-sm text-muted-foreground">You blocked @{username}.</p>
          : state === "none" ? <button disabled={busy} onClick={() => change.mutate("request")} className={buttonClass}>Add friend</button>
          : state === "sent" ? <><p className="text-sm font-bold text-primary">Friend request sent</p><button disabled={busy} onClick={() => change.mutate("remove")} className={quiet}>Cancel request</button></>
          : state === "received" ? <><button disabled={busy} onClick={() => change.mutate("accept")} className={buttonClass}>Accept friend request</button><button disabled={busy} onClick={() => change.mutate("remove")} className={quiet}>Decline</button></>
          : <><p className="text-sm font-bold text-primary">Friends</p><button disabled={busy} onClick={() => { if (confirm(`Remove @${username} from your friends?`)) change.mutate("remove"); }} className={quiet}>Remove friend</button></>}
        {blocked
          ? <button disabled={busy} onClick={() => change.mutate("unblock")} className={quiet}>Unblock</button>
          : <button disabled={busy} onClick={() => { if (confirm(`Block @${username}? You will no longer be friends or see each other's posts and comments.`)) change.mutate("block"); }} className={quiet}>Block</button>}
      </div>
      {change.error && <p role="alert" className="mt-3 text-sm text-destructive">{change.error.message}</p>}
    </div>
  );
}

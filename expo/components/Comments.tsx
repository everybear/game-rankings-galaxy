import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { ApiError, addComment, deleteComment, listComments, reportComment, type ListCommentsOutput } from "@/lib/api.gen";
import { type Comment, type CommentTarget, commentsLabel, reportReasons, shortDate } from "@/lib/friends";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

const quiet = "min-h-[44px] justify-center pr-inset active:opacity-60";

/** Comments under a shared game list or a shared rating. The owner and their friends write them; anyone signed in can report one. */
export function Comments({ target, count, startOpen = false }: { target: CommentTarget; count?: number; startOpen?: boolean }) {
  const c = useThemeColors();
  const toast = useToast();
  const [open, setOpen] = useState(startOpen);
  const [data, setData] = useState<ListCommentsOutput | null>(null);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [reporting, setReporting] = useState<string | null>(null);
  const [reported, setReported] = useState<ReadonlySet<string>>(new Set());
  const key = "listId" in target ? `list:${target.listId}` : `log:${target.logId}`;

  const load = useCallback(() => {
    setFailed(false);
    listComments(target).then(setData).catch(() => setFailed(true));
    // The target is fully described by its key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => { if (open && !data) load(); }, [open, data, load]);

  const post = () => {
    const body = text.trim();
    if (!body || posting) return;
    setPosting(true);
    setProblem(null);
    addComment({ ...target, body })
      .then((saved) => { setText(""); setData((before) => (before ? { ...before, comments: [...before.comments, saved] } : before)); })
      .catch((error: unknown) => setProblem(error instanceof ApiError && error.status === 403 ? "Only friends can comment here." : "Your comment could not be posted. Please try again."))
      .finally(() => setPosting(false));
  };
  const remove = (comment: Comment) => {
    setDeleting(null);
    const before = data;
    setData((now) => (now ? { ...now, comments: now.comments.filter((row) => row.id !== comment.id) } : now));
    deleteComment({ id: comment.id }).then(() => toast.show({ message: "Comment deleted" })).catch(() => { setData(before); toast.show({ message: "The comment could not be deleted" }); });
  };
  const report = (comment: Comment, reason: string) => {
    setReporting(null);
    reportComment({ id: comment.id, reason })
      .then(() => { setReported((ids) => new Set(ids).add(comment.id)); toast.show({ message: "Reported. Our editors will take a look." }); })
      .catch((error: unknown) => toast.show({ message: error instanceof ApiError && error.status === 409 ? "Choose a gamer username on the Me tab first" : "Your report could not be sent" }));
  };

  const shown = data ? data.comments.length : count;
  return (
    <View className="mt-item rounded-control bg-secondary px-item">
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen((now) => !now)} className="min-h-[44px] flex-row items-center gap-stack active:opacity-70">
        <SymbolView {...symbolProps("bubble")} size={18} tintColor={c.primary} />
        <Text className="flex-1 text-[15px] font-semibold leading-[20px] text-foreground">{commentsLabel(shown)}</Text>
        <SymbolView {...symbolProps(open ? "chevron.up" : "chevron.down")} size={16} tintColor={c.mutedForeground} />
      </Pressable>
      {open ? (
        <View className="gap-item pb-item">
          {failed ? (
            <View className="items-start gap-stack">
              <Text accessibilityRole="alert" className="text-[15px] leading-[22px] text-foreground">Comments could not be loaded.</Text>
              <Button variant="tinted" onPress={load}>Try again</Button>
            </View>
          ) : !data ? (
            <View className="gap-stack">
              <View className="h-[14px] w-[40%] rounded-control bg-muted" />
              <View className="h-[14px] w-[80%] rounded-control bg-muted" />
            </View>
          ) : (
            <>
              {data.comments.length === 0 ? <Text className="text-[15px] leading-[22px] text-muted-foreground">No comments yet.</Text> : null}
              {data.comments.map((comment) => (
                <View key={comment.id}>
                  <Pressable accessibilityRole="link" accessibilityLabel={`Open ${comment.username}'s profile`} onPress={() => router.push({ pathname: "/member/[username]", params: { username: comment.username } })} className="min-h-[44px] flex-row items-center gap-stack active:opacity-70">
                    <Text className="text-[15px] font-semibold leading-[20px] text-primary">@{comment.username}</Text>
                    <Text className="flex-1 text-[13px] leading-[18px] text-muted-foreground">{shortDate(comment.createdAt)}</Text>
                  </Pressable>
                  <Text selectable className="text-[17px] leading-[24px] text-foreground">{comment.body}</Text>
                  {reporting === comment.id ? (
                    <View className="mt-stack gap-stack">
                      <Text className="text-[15px] leading-[20px] text-muted-foreground">What is wrong with this comment?</Text>
                      {reportReasons.map((reason) => <Button key={reason} variant="tinted" onPress={() => report(comment, reason)}>{reason}</Button>)}
                      <Button variant="ghost" onPress={() => setReporting(null)}>Cancel</Button>
                    </View>
                  ) : deleting === comment.id ? (
                    <View className="flex-row items-center">
                      <Pressable accessibilityRole="button" onPress={() => remove(comment)} className={quiet}><Text className="text-[15px] font-semibold text-destructive">Delete for good</Text></Pressable>
                      <Pressable accessibilityRole="button" onPress={() => setDeleting(null)} className={quiet}><Text className="text-[15px] text-muted-foreground">Keep it</Text></Pressable>
                    </View>
                  ) : (
                    <View className="flex-row items-center">
                      {comment.canDelete ? <Pressable accessibilityRole="button" accessibilityLabel={`Delete the comment by ${comment.username}`} onPress={() => setDeleting(comment.id)} className={quiet}><Text className="text-[15px] text-muted-foreground">Delete</Text></Pressable> : null}
                      {comment.mine ? null : reported.has(comment.id)
                        ? <Text accessibilityRole="alert" className="py-item text-[15px] text-muted-foreground">Reported. Thank you.</Text>
                        : <Pressable accessibilityRole="button" accessibilityLabel={`Report the comment by ${comment.username}`} onPress={() => setReporting(comment.id)} className={quiet}><Text className="text-[15px] text-muted-foreground">Report</Text></Pressable>}
                    </View>
                  )}
                </View>
              ))}
              {data.canComment ? (
                <View className="gap-stack">
                  <Input value={text} onChangeText={setText} placeholder="Add a comment" accessibilityLabel="Add a comment" multiline maxLength={1000} className="min-h-[64px] bg-background" style={{ textAlignVertical: "top" }} />
                  {problem ? <Text accessibilityRole="alert" className="text-[15px] leading-[20px] text-destructive">{problem}</Text> : null}
                  <Button onPress={post} disabled={posting || !text.trim()} className={posting || !text.trim() ? "self-start opacity-50" : "self-start"}>{posting ? "Posting…" : "Post comment"}</Button>
                </View>
              ) : (
                <Text className="text-[13px] leading-[18px] text-muted-foreground">{data.hasUsername ? "Only friends can comment here." : "Choose a gamer username on the Me tab to comment."}</Text>
              )}
            </>
          )}
        </View>
      ) : null}
    </View>
  );
}

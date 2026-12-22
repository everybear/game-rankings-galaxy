import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PROFILE_PICTURE_ACCEPT, PROFILE_PICTURE_BUCKET, profilePictureProblem } from "@/lib/profile-picture";
import { setProfilePicture } from "@/lib/profile-picture.functions";
import { ProfileAvatar } from "@/components/ProfileAvatar";

/** Uploads only into the signed-in reader's own private storage folder, then publishes its short-lived profile view. */
export function ProfilePictureEditor({ userId, username, hasPicture }: { userId: string; username: string; hasPicture: boolean }) {
  const qc = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState("");
  const save = useServerFn(setProfilePicture);
  const refresh = () => qc.invalidateQueries({ queryKey: ["community"] });
  const upload = useMutation({
    mutationFn: async (file: File) => {
      const problem = profilePictureProblem(file);
      if (problem) throw new Error(problem);
      const uploaded = await supabase.storage.from(PROFILE_PICTURE_BUCKET).upload(`${userId}/avatar`, file, { upsert: true, contentType: file.type, cacheControl: "300" });
      if (uploaded.error) throw new Error("Your picture could not be uploaded. Try a JPG, PNG or WebP under 2 MB.");
      await save({ data: { enabled: true } });
    },
    onSuccess: () => { setNotice("Profile picture saved."); void refresh(); },
    onError: (error) => setNotice(error instanceof Error ? error.message : "Your picture could not be saved."),
  });
  const remove = useMutation({
    mutationFn: async () => { await save({ data: { enabled: false } }); },
    onSuccess: () => { setNotice("Profile picture removed."); void refresh(); },
    onError: () => setNotice("Your picture could not be removed. Please try again."),
  });
  const busy = upload.isPending || remove.isPending;
  return (
    <section aria-labelledby="profile-picture-heading" className="mt-8 rounded-sm border border-border p-5 sm:p-6">
      <h2 id="profile-picture-heading" className="text-sm font-bold">Profile picture</h2>
      <div className="mt-4 flex flex-wrap items-center gap-5">
        <ProfileAvatar username={username} />
        <div className="min-w-0 flex-1">
          <p className="max-w-xl text-sm text-muted-foreground">Shown on your public profile. Choose a JPG, PNG or WebP under 2 MB.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <input ref={fileInput} type="file" accept={PROFILE_PICTURE_ACCEPT} className="sr-only" aria-label="Choose a profile picture" onChange={(event) => { const file = event.target.files?.[0]; if (file) upload.mutate(file); event.target.value = ""; }} />
            <button type="button" disabled={busy} onClick={() => fileInput.current?.click()} className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-border px-4 text-sm font-bold hover:border-primary disabled:opacity-50"><Camera className="size-4" aria-hidden />{upload.isPending ? "Uploading…" : "Upload picture"}</button>
            {hasPicture && <button type="button" disabled={busy} onClick={() => { if (confirm("Remove your profile picture?")) remove.mutate(); }} className="inline-flex min-h-11 items-center gap-2 px-2 text-sm text-muted-foreground underline disabled:opacity-50"><Trash2 className="size-4" aria-hidden />{remove.isPending ? "Removing…" : "Remove"}</button>}
          </div>
        </div>
      </div>
      {notice && <p role="status" className="mt-3 text-sm text-muted-foreground">{notice}</p>}
    </section>
  );
}

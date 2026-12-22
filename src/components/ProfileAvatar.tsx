import { useQuery } from "@tanstack/react-query";
import { profilePictureQuery } from "@/lib/profile-picture";

export function ProfileAvatar({ username, className = "size-16 text-3xl" }: { username: string; className?: string }) {
  const picture = useQuery(profilePictureQuery(username));
  return (
    <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-display text-primary-foreground ${className}`}>
      {picture.data
        ? <img src={picture.data} alt={`@${username}'s profile picture`} width={96} height={96} className="size-full object-cover" />
        : username.charAt(0).toUpperCase()}
    </div>
  );
}

import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { User } from "@/types/user";
import { useTranslation } from "react-i18next";
import { BadgeCheck } from "lucide-react";

export default function ProfileCard({ user }: { user: User }) {
  const { t } = useTranslation();

  const firstName = user.firstName || "";
  const lastName = user.lastName || "";
  const fullName =
    [firstName, lastName].filter(Boolean).join(" ") || user.name || user.username;
  const initials =
    `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() ||
    user.username.charAt(0).toUpperCase();

  const joinDate = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;

  return (
    <section className="px-6 py-5">
      <div className="flex items-start gap-3.5">
        <Avatar className="h-12 w-12 shrink-0 border border-border/60 bg-muted">
          {user.profilePictureUrl && (
            <AvatarImage
              src={user.profilePictureUrl}
              alt={fullName}
              className="object-cover"
            />
          )}
          <AvatarFallback className="bg-muted text-muted-foreground text-sm font-semibold">
            {initials}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-base font-semibold tracking-tight text-foreground truncate">
              {fullName}
            </h3>
            {user.verified && (
              <span title="Verified Account">
                <BadgeCheck className="h-4 w-4 text-primary shrink-0" />
              </span>
            )}
            {user.isSubscribed && user.subscriptionTier && (
              <Badge
                variant="secondary"
                className="capitalize font-medium px-2 py-0 text-[11px]"
              >
                {user.subscriptionTier}
              </Badge>
            )}
            {user.isBanned && (
              <Badge
                variant="destructive"
                className="px-2 py-0 text-[11px] font-medium"
              >
                Banned
              </Badge>
            )}
            {user.isRestricted && (
              <Badge
                variant="outline"
                className="px-2 py-0 text-[11px] font-medium text-muted-foreground"
              >
                Restricted
              </Badge>
            )}
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            <span className="font-mono">@{user.username}</span>
            {joinDate && (
              <>
                <span aria-hidden="true">·</span>
                <span>Joined {joinDate}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {user.bio && (
        <p className="mt-3 text-xs text-muted-foreground leading-relaxed">
          {user.bio}
        </p>
      )}

      <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span>
          <span className="font-medium text-foreground tabular-nums">
            {(user.followerCount || 0).toLocaleString()}
          </span>{" "}
          {t("label.followers")}
        </span>
        <span>
          <span className="font-medium text-foreground tabular-nums">
            {(user.followingCount || 0).toLocaleString()}
          </span>{" "}
          {t("label.following")}
        </span>
        <span>
          <span className="font-medium text-foreground tabular-nums">
            {(user.credits || 0).toLocaleString()}
          </span>{" "}
          {t("label.credits")}
        </span>
      </div>
    </section>
  );
}

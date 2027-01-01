"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initialsOf } from "@/lib/initials";
import { cn } from "@/lib/utils";

type ShopAvatarProps = {
  name: string;
  logoUrl?: string | null;
  size?: "sm" | "default" | "lg";
  className?: string;
};

/** 1:1 round shop mark that falls back to warm initials when the logo is missing or broken. */
function ShopAvatar({ name, logoUrl, size = "default", className }: ShopAvatarProps) {
  return (
    <Avatar size={size} className={cn("bg-secondary", className)}>
      {logoUrl && <AvatarImage src={logoUrl} alt={`${name} logo`} />}
      <AvatarFallback className="bg-secondary font-medium text-secondary-foreground">
        {initialsOf(name)}
      </AvatarFallback>
    </Avatar>
  );
}

export { ShopAvatar };

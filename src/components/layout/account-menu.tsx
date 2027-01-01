"use client";

import { LogOutIcon, MailOpenIcon, UserRoundIcon } from "lucide-react";
import Link from "next/link";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/features/account/actions/sign-out";
import { initialsOf } from "@/lib/initials";

type AccountMenuProps = {
  name: string;
  email: string;
  invitationCount: number;
};

function AccountMenu({ name, email, invitationCount }: AccountMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="lg"
            aria-label={`Account menu for ${name}`}
            className="relative gap-2 px-1.5 sm:px-2"
          />
        }
      >
        <Avatar size="sm" className="size-7 bg-secondary">
          <AvatarFallback className="bg-secondary text-xs font-medium text-secondary-foreground">
            {initialsOf(name)}
          </AvatarFallback>
        </Avatar>
        <span className="hidden max-w-28 truncate text-sm font-medium lg:inline">{name}</span>
        {invitationCount > 0 && (
          <span
            aria-hidden
            className="size-2 rounded-full bg-brand-accent md:hidden"
          />
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="space-y-0.5 py-1.5">
            <span className="block truncate text-sm font-medium text-foreground">{name}</span>
            <span className="block truncate text-xs font-normal text-muted-foreground">{email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem render={<Link href="/account" />} className="gap-2 py-2">
            <UserRoundIcon className="size-4 text-muted-foreground" aria-hidden />
            <span>Account and profile</span>
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href="/invitations" />} className="gap-2 py-2">
            <MailOpenIcon className="size-4 text-muted-foreground" aria-hidden />
            <span className="flex-1">Shop invitations</span>
            {invitationCount > 0 && (
              <Badge variant="accent" className="font-mono tabular-nums">
                {invitationCount}
              </Badge>
            )}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <form action={signOut}>
          <DropdownMenuItem
            nativeButton
            variant="destructive"
            render={<button type="submit" className="w-full cursor-pointer text-left" />}
            className="gap-2 py-2"
          >
            <LogOutIcon className="size-4" aria-hidden />
            <span>Sign out</span>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { AccountMenu };

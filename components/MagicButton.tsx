import Link from "next/link";
import { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  children: ReactNode;
  className?: string;
  href?: string;
  beforeNavigate?: () => void;
} & ButtonHTMLAttributes<HTMLButtonElement>;

export function MagicButton({
  children,
  className,
  href,
  beforeNavigate,
  ...button
}: Props) {
  const styles = cn("magic-button group", className);
  if (href) {
    return (
      <Link href={href} prefetch className={styles} onClick={beforeNavigate}>
        {children}
      </Link>
    );
  }
  return <button className={styles} {...button}>{children}</button>;
}

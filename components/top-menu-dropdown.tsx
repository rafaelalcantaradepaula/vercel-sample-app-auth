"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Children, type ReactNode, useEffect, useRef, useState } from "react";

export type TopMenuItem = {
  href: string;
  label: string;
};

function isMenuItemActive(pathname: string, href: string) {
  if (href === "/") {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function TopMenuDropdown({
  items,
  children,
}: {
  items: TopMenuItem[];
  children?: ReactNode;
}) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const actionItems = Children.toArray(children).filter(Boolean);
  const hasItems = items.length > 0;
  const hasActionItems = actionItems.length > 0;
  const hasContent = hasItems || hasActionItems;

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  return (
    <div ref={containerRef} className="toolbar-menu">
      <button
        type="button"
        onClick={() => {
          if (!hasContent) {
            return;
          }

          setIsOpen((current) => !current);
        }}
        className="toolbar-control"
        aria-expanded={hasContent ? isOpen : false}
        aria-haspopup="menu"
        disabled={!hasContent}
      >
        <span className="toolbar-control__indicator" />
        <span>Menu</span>
        <span className="toolbar-control__caret">{isOpen ? "^" : "v"}</span>
      </button>

      {isOpen && hasContent ? (
        <div className="toolbar-menu__panel" role="menu">
          {items.map((item) => {
            const isActive = isMenuItemActive(pathname, item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                className={`toolbar-menu__link ${isActive ? "toolbar-menu__link--active" : ""}`}
                role="menuitem"
              >
                <span>{item.label}</span>
                {isActive ? <span className="toolbar-menu__state">*</span> : null}
              </Link>
            );
          })}

          {hasItems && hasActionItems ? <div className="toolbar-menu__divider" /> : null}
          {hasActionItems ? actionItems : null}
        </div>
      ) : null}
    </div>
  );
}

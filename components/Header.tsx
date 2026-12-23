"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { SIGN_UP_URL } from "@/lib/rally/links";
import styles from "./Header.module.css";

type NavLink = {
  label: string;
  href: string;
  external?: boolean;
};

type NavItem = {
  label: string;
  href: string;
  external?: boolean;
  dropdown?: NavLink[];
  /** Long label: may wrap onto two lines on narrower desktops. */
  wrap?: boolean;
};

const NAV_ITEMS: NavItem[] = [
  { label: "JIE CAI “JACKY” LIANG FUNERAL", href: "/jacky-liang-funeral", wrap: true },
  {
    label: "NATIONAL JACKY LIANG DAY",
    href: "/national-rally",
    wrap: true,
    dropdown: [
      { label: "Rally Map & Posters", href: "/national-rally" },
      { label: "Photo Wall", href: "/national-rally-gallery-wall" },
      { label: "National Jacky Liang Day Sign Up", href: SIGN_UP_URL, external: true },
    ],
  },
  { label: "HOME", href: "/" },
  {
    label: "ABOUT",
    href: "/about",
    dropdown: [
      { label: "Our Team", href: "/team" },
      { label: "UCA Chapters", href: "/about#chapters-section" },
      { label: "Community Partners", href: "/about#partners-section" },
      { label: "Join UCA", href: "/join" },
    ],
  },
  { label: "VOTE", href: "/vote" },
  {
    label: "PROGRAMS",
    href: "/program",
    dropdown: [
      { label: "UCA Community Foundation", href: "https://ucacf.org", external: true },
      {
        label: "CHINESE AMERICAN CONVENTION",
        href: "https://convention.ucausa.org",
        external: true,
      },
      { label: "WAVES – Youth Mental Health Collaborative", href: "https://ucawaves.org/", external: true },
      { label: "UCA National Pickleball League", href: "/program/pickleball" },
    ],
  },
  {
    label: "INFORMATION",
    href: "/information",
    dropdown: [
      { label: "UCA Weekly", href: "/information#uca-weekly" },
      { label: "UCA News", href: "/convention/news" },
      { label: "Press Release", href: "/information#press-release" },
      { label: "Find Help & Resources", href: "/information#find-help-resources" },
      { label: "Asian American Advocacy", href: "/information#asian-american-advocacy" },
      { label: "Op-Eds by UCA Members", href: "/information#op-eds" },
      { label: "Contact Your Congress Member", href: "/information#contact-congress" },
    ],
  },
  { label: "EVENTS", href: "/events" },
  { label: "CONTACT US", href: "/contact" },
];

/** Splits a long label before its last two words, e.g. "NATIONAL JACKY" / "LIANG DAY". */
function WrappedLabel({ label }: { label: string }) {
  const words = label.split(" ");
  return (
    <>
      <span>{words.slice(0, -2).join(" ")}</span> <span>{words.slice(-2).join(" ")}</span>
    </>
  );
}

function cx(...classes: Array<string | false | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdowns, setOpenDropdowns] = useState<Set<string>>(new Set());

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > window.innerHeight * 0.3);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const toggleDropdown = (label: string) => {
    setOpenDropdowns((prev) => {
      const next = new Set(prev);
      if (next.has(label)) {
        next.delete(label);
      } else {
        next.add(label);
      }
      return next;
    });
  };

  return (
    <header className={cx(styles.siteHeader, scrolled && styles.scrolled)}>
      <div className={styles.headerLeft}>
        <Link href="/" className={styles.logoLink}>
          <img
            src="https://storage.googleapis.com/objects.ucausa.org/logo/logo.png"
            alt="United Chinese Americans Logo"
            className={styles.logoImg}
          />
        </Link>
      </div>
      <div className={cx(styles.headerCenter, mobileOpen && styles.active)}>
        <nav className={styles.mainNav}>
          {NAV_ITEMS.map((item) =>
            item.dropdown ? (
              <div
                key={item.label}
                className={cx(styles.dropdown, openDropdowns.has(item.label) && styles.active)}
              >
                <Link href={item.href} className={cx(item.wrap && styles.navWrap)}>
                  {item.wrap ? <WrappedLabel label={item.label} /> : item.label}
                </Link>
                <span
                  className={styles.dropdownToggle}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleDropdown(item.label);
                  }}
                >
                  ▶
                </span>
                <div className={styles.dropdownContent}>
                  {item.dropdown.map((link) =>
                    link.external ? (
                      <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer">
                        {link.label}
                      </a>
                    ) : (
                      <Link key={link.label} href={link.href}>
                        {link.label}
                      </Link>
                    )
                  )}
                </div>
              </div>
            ) : item.external ? (
              <a key={item.label} href={item.href} target="_blank" rel="noopener noreferrer">
                {item.label}
              </a>
            ) : (
              <Link key={item.label} href={item.href} className={cx(item.wrap && styles.navWrap)}>
                {item.wrap ? <WrappedLabel label={item.label} /> : item.label}
              </Link>
            )
          )}
        </nav>
      </div>
      <div className={styles.headerRight}>
        <Link href="/join" className={styles.joinBtn}>
          JOIN US
        </Link>
        <a
          href="https://www.zeffy.com/en-US/donation-form/donate-to-change-lives-8081"
          target="_blank"
          rel="noopener noreferrer"
          className={styles.donateBtn}
        >
          DONATE TODAY
        </a>
      </div>
      <div
        className={cx(styles.hamburger, mobileOpen && styles.active)}
        onClick={() => setMobileOpen((open) => !open)}
      >
        <span className={styles.bar} />
        <span className={styles.bar} />
        <span className={styles.bar} />
      </div>
    </header>
  );
}

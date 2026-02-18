import Link from "next/link";
import { Github, Linkedin, Twitter } from "lucide-react";

interface FooterProps {
  compact?: boolean;
}

const footerSections = [
  {
    title: "Product",
    links: ["Features", "Pricing", "Integrations", "Updates"],
  },
  {
    title: "Company",
    links: ["About", "Careers", "Contact", "Blog"],
  },
  {
    title: "Resources",
    links: ["Docs", "API", "Support", "Community"],
  },
] as const;

const socialLinks = [
  {
    name: "GitHub",
    href: "https://github.com/pratikdas018",
    icon: Github,
  },
  {
    name: "LinkedIn",
    href: "https://www.linkedin.com/in/pratik018/",
    icon: Linkedin,
  },
  {
    name: "Twitter",
    href: "https://twitter.com/",
    icon: Twitter,
  },
] as const;

// Modern SaaS footer for NeuroChat.
export default function Footer({ compact = false }: FooterProps) {
  if (compact) {
    return (
      <footer className="relative mt-2 overflow-hidden rounded-b-3xl border-t border-slate-700/60 bg-slate-950/70 px-4 py-3 backdrop-blur">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent" />
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-1 text-center text-[10px] text-slate-400 sm:flex-row sm:gap-3 sm:text-left sm:text-[11px]">
          <span>Copyright 2026 NeuroChat AI</span>
          <span className="mono uppercase tracking-[0.12em] text-slate-500 sm:tracking-[0.14em]">
            Crafted with Intelligence by Pratik Das
          </span>
        </div>
      </footer>
    );
  }

  return (
    <footer className="relative mt-8 overflow-hidden border-t border-slate-700/60 bg-slate-950/70 px-6 py-10 backdrop-blur">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/80 to-transparent" />

      <div className="mx-auto grid w-full max-w-6xl gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 className="text-2xl font-semibold text-white">NeuroChat</h2>
          <p className="mt-3 max-w-sm text-sm text-slate-300">
            Smarter AI Conversations for the Future
          </p>
        </div>

        <div className="grid gap-8 sm:grid-cols-3 lg:col-span-5">
          {footerSections.map((section) => (
            <div key={section.title}>
              <h3 className="mono text-xs uppercase tracking-[0.16em] text-cyan-300">
                {section.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {section.links.map((label) => (
                  <li key={label}>
                    <Link
                      href="#"
                      className="text-sm text-slate-300 transition duration-200 hover:translate-x-1 hover:text-cyan-200"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="lg:col-span-3">
          <h3 className="mono text-xs uppercase tracking-[0.16em] text-cyan-300">
            Connect
          </h3>
          <div className="mt-4 flex items-center gap-3">
            {socialLinks.map((social) => {
              const Icon = social.icon;

              return (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={social.name}
                  className="group rounded-xl border border-slate-700/70 bg-slate-900/60 p-2.5 text-slate-300 transition duration-200 hover:-translate-y-0.5 hover:border-cyan-300/70 hover:text-cyan-200"
                >
                  <Icon className="h-4 w-4" />
                </a>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mx-auto mt-8 w-full max-w-6xl border-t border-slate-700/60 pt-5">
        <div className="flex flex-col items-center justify-between gap-2 text-center text-xs text-slate-400 sm:flex-row sm:text-left">
          <p>Copyright 2026 NeuroChat AI</p>
          <p className="mono uppercase tracking-[0.14em] text-slate-500">
            Crafted with Intelligence by Pratik Das
          </p>
        </div>
      </div>
    </footer>
  );
}

import { FolderSearch, ShieldCheck, Users } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/HeaderControls';
import { GoogleSignInButton } from './GoogleSignInButton';
import type { AuthResponse } from './authApi';

interface SignInScreenProps {
  onSignedIn: (auth: AuthResponse) => void;
}

const features = [
  { icon: ShieldCheck, title: 'Secure by design', description: 'Google sign-in and strict per-organization isolation.' },
  { icon: FolderSearch, title: 'Findable in seconds', description: 'Nested folders, instant search, and version history.' },
  { icon: Users, title: 'Built for teams', description: 'Viewer and Editor sharing, with a full activity trail.' },
];

export function SignInScreen({ onSignedIn }: SignInScreenProps) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden flex-col justify-between border-r border-border bg-sidebar p-12 lg:flex">
        <div className="accent-rule absolute inset-x-0 top-0" />
        <div className="flex items-center gap-3">
          <Logo className="size-10" />
          <span lang="ne" className="font-nepali text-2xl font-bold">संचय</span>
        </div>
        <div>
          <h2 lang="ne" className="font-nepali text-4xl font-bold leading-snug">
            तपाईंको संस्थाका कागजातहरू, <span className="text-primary">एकै ठाउँमा।</span>
          </h2>
          <p className="mt-4 max-w-md text-base text-muted-foreground">
            Store, share and track every document with your team: secure, searchable and always in order.
          </p>
          <ul className="mt-10 space-y-5">
            {features.map((feature) => (
              <li key={feature.title} className="flex items-start gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <feature.icon className="size-5" />
                </span>
                <div>
                  <div className="text-sm font-medium">{feature.title}</div>
                  <div className="text-sm text-muted-foreground">{feature.description}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-muted-foreground">© 2026 संचय · Built as an internship project</p>
      </aside>

      <main className="relative flex items-center justify-center px-5 py-10">
        <div className="absolute right-4 top-4"><ThemeToggle /></div>
        <div className="w-full max-w-sm animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <div className="accent-rule" />
            <div className="p-8 text-center">
              <Logo className="mx-auto mb-4 size-14" />
              <h1 lang="ne" className="font-nepali text-3xl font-bold">संचय</h1>
              <p className="mt-2 text-sm text-muted-foreground">Secure document management for your organization.</p>
              <div className="mt-8"><GoogleSignInButton onSignedIn={onSignedIn} /></div>
              <p className="mt-4 text-xs text-muted-foreground">Sign in with your Google account to continue.</p>
            </div>
          </div>
          <ul className="mt-8 grid gap-4 sm:grid-cols-3 lg:hidden">
            {features.map((feature) => (
              <li key={feature.title} className="text-center">
                <feature.icon className="mx-auto mb-2 size-5 text-primary" />
                <div className="text-xs font-medium">{feature.title}</div>
                <div className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{feature.description}</div>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  );
}
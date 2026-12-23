"use client";

import { useState, type FormEvent } from "react";
import { Check, ShieldCheck } from "lucide-react";
import { DEMO_CLINIC_PROFILE, type AccessPermission } from "@/data/demo-data";
import { SuriixLogo } from "@/components/brand/suriix-logo";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyNotice } from "@/components/ui/empty-notice";
import { useApp } from "@/providers/app-providers";

const ALL_PERMISSIONS: AccessPermission[] = [
  "appointments",
  "patients",
  "billing",
  "reports",
  "settings",
];

export function SettingsView() {
  const { locale, dict } = useApp();

  const [name, setName] = useState(DEMO_CLINIC_PROFILE.name[locale]);
  const [specialty, setSpecialty] = useState(DEMO_CLINIC_PROFILE.specialty[locale]);
  const [address, setAddress] = useState(DEMO_CLINIC_PROFILE.address[locale]);
  const [phone, setPhone] = useState(DEMO_CLINIC_PROFILE.phone);
  const [email, setEmail] = useState(DEMO_CLINIC_PROFILE.email);
  const [workingDays, setWorkingDays] = useState(DEMO_CLINIC_PROFILE.workingDays[locale]);
  const [workingHours, setWorkingHours] = useState(DEMO_CLINIC_PROFILE.workingHours);
  const [savedNotice, setSavedNotice] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavedNotice(true);
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={dict.settings.title}
        subtitle={dict.settings.subtitle}
        badge={dict.brand.demoTag}
      />

      <EmptyNotice
        title={dict.brand.phaseTag}
        description={dict.settings.phaseNotice}
      />

      {savedNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-accent-border bg-accent-soft/60 px-4 py-2.5 text-xs text-ink"
        >
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 text-accent-ink" strokeWidth={1.6} />
            <span>{dict.settings.savedNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setSavedNotice(false)}
            className="font-medium text-accent-ink hover:underline"
          >
            {dict.topbar.markAllRead}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 sm:p-6 xl:col-span-2"
        >
          <div className="flex flex-col gap-1 border-b border-line pb-4">
            <h2 className="text-base font-medium text-ink">
              {dict.settings.profileCardTitle}
            </h2>
            <p className="text-xs text-ink-muted">
              {dict.settings.profileCardSubtitle}
            </p>
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-line bg-surface-raised/50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-ink">{dict.settings.logoLabel}</span>
              <span className="text-[11px] text-ink-muted">{dict.settings.logoHint}</span>
            </div>
            <SuriixLogo />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {dict.settings.fields.name}
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setSavedNotice(false);
                }}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {dict.settings.fields.specialty}
              </span>
              <input
                type="text"
                value={specialty}
                onChange={(e) => {
                  setSpecialty(e.target.value);
                  setSavedNotice(false);
                }}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-ink-secondary">
                {dict.settings.fields.address}
              </span>
              <input
                type="text"
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  setSavedNotice(false);
                }}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {dict.settings.fields.phone}
              </span>
              <input
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setSavedNotice(false);
                }}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end font-mono text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {dict.settings.fields.email}
              </span>
              <input
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setSavedNotice(false);
                }}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end font-mono text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {dict.settings.fields.workingDays}
              </span>
              <input
                type="text"
                value={workingDays}
                onChange={(e) => {
                  setWorkingDays(e.target.value);
                  setSavedNotice(false);
                }}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {dict.settings.fields.workingHours}
              </span>
              <input
                type="text"
                dir="ltr"
                value={workingHours}
                onChange={(e) => {
                  setWorkingHours(e.target.value);
                  setSavedNotice(false);
                }}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end font-mono text-sm text-ink focus:border-accent-border focus:bg-surface focus:outline-none"
              />
            </label>
          </div>

          <div className="flex items-center justify-end border-t border-line pt-4">
            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-accent px-5 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
            >
              {dict.settings.saveButton}
            </button>
          </div>
        </form>

        <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-1">
              <h2 className="text-base font-medium text-ink">
                {dict.settings.accessCardTitle}
              </h2>
              <p className="text-xs leading-relaxed text-ink-muted">
                {dict.settings.accessCardSubtitle}
              </p>
            </div>
            <ShieldCheck className="h-[18px] w-[18px] shrink-0 text-accent-ink" strokeWidth={1.5} />
          </div>

          <div className="flex flex-col gap-2.5">
            {ALL_PERMISSIONS.map((perm) => (
              <div
                key={perm}
                className="flex items-center justify-between rounded-xl border border-line bg-surface-raised/50 px-3.5 py-2.5 text-sm text-ink"
              >
                <span>{dict.permissions[perm]}</span>
                <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
              </div>
            ))}
          </div>

          <p className="mt-auto border-t border-line pt-3 font-mono text-[11px] text-ink-muted">
            <bdi dir="ltr">{DEMO_CLINIC_PROFILE.clinicId}</bdi>
          </p>
        </section>
      </div>
    </div>
  );
}

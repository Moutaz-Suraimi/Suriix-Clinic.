"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  UserPlus,
  ShieldCheck,
  KeyRound,
  History,
  Power,
  X,
  AlertCircle,
  CheckCircle2,
  Pencil,
} from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge, type BadgeTone } from "@/components/ui/status-badge";
import { useApp } from "@/providers/app-providers";

type StaffRole = "DOCTOR" | "RECEPTIONIST" | "STAFF";

interface StaffMember {
  id: string;
  username: string;
  email: string | null;
  fullName: string;
  role: "CLINIC_OWNER" | StaffRole;
  permissions: string[];
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

interface UsageSummary {
  totalUsers: number;
  doctorsCount: number;
  staffCount: number;
  limits: {
    maxDoctors: number;
    maxStaff: number;
    maxUsers: number;
    maxBranches: number;
  };
  planCode: string;
  planNameAr: string;
  planNameEn: string;
}

interface ActivityEntry {
  id: string;
  action: string;
  entityType: string;
  metadata: unknown;
  createdAt: string;
}

const PERMISSION_GROUPS: Array<{
  id: string;
  titleAr: string;
  titleEn: string;
  items: Array<{ key: string; labelAr: string; labelEn: string; doctorOnly?: boolean }>;
}> = [
  {
    id: "patients",
    titleAr: "المرضى",
    titleEn: "Patients",
    items: [
      { key: "patients.read", labelAr: "عرض المرضى", labelEn: "View patients" },
      { key: "patients.create", labelAr: "إضافة مريض", labelEn: "Add patient" },
      { key: "patients.update", labelAr: "تعديل بيانات المريض", labelEn: "Edit patient" },
      { key: "patients.archive", labelAr: "أرشفة المريض", labelEn: "Archive patient" },
    ],
  },
  {
    id: "appointments",
    titleAr: "المواعيد",
    titleEn: "Appointments",
    items: [
      { key: "appointments.read", labelAr: "عرض المواعيد", labelEn: "View appointments" },
      { key: "appointments.create", labelAr: "إنشاء موعد", labelEn: "Create appointment" },
      { key: "appointments.update", labelAr: "تعديل موعد", labelEn: "Update appointment" },
      { key: "appointments.cancel", labelAr: "إلغاء موعد", labelEn: "Cancel appointment" },
    ],
  },
  {
    id: "queue",
    titleAr: "طابور الانتظار",
    titleEn: "Waiting Queue",
    items: [
      { key: "queue.read", labelAr: "عرض الطابور", labelEn: "View queue" },
      { key: "queue.add", labelAr: "إضافة مريض للطابور", labelEn: "Add to queue" },
      { key: "queue.update", labelAr: "تعديل حالة الانتظار", labelEn: "Update status" },
      { key: "queue.checkin", labelAr: "تسجيل وصول المريض", labelEn: "Check in patient" },
      { key: "queue.call", labelAr: "استدعاء المرضى", labelEn: "Call patients" },
    ],
  },
  {
    id: "finance",
    titleAr: "المالية",
    titleEn: "Finance",
    items: [
      { key: "billing.invoices.read", labelAr: "عرض الفواتير", labelEn: "View invoices" },
      { key: "billing.invoices.create", labelAr: "إنشاء فاتورة", labelEn: "Create invoice" },
      { key: "billing.payments.read", labelAr: "عرض المدفوعات", labelEn: "View payments" },
      { key: "billing.payments.create", labelAr: "تسجيل دفعة", labelEn: "Record payment" },
      { key: "billing.reports.read", labelAr: "التقارير المالية", labelEn: "Financial reports" },
    ],
  },
  {
    id: "medical",
    titleAr: "السجلات الطبية (للأطباء فقط)",
    titleEn: "Medical Records (Doctors only)",
    items: [
      { key: "medical_records.read", labelAr: "عرض الملفات الطبية", labelEn: "View medical files", doctorOnly: true },
      { key: "medical_records.visits.read", labelAr: "عرض الزيارات والتشخيصات", labelEn: "View visits", doctorOnly: true },
      { key: "medical_records.write", labelAr: "إنشاء زيارة طبية", labelEn: "Create visit", doctorOnly: true },
      { key: "prescriptions.create", labelAr: "كتابة وصفة طبية", labelEn: "Write prescription", doctorOnly: true },
      { key: "prescriptions.approve", labelAr: "اعتماد وصفة طبية", labelEn: "Approve prescription", doctorOnly: true },
    ],
  },
  {
    id: "reports",
    titleAr: "التقارير",
    titleEn: "Reports",
    items: [
      { key: "reports.read", labelAr: "عرض تقارير العيادة", labelEn: "View clinic reports" },
    ],
  },
];

const ROLE_DEFAULTS: Record<StaffRole, string[]> = {
  DOCTOR: [
    "patients.read",
    "patients.create",
    "patients.update",
    "appointments.read",
    "appointments.update",
    "queue.read",
    "queue.call",
    "medical_records.read",
    "medical_records.visits.read",
    "medical_records.write",
    "prescriptions.create",
    "prescriptions.approve",
    "reports.read",
  ],
  RECEPTIONIST: [
    "patients.read",
    "patients.create",
    "patients.update",
    "appointments.read",
    "appointments.create",
    "appointments.update",
    "appointments.cancel",
    "queue.read",
    "queue.add",
    "queue.update",
    "queue.checkin",
    "billing.invoices.read",
    "billing.invoices.create",
    "billing.payments.read",
    "billing.payments.create",
  ],
  STAFF: ["patients.read", "appointments.read", "queue.read"],
};

const roleTone: Record<StaffMember["role"], BadgeTone> = {
  CLINIC_OWNER: "info",
  DOCTOR: "positive",
  RECEPTIONIST: "warning",
  STAFF: "neutral",
};

export function StaffManagementView() {
  const { locale } = useApp();
  const isAr = locale === "ar";

  const [users, setUsers] = useState<StaffMember[]>([]);
  const [usage, setUsage] = useState<UsageSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<StaffRole>("RECEPTIONIST");
  const [selectedPerms, setSelectedPerms] = useState<string[]>(ROLE_DEFAULTS.RECEPTIONIST);
  const [submitting, setSubmitting] = useState(false);

  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [editPerms, setEditPerms] = useState<string[]>([]);
  const [editRole, setEditRole] = useState<StaffRole>("RECEPTIONIST");

  const [resetTarget, setResetTarget] = useState<StaffMember | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const [activityTarget, setActivityTarget] = useState<StaffMember | null>(null);
  const [activityLogs, setActivityLogs] = useState<ActivityEntry[]>([]);

  const roleLabel = (r: StaffMember["role"]) => {
    if (r === "CLINIC_OWNER") return isAr ? "مالك العيادة" : "Clinic Owner";
    if (r === "DOCTOR") return isAr ? "طبيب" : "Doctor";
    if (r === "RECEPTIONIST") return isAr ? "موظف استقبال" : "Receptionist";
    return isAr ? "موظف" : "Staff";
  };

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/clinic/users");
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setBanner({
          type: "err",
          text:
            err.error === "FORBIDDEN"
              ? isAr
                ? "إدارة الموظفين والصلاحيات متاحة لمالك العيادة فقط."
                : "Staff management is restricted to the clinic owner."
              : isAr
                ? "تعذّر تحميل قائمة الموظفين. تأكد من تسجيل الدخول بحساب مالك العيادة."
                : "Unable to load staff list. Sign in as clinic owner.",
        });
        setLoading(false);
        return;
      }
      const data = (await res.json()) as { users: StaffMember[]; usage: UsageSummary };
      setUsers(data.users);
      setUsage(data.usage);
    } catch {
      setBanner({
        type: "err",
        text: isAr ? "تعذّر الاتصال بالخادم." : "Unable to reach the server.",
      });
    } finally {
      setLoading(false);
    }
  }, [isAr]);

  useEffect(() => {
    let active = true;
    fetch("/api/clinic/users")
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          const err = (await res.json().catch(() => ({}))) as { error?: string };
          setBanner({
            type: "err",
            text:
              err.error === "FORBIDDEN"
                ? isAr
                  ? "إدارة الموظفين والصلاحيات متاحة لمالك العيادة فقط."
                  : "Staff management is restricted to the clinic owner."
                : isAr
                  ? "تعذّر تحميل قائمة الموظفين. تأكد من تسجيل الدخول بحساب مالك العيادة."
                  : "Unable to load staff list. Sign in as clinic owner.",
          });
          setLoading(false);
          return;
        }
        const data = (await res.json()) as { users: StaffMember[]; usage: UsageSummary };
        if (!active) return;
        setUsers(data.users);
        setUsage(data.usage);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setBanner({
          type: "err",
          text: isAr ? "تعذّر الاتصال بالخادم." : "Unable to reach the server.",
        });
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAr]);

  function togglePermission(list: string[], key: string, setter: (v: string[]) => void) {
    if (list.includes(key)) {
      setter(list.filter((item) => item !== key));
    } else {
      setter([...list, key]);
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setBanner(null);

    try {
      const res = await fetch("/api/clinic/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          username,
          email: email.trim() || undefined,
          password,
          role,
          permissions: selectedPerms,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        setBanner({
          type: "err",
          text:
            data.message ||
            (isAr ? "تعذّر إنشاء الحساب." : "Failed to create account."),
        });
        return;
      }

      setBanner({
        type: "ok",
        text: isAr ? "تم إنشاء حساب الموظف بنجاح." : "Staff account created.",
      });
      setShowCreate(false);
      setFullName("");
      setUsername("");
      setEmail("");
      setPassword("");
      setRole("RECEPTIONIST");
      setSelectedPerms(ROLE_DEFAULTS.RECEPTIONIST);
      await loadUsers();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveEdit() {
    if (!editing) return;
    setBanner(null);
    const res = await fetch(`/api/clinic/users/${editing.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role: editing.role === "CLINIC_OWNER" ? undefined : editRole,
        permissions: editPerms,
      }),
    });
    if (!res.ok) {
      setBanner({
        type: "err",
        text: isAr ? "تعذّر تحديث الصلاحيات." : "Failed to update permissions.",
      });
      return;
    }
    setBanner({
      type: "ok",
      text: isAr ? "تم تحديث الصلاحيات بنجاح." : "Permissions updated.",
    });
    setEditing(null);
    await loadUsers();
  }

  async function handleToggleActive(member: StaffMember) {
    setBanner(null);
    const res = await fetch(`/api/clinic/users/${member.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !member.isActive }),
    });
    const data = (await res.json().catch(() => ({}))) as { message?: string };
    if (!res.ok) {
      setBanner({
        type: "err",
        text:
          data.message ||
          (isAr ? "تعذّر تغيير حالة الحساب." : "Failed to change status."),
      });
      return;
    }
    setBanner({
      type: "ok",
      text: member.isActive
        ? isAr
          ? "تم تعطيل الحساب وإبطال جلساته النشطة."
          : "Account disabled and active sessions revoked."
        : isAr
          ? "تم إعادة تفعيل الحساب بنجاح."
          : "Account reactivated.",
    });
    await loadUsers();
  }

  async function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!resetTarget) return;
    setBanner(null);
    const res = await fetch(`/api/clinic/users/${resetTarget.id}/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newPassword }),
    });
    if (!res.ok) {
      setBanner({
        type: "err",
        text: isAr
          ? "كلمة المرور يجب أن تكون 8 أحرف على الأقل."
          : "Password must be at least 8 characters.",
      });
      return;
    }
    setBanner({
      type: "ok",
      text: isAr
        ? "تم تعيين كلمة المرور الجديدة وإبطال جميع جلسات الموظف السابقة."
        : "Password reset and all previous sessions revoked.",
    });
    setNewPassword("");
    setResetTarget(null);
  }

  async function handleOpenActivity(member: StaffMember) {
    setActivityTarget(member);
    setActivityLogs([]);
    const res = await fetch(`/api/clinic/users/${member.id}/activity`);
    if (res.ok) {
      const data = (await res.json()) as { logs: ActivityEntry[] };
      setActivityLogs(data.logs);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={isAr ? "إدارة الموظفين والصلاحيات" : "Staff & Permissions"}
        subtitle={
          isAr
            ? "أنشئ حساباً مستقلاً لكل موظف وطبيب وتحكم في صلاحياته ضمن حدود باقة عيادتك"
            : "Create independent staff accounts and manage granular permissions within your plan limits"
        }
        actions={
          <button
            type="button"
            onClick={() => setShowCreate((prev) => !prev)}
            className="inline-flex h-9 items-center gap-2 rounded-xl bg-accent px-4 text-xs font-medium text-white hover:bg-accent-hover"
          >
            {showCreate ? <X className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            <span>{isAr ? "إضافة موظف" : "Add staff"}</span>
          </button>
        }
      />

      {banner && (
        <div
          role={banner.type === "err" ? "alert" : "status"}
          className={
            banner.type === "err"
              ? "flex items-center gap-2 rounded-xl border border-[var(--danger-text)]/30 bg-[var(--danger-bg)] px-4 py-3 text-xs text-[var(--danger-text)]"
              : "flex items-center gap-2 rounded-xl border border-accent-border bg-accent-soft px-4 py-3 text-xs text-ink"
          }
        >
          {banner.type === "err" ? (
            <AlertCircle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-ink" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {usage && (
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-line bg-surface p-4">
            <span className="text-xs text-ink-muted">{isAr ? "الباقة النشطة" : "Active plan"}</span>
            <p className="mt-1 text-sm font-medium text-accent-ink">
              {isAr ? usage.planNameAr : usage.planNameEn}
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4">
            <span className="text-xs text-ink-muted">{isAr ? "المستخدمون النشطون" : "Active users"}</span>
            <p className="mt-1 font-mono text-lg font-medium text-ink tabular-nums">
              {usage.totalUsers} / {usage.limits.maxUsers}
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4">
            <span className="text-xs text-ink-muted">{isAr ? "الأطباء" : "Doctors"}</span>
            <p className="mt-1 font-mono text-lg font-medium text-ink tabular-nums">
              {usage.doctorsCount} / {usage.limits.maxDoctors}
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-4">
            <span className="text-xs text-ink-muted">{isAr ? "الاستقبال والموظفون" : "Reception & staff"}</span>
            <p className="mt-1 font-mono text-lg font-medium text-ink tabular-nums">
              {usage.staffCount} / {usage.limits.maxStaff}
            </p>
          </div>
        </section>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 sm:p-6"
        >
          <h2 className="text-base font-medium text-ink">
            {isAr ? "إضافة موظف أو طبيب جديد" : "Add new staff member or doctor"}
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {isAr ? "الاسم الكامل" : "Full name"}
              </span>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {isAr ? "اسم المستخدم" : "Username"}
              </span>
              <input
                required
                dir="ltr"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end font-mono text-sm text-ink"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {isAr ? "البريد الإلكتروني (اختياري)" : "Email (optional)"}
              </span>
              <input
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end font-mono text-sm text-ink"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {isAr ? "كلمة المرور الأولية" : "Initial password"}
              </span>
              <input
                type="password"
                dir="ltr"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-end text-sm text-ink"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-secondary">
                {isAr ? "الدور الوظيفي" : "Role"}
              </span>
              <select
                value={role}
                onChange={(e) => {
                  const next = e.target.value as StaffRole;
                  setRole(next);
                  setSelectedPerms(ROLE_DEFAULTS[next]);
                }}
                className="h-10 rounded-xl border border-line bg-surface-raised/60 px-3 text-sm text-ink"
              >
                <option value="RECEPTIONIST">{isAr ? "موظف استقبال" : "Receptionist"}</option>
                <option value="DOCTOR">{isAr ? "طبيب" : "Doctor"}</option>
                <option value="STAFF">{isAr ? "موظف" : "Staff"}</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {PERMISSION_GROUPS.map((group) => (
              <div
                key={group.id}
                className="flex flex-col gap-2 rounded-xl border border-line bg-surface-raised/40 p-3.5"
              >
                <span className="text-xs font-medium text-ink">
                  {isAr ? group.titleAr : group.titleEn}
                </span>
                {group.items.map((perm) => {
                  const disabled = Boolean(perm.doctorOnly && role !== "DOCTOR");
                  return (
                    <label
                      key={perm.key}
                      className={`flex items-center gap-2 text-xs ${disabled ? "opacity-40" : "text-ink-secondary"}`}
                    >
                      <input
                        type="checkbox"
                        disabled={disabled}
                        checked={selectedPerms.includes(perm.key)}
                        onChange={() =>
                          togglePermission(selectedPerms, perm.key, setSelectedPerms)
                        }
                        className="accent-accent"
                      />
                      <span>{isAr ? perm.labelAr : perm.labelEn}</span>
                    </label>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="flex justify-end border-t border-line pt-4">
            <button
              type="submit"
              disabled={submitting}
              className="h-10 rounded-xl bg-accent px-5 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-60"
            >
              {submitting
                ? isAr
                  ? "جاري الإنشاء..."
                  : "Creating..."
                : isAr
                  ? "إنشاء الحساب"
                  : "Create account"}
            </button>
          </div>
        </form>
      )}

      <section className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-raised/60">
                <th className="px-4 py-3 text-start text-xs font-medium text-ink-secondary">
                  {isAr ? "الموظف" : "Employee"}
                </th>
                <th className="px-4 py-3 text-start text-xs font-medium text-ink-secondary">
                  {isAr ? "الدور" : "Role"}
                </th>
                <th className="px-4 py-3 text-start text-xs font-medium text-ink-secondary">
                  {isAr ? "الصلاحيات" : "Permissions"}
                </th>
                <th className="px-4 py-3 text-start text-xs font-medium text-ink-secondary">
                  {isAr ? "آخر دخول" : "Last login"}
                </th>
                <th className="px-4 py-3 text-start text-xs font-medium text-ink-secondary">
                  {isAr ? "الحالة" : "Status"}
                </th>
                <th className="px-4 py-3 text-end text-xs font-medium text-ink-secondary">
                  {isAr ? "إجراءات" : "Actions"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-ink-muted">
                    {isAr ? "جاري التحميل..." : "Loading..."}
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-ink-muted">
                    {isAr ? "لا توجد حسابات موظفين بعد." : "No staff accounts yet."}
                  </td>
                </tr>
              ) : (
                users.map((member) => (
                  <tr key={member.id} className="hover:bg-surface-raised/40">
                    <td className="px-4 py-3">
                      <div className="flex flex-col leading-tight">
                        <span className="font-medium text-ink">{member.fullName}</span>
                        <span className="font-mono text-[11px] text-ink-muted">
                          <bdi dir="ltr">{member.username}</bdi>
                          {member.email ? ` · ${member.email}` : ""}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge label={roleLabel(member.role)} tone={roleTone[member.role]} />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-secondary tabular-nums">
                      {member.role === "CLINIC_OWNER"
                        ? isAr
                          ? "كاملة"
                          : "Full"
                        : member.permissions.length}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-muted">
                      {member.lastLoginAt
                        ? member.lastLoginAt.slice(0, 16).replace("T", " ")
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={
                          member.isActive
                            ? isAr
                              ? "نشط"
                              : "Active"
                            : isAr
                              ? "معطل"
                              : "Disabled"
                        }
                        tone={member.isActive ? "positive" : "danger"}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {member.role !== "CLINIC_OWNER" && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(member);
                                setEditRole(member.role as StaffRole);
                                setEditPerms(member.permissions);
                              }}
                              title={isAr ? "تعديل الصلاحيات" : "Edit permissions"}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-raised text-ink-secondary hover:text-accent-ink"
                            >
                              <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setResetTarget(member)}
                              title={isAr ? "إعادة تعيين كلمة المرور" : "Reset password"}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-raised text-ink-secondary hover:text-ink"
                            >
                              <KeyRound className="h-3.5 w-3.5" strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleActive(member)}
                              title={member.isActive ? (isAr ? "تعطيل" : "Disable") : isAr ? "تفعيل" : "Enable"}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-raised text-ink-secondary hover:text-[var(--danger-text)]"
                            >
                              <Power className="h-3.5 w-3.5" strokeWidth={1.5} />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleOpenActivity(member)}
                          title={isAr ? "سجل النشاط" : "Activity log"}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-raised text-ink-secondary hover:text-accent-ink"
                        >
                          <History className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {editing && (
        <section className="flex flex-col gap-4 rounded-2xl border border-accent-border bg-surface p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-accent-ink" />
              <h3 className="text-sm font-medium text-ink">
                {isAr ? "تعديل صلاحيات:" : "Edit permissions:"} {editing.fullName}
              </h3>
            </div>
            <button type="button" onClick={() => setEditing(null)}>
              <X className="h-4 w-4 text-ink-muted" />
            </button>
          </div>

          <label className="max-w-xs flex flex-col gap-1">
            <span className="text-xs text-ink-secondary">{isAr ? "الدور" : "Role"}</span>
            <select
              value={editRole}
              onChange={(e) => setEditRole(e.target.value as StaffRole)}
              className="h-9 rounded-xl border border-line bg-surface-raised/60 px-3 text-xs text-ink"
            >
              <option value="RECEPTIONIST">{isAr ? "موظف استقبال" : "Receptionist"}</option>
              <option value="DOCTOR">{isAr ? "طبيب" : "Doctor"}</option>
              <option value="STAFF">{isAr ? "موظف" : "Staff"}</option>
            </select>
          </label>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {PERMISSION_GROUPS.map((group) => (
              <div
                key={group.id}
                className="flex flex-col gap-2 rounded-xl border border-line bg-surface-raised/40 p-3"
              >
                <span className="text-xs font-medium text-ink">
                  {isAr ? group.titleAr : group.titleEn}
                </span>
                {group.items.map((perm) => {
                  const disabled = Boolean(perm.doctorOnly && editRole !== "DOCTOR");
                  return (
                    <label
                      key={perm.key}
                      className={`flex items-center gap-2 text-xs ${disabled ? "opacity-40" : "text-ink-secondary"}`}
                    >
                      <input
                        type="checkbox"
                        disabled={disabled}
                        checked={editPerms.includes(perm.key)}
                        onChange={() =>
                          togglePermission(editPerms, perm.key, setEditPerms)
                        }
                        className="accent-accent"
                      />
                      <span>{isAr ? perm.labelAr : perm.labelEn}</span>
                    </label>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="h-9 rounded-xl border border-line px-4 text-xs text-ink-secondary"
            >
              {isAr ? "إلغاء" : "Cancel"}
            </button>
            <button
              type="button"
              onClick={handleSaveEdit}
              className="h-9 rounded-xl bg-accent px-4 text-xs font-medium text-white hover:bg-accent-hover"
            >
              {isAr ? "حفظ التعديلات" : "Save changes"}
            </button>
          </div>
        </section>
      )}

      {resetTarget && (
        <form
          onSubmit={handleResetPassword}
          className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <span className="text-xs font-medium text-ink">
              {isAr ? "إعادة تعيين كلمة المرور لـ" : "Reset password for"} {resetTarget.fullName}
            </span>
            <input
              type="password"
              dir="ltr"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={isAr ? "كلمة المرور الجديدة (8+ أحرف)" : "New password (8+ chars)"}
              className="mt-2 h-9 w-full rounded-xl border border-line bg-surface-raised/60 px-3 text-end text-sm text-ink"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setResetTarget(null)}
              className="h-9 rounded-xl border border-line px-4 text-xs text-ink-secondary"
            >
              {isAr ? "إلغاء" : "Cancel"}
            </button>
            <button
              type="submit"
              className="h-9 rounded-xl bg-accent px-4 text-xs font-medium text-white hover:bg-accent-hover"
            >
              {isAr ? "تحديث" : "Update"}
            </button>
          </div>
        </form>
      )}

      {activityTarget && (
        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-ink">
              {isAr ? "سجل نشاط:" : "Activity log:"} {activityTarget.fullName}
            </h3>
            <button type="button" onClick={() => setActivityTarget(null)}>
              <X className="h-4 w-4 text-ink-muted" />
            </button>
          </div>
          {activityLogs.length === 0 ? (
            <p className="text-xs text-ink-muted">
              {isAr ? "لا توجد عمليات مسجلة لهذا الحساب بعد." : "No recorded events yet."}
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-line">
              {activityLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <span className="font-mono font-medium text-ink">{log.action}</span>
                  <span className="font-mono text-ink-muted">
                    {log.createdAt.slice(0, 16).replace("T", " ")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

# تقرير الفحص الشامل وجاهزية التطوير — Suriix Clinic

**مسار المشروع:** `C:\Users\ASUS\Desktop\Suriix Clinic\suriix-clinic`  
**تاريخ الفحص:** 2026-12-23  
**نوع العملية:** **Audit Only** (لم يتم تعديل أي ملف مصدر أو تنفيذ Migration أو تغيير بيانات Supabase أو متغيرات البيئة).

---

## 1. ملخص حالة المشروع

| البند | التقييم الحالي |
| --- | --- |
| **حالة البناء والتجميع** | ✅ `tsc --noEmit` ناجح، ✅ `next build` ناجح (30 مساراً)، ❌ `npm run lint` به **خطأ واحد** (`prefer-const`) |
| **حالة واجهة المستخدم (UI)** | متقدمة ومتماسكة بصرياً (عربي RTL / إنجليزي LTR، وضع داكن/فاتح، Responsive)، لكن **معظم صفحات العيادة لا تزال تعتمد على بيانات Demo ثابتة** في `src/data/demo-data.ts` |
| **حالة الـ Backend / APIs** | توجد 17 نقطة API للمصادقة، ومستخدمي العيادة، والوصفات، وطابور الانتظار، والباقات، وطلبات الاشتراك، وتكامل Suriix.com — لكن **لا توجد Middleware/Proxy ولا Server Actions** لحماية الصفحات تلقائياً |
| **حالة قاعدة البيانات (Supabase)** | ✅ متصلة (PostgreSQL 17.12)، **14 جدولاً تطبيقياً + `_prisma_migrations`**، جميعها **فارغة (`0` صفوف)** |
| **تطابق المخطط (Schema Drift)** | ⚠️ **حرج:** يوجد Migration محلي **غير مطبّق** على Supabase (`20261223030000_suriix_integration_inbox`) |
| **الجاهزية للإطلاق التجاري** | **غير جاهز بعد** — يحتاج استكمال Migration، وتطبيق Seed، وحماية الصفحات بـ Session، وربط الواجهات بالـ APIs، وبناء لوحة `/admin` والتفريق بين لوحات الباقات (`Basic` / `Professional` / `Enterprise`) |

---

## 2. البنية التقنية

| التقنية | الإصدار / الحالة الفعلية |
| --- | --- |
| **Next.js (App Router)** | `16.5.3` (Turbopack) مع `cacheComponents: true` و`partialPrefetching: true` |
| **React / React DOM** | `19.3.1` |
| **TypeScript** | `^5` (`strict: true`) |
| **Tailwind CSS** | `4.3.3` عبر `@tailwindcss/turbopack` |
| **Prisma ORM / Client** | `^6.19.3` (مُعدّ بـ `DATABASE_URL` Transaction Pooler + `DIRECT_URL` Session Pooler) |
| **PostgreSQL / Supabase** | `PostgreSQL 17.12` (مشروع مستقل معرّفه `rvaoqrzqkniranfoocfx`) |
| **المكتبات الإضافية** | `lucide-react` (`^1.95.0`), `zod` (`^4.6.7`), `qrcode` (`^1.5.4`), `tsx` (`^4.23.16`) |
| **PWA** | `src/app/manifest.ts` فقط (لا يوجد Service Worker فعلي للعمل دون إنترنت بعد) |
| **IndexedDB** | تأسيس أولي في `src/lib/storage/indexed-db.ts` (غير مربوط بمزامنة أو مسودات فعلية بعد) |
| **Server Actions (`"use server"`)** | غير موجودة |
| **Middleware / Proxy** | غير موجودة (`middleware.ts` / `proxy.ts` غائبة) |
| **نظام المصادقة** | مخصّص عبر قاعدة البيانات: كلمات مرور `crypto.scrypt` + جلسات `Session` مجزأة `SHA-256` في كوكيز `HttpOnly` (`suriix_session`) |
| **ملفات البيئة (الأسماء فقط)** | `.env`: `DATABASE_URL`, `DIRECT_URL` · `.env.local`: `DATABASE_URL`, `DIRECT_URL`, `SESSION_TTL_DAYS`, `APP_BASE_URL`, `SEED_SUPER_ADMIN_USERNAME`, `SEED_SUPER_ADMIN_EMAIL`, `SEED_SUPER_ADMIN_PASSWORD` · **مفقود:** `SURIIX_CLINIC_WEBHOOK_SECRET` / `SURIIX_WEBHOOK_SECRET` |

---

## 3. الصفحات والمسارات الموجودة فعلياً

### صفحات الواجهة (14 صفحة + manifest)
- `/` — لوحة التحكم (عرض Demo ثابت حالياً دون فحص جلسة)
- `/patients` — المرضى (Demo UI فقط)
- `/doctors` — الأطباء والفريق (Demo UI فقط)
- `/appointments` — المواعيد (Demo UI فقط)
- `/queue` — لوحة طابور الانتظار والاستقبال (Demo UI مع QR حقيقي عبر مكتبة `qrcode` وطباعة)
- `/queue/[token]` — صفحة متابعة المريض العامة (مربوطة بـ `/api/queue/public/[token]` وSSE)
- `/prescriptions` — الوصفات الطبية (Demo UI محلي مع طباعة/PDF ومشاركة WhatsApp آمنة)
- `/billing` — الفواتير (Demo UI فقط)
- `/reports` — التقارير (قوالب Demo فقط)
- `/settings` — إعدادات العيادة (معاينة محلية فقط دون حفظ في قاعدة البيانات)
- `/login` — تسجيل الدخول (مربوطة بـ `/api/auth/login`)
- `/forgot-password` — طلب استعادة كلمة المرور (مربوطة بـ `/api/auth/forgot-password`)
- `/reset-password` — تعيين كلمة مرور جديدة (مربوطة بـ `/api/auth/reset-password`)
- `/subscribe` — طلب اشتراك عام (مربوطة بـ `/api/subscription-requests`)
- `/manifest.webmanifest` — بيان PWA

### مسارات API الموجودة (17 مساراً)
- **المصادقة:** `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/change-password`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`
- **مستخدمو العيادة:** `GET, POST /api/clinic/users`, `PATCH /api/clinic/users/[id]`
- **الوصفات:** `GET, POST /api/prescriptions`, `GET, PATCH /api/prescriptions/[id]`
- **الطوابير:** `GET, POST /api/queue`, `PATCH /api/queue/[id]`, `GET /api/queue/public/[token]`, `GET /api/queue/public/[token]/stream`
- **الاشتراكات والباقات:** `GET /api/plans`, `POST /api/subscription-requests`
- **التكامل المركزي:** `POST /api/integrations/suriix/events` (موقّع HMAC-SHA256 مع حماية Replay ±5 دقائق، لكن يعتمد على Migration غير مطبّق بعد)

### الصفحات غير الموجودة بعد
- `/admin` (لوحة إدارة Suriix — Super Admin) وكل مسارات `/api/admin/*`
- لوحات مخصصة/متكيفة فعلياً حسب الباقة (`Basic` / `Professional` / `Enterprise`)

---

## 4. مصفوفة حالة الوحدات والوظائف

| الوحدة | الواجهة | Backend | Database | الاختبار | الحالة |
| --- | --- | --- | --- | --- | --- |
| **1. تسجيل الدخول والخروج** | موجودة (`/login`) | موجودة (`/api/auth/*`) | جاهزة (`User`, `Session`) | DB فقط (دون E2E فعلي مع مستخدم حقيقي) | مكتملة جزئياً (لا يوجد حماية تلقائية للصفحات ولا مستخدم Seed بعد) |
| **2. تغيير/استعادة كلمة المرور** | موجودة (`/forgot-password`, `/reset-password`) | موجودة | جاهزة (`PasswordResetToken`) | لم يُختبر إرسال البريد | مكتملة جزئياً (لا يوجد مزود بريد لإرسال الروابط) |
| **3. إنشاء العيادة** | غير موجودة في `/admin` | عبر تكامل Suriix.com فقط (يحتاج Migration غير مطبّق) | جاهزة (`Clinic`) | CRUD فقط | مكتملة جزئياً (غير متاحة لإدارة يدوية من `/admin`) |
| **4. إدارة بيانات العيادة** | معاينة محلية (`/settings`) | **غير موجود** (`/api/clinic/settings` مفقود) | جاهزة (`Clinic`) | غير مختبرة | واجهة فقط دون Backend |
| **5. إدارة المستخدمين / الصلاحيات** | Demo UI (`/doctors`) | موجودة (`/api/clinic/users/*`) | جاهزة (`User.permissions`) | CRUD + RBAC مراجعة كود | مكتملة جزئياً (الواجهة غير مربوطة بالـ API) |
| **6. إدارة الأطباء** | Demo UI (`/doctors`) | عبر `/api/clinic/users` (لا يوجد نموذج `Doctor` منفصل) | مدمجة في `User` | غير مختبرة E2E | واجهة فقط دون ربط |
| **7. إدارة المرضى** | Demo UI (`/patients`) | **غير موجود** (`/api/patients` مفقود) | جاهزة (`Patient`) | CRUD + عزل `clinicId` فقط | واجهة فقط دون Backend |
| **8. الملفات الطبية** | غير موجودة | **غير موجود** | جاهزة جزئياً (`Patient.allergies`, `Patient.notes`, `MedicalVisit`) | غير مختبرة | غير مكتملة |
| **9. الزيارات والتشخيصات** | غير موجودة | **غير موجود** (`/api/visits` مفقود) | جاهزة (`MedicalVisit`) | CRUD فقط | غير موجودة (جدول DB فقط) |
| **10. الوصفات الطبية** | Demo UI (`/prescriptions`) | موجودة (`/api/prescriptions/*`) | جاهزة (`Prescription`, `PrescriptionItem`, `PrescriptionRevision`) | CRUD فقط | مكتملة جزئياً (الواجهة غير مربوطة بالـ API) |
| **11. PDF / طباعة الوصفات** | `window.print()` مع `@media print` | لا يوجد توليد PDF خادمي | — | غير مختبر | مكتملة جزئياً (طباعة متصفح فقط) |
| **12. مشاركة الوصفات** | رابط `wa.me` آمن (دون بيانات طبية حساسة) | لا يوجد WhatsApp Business API | — | مراجعة كود فقط | مكتملة جزئياً (مشاركة يدوية آمنة) |
| **13. المواعيد** | Demo UI (`/appointments`) | **غير موجود** | **مفقود** (لا يوجد جدول `Appointment`) | غير مختبرة | واجهة فقط دون Backend أو Database |
| **14. طابور الانتظار والاستقبال** | Demo UI (`/queue`) + عامة (`/queue/[token]`) | موجودة (`/api/queue/*` + SSE) | جاهزة (`QueueEntry`) | CRUD فقط | مكتملة جزئياً (لوحة `/queue` لا تستدعي الـ API بعد) |
| **15. الفواتير** | Demo UI (`/billing`) | **غير موجود** | **مفقود** (لا يوجد جدول `Invoice`) | غير مختبرة | واجهة فقط دون Backend أو Database |
| **16. المدفوعات** | غير موجودة | **غير موجود** | **مفقود** (لا يوجد جدول `Payment`) | — | غير موجودة |
| **17. الصندوق / الخزينة** | غير موجودة | **غير موجود** | **مفقود** (لا يوجد جدول `CashRegister`) | — | غير موجودة |
| **18. المصروفات** | غير موجودة | **غير موجود** | **مفقود** (لا يوجد جدول `Expense`) | — | غير موجودة |
| **19. الخدمات والأسعار** | غير موجودة | **غير موجود** | **مفقود** (لا يوجد جدول `Service`) | — | غير موجودة |
| **20. المخزون** | غير موجودة | **غير موجود** | **مفقود** (لا يوجد جدول `Inventory`) | — | غير موجودة |
| **21. التقارير** | قوالب Demo (`/reports`) | **غير موجود** | جزئي عبر تجميع البيانات | — | واجهة فقط دون Backend |
| **22. الإشعارات** | Demo في `Topbar` | **غير موجود** | **مفقود** (لا يوجد جدول `Notification`) | — | واجهة فقط دون Backend |
| **23. الباقات وطلب الاشتراك** | موجودة (`/subscribe`) | موجودة (`/api/plans`, `/api/subscription-requests`) | جاهزة (`Plan`, `Subscription`, `SubscriptionRequest`) | CRUD فقط | مكتملة جزئياً (تحتاج Seed وموافقة من `/admin`) |
| **24. تكامل Suriix.com المركزي** | غير مطلوب | موجود (`/api/integrations/suriix/events` + `src/lib/integrations/suriix.ts`) | **غير مطبّق في Supabase** (Migration محلي معلق) | **خطأ ESLint واحد** | غير مكتملة / بها تعارض Migration |
| **25. لوحة إدارة Suriix (`/admin`)** | غير موجودة | غير موجودة | جاهزة (`AuditLog`, `Clinic`, `Subscription`, ...) | — | غير موجودة |

---

## 5. حالة قاعدة البيانات وPrisma وSupabase

### الفحص الفعلي لـ Supabase (`PostgreSQL 17.12` — `rvaoqrzqkniranfoocfx`)
- **Migrations المطبّقة في Supabase (1 فقط):**
  - `20261222231039_init_suriix_clinic` ✅ (`finished: true`, `rolled_back: false`)
- **Migrations محلية غير مطبّقة في Supabase (1):**
  - `20261223030000_suriix_integration_inbox` ❌ (**تضيف `IntegrationInboxEvent` و`IntegrationEventStatus` و`Clinic.externalCustomerId` و`Subscription.externalSubscriptionId`**)
- **الجداول الموجودة فعلياً في `public` (15 مع `_prisma_migrations`):**
  `AuditLog`, `Clinic`, `MedicalVisit`, `PasswordResetToken`, `Patient`, `Plan`, `Prescription`, `PrescriptionItem`, `PrescriptionRevision`, `QueueEntry`, `Session`, `Subscription`, `SubscriptionRequest`, `User`, `_prisma_migrations`.
- **عدد الصفوف في جميع الجداول:** **`0`** (لم يتم تشغيل `prisma/seed.ts` بعد).
- **الـ Enums الموجودة في Supabase (8):** `BillingCycle`, `ClinicStatus`, `PaymentStatus`, `PrescriptionStatus`, `QueueStatus`, `SubscriptionRequestStatus`, `SubscriptionStatus`, `UserRole`. (محلياً يوجد تاسع: `IntegrationEventStatus`).
- **الجداول المفقودة من المخطط مقارنةً بقائمة الفحص:**
  - `Appointment` (المواعيد)
  - `Invoice` (الفواتير)
  - `Payment` (المدفوعات)
  - `Expense` (المصروفات)
  - `Service` (الخدمات الطبية)
  - `Inventory` / `InventoryItem` (المخزون)
  - `CashRegister` / `CashSession` (الصندوق)
  - `ClinicMember` (مُدمج حالياً داخل `User.clinicId` — يكفي للعيادة الواحدة، ويمكن فصله فقط إذا احتاج مستخدم واحد للانتماء لأكثر من عيادة مستقبلاً)
  - `Doctor` (مُدمج حالياً داخل `User` بدور `DOCTOR` / `CLINIC_OWNER`)
  - `Notification` (الإشعارات)
- **ملاحظة:** `prisma validate` ✅ ناجح محلياً.

---

## 6. تقييم لوحات التحكم الأربع

| اللوحة | الموجود حالياً | المفقود |
| --- | --- | --- |
| **A. Suriix Clinic Admin (`/admin`)** | `AuditLog`, `Clinic`, `Plan`, `Subscription`, `SubscriptionRequest` في DB، وصلاحية `requireApiSuperAdmin()` | الواجهة كاملة `/admin`، وجميع مسارات `/api/admin/*` لإدارة العيادات والمستخدمين والاشتراكات والطلبات والمراقبة |
| **B. Basic Dashboard (عيادة صغيرة)** | واجهة Demo حالية مبسّطة لفرع واحد (Single Branch Support مطبّق) | ربطها بجلسة الدخول، تحميل بيانات العيادة الحقيقية، قراءة حدود وميزات الباقة من `Subscription.plan` |
| **C. Professional Dashboard (عيادة متوسطة)** | لا توجد نسخة متكيّفة حسب الباقة | إضافة ميزات وتقارير أوسع، إدارة الخدمات والفواتير والمحاسبة الأساسية، وإظهار وحدات إضافية فقط عند توفرها في `Plan.features` |
| **D. Enterprise Dashboard (عيادة كبيرة)** | حقل `Clinic.multiBranchEnabled` وحقل اختياري `branchId?` في عدة جداول | نظام الأقسام، الفروع المتعددة عند التفعيل، المخزون، المحاسبة المتقدمة، التقارير التفصيلية، الصلاحيات الدقيقة |

---

## 7. تقييم التصميم وتجربة المستخدم (UX)

- ✅ **العربية RTL والإنجليزية LTR:** مطبّقة بشكل جيد مع خصائص CSS منطقية (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`), `<bdi dir="ltr">` للأرقام والرموز، وخطوط `IBM Plex Sans Arabic` + `IBM Plex Sans` + `IBM Plex Mono`.
- ✅ **الوضع الداكن والفاتح:** ألوان فاخرة وهادئة (الأسود/الرمادي الداكن + البنفسجي الهادئ) دون مبالغة أو ألوان نيون.
- ✅ **التجاوب والـ Sidebar:** جيد للهاتف والكمبيوتر والتابلت مع قائمة منسدلة للجوال ووضع مطوي للحاسوب.
- ⚠️ **فجوة UX أساسية:** فتح `/` يدخل مباشرة إلى لوحة `Demo` دون توجيه لصفحة الدخول أو توضيح أي عيادة/باقة تُعرض. تم لاحقاً إضافة رابط `/login` داخل قائمة الحساب في `topbar.tsx` فقط.

---

## 8. تقييم الأمان

| المجال | الحالة | التفاصيل |
| --- | --- | --- |
| **RBAC من جهة الخادم** | ✅ قوي في الـ APIs الموجودة | `rbac.ts` يمنع `RECEPTIONIST` و`STAFF` من `medical_records.write` و`prescriptions.create/approve` حتى مع تعديل `permissions` |
| **عزل `clinicId` (Tenant Isolation)** | ✅ مطبّق في الـ APIs الموجودة | جميع استعلامات `clinic/users`, `prescriptions`, `queue` تستخدم `clinicId` من الجلسة و`assertSameClinic()` |
| **RLS في Supabase** | ✅ مفعّل على 15 جدولاً (`0` سياسات) | يحمي البيانات تلقائياً من الوصول غير المصرّح عبر Supabase Data API (`anon`/`authenticated`). العزل يتم في طبقة Prisma Server-Side لأن المشروع لا يستخدم Supabase Auth JWT |
| **حماية كلمات المرور والجلسات** | ✅ قوي | `scrypt` مع Salt عشوائي + `timingSafeEqual`، وتجزئة `SHA-256` للتوكنات في `Session` و`PasswordResetToken` و`QueueEntry` |
| **حماية صفحات الواجهة** | ❌ **مفقود** | لا يوجد `middleware.ts` / `proxy.ts` أو تحقق Session في Layouts الصفحات المحمية |
| **التكامل مع Suriix.com** | ✅ جيد برمجياً (غير مفعّل) | توقيع HMAC-SHA256 + نافذة Replay ±5 دقائق، لكن متغير السرّ غير مضاف في `.env` والـ Migration غير مطبّق |
| **الأسرار في الكود/الواجهة** | ✅ نظيف | `.env*` مستثنى في `.gitignore` ولم تُكشف أي أسرار في كود العميل |

---

## 9. نتائج الاختبارات المنفذة فعلياً

| الاختبار | النتيجة | التفاصيل |
| --- | --- | --- |
| **TypeScript (`tsc --noEmit`)** | ✅ ناجح | `exit code 0` |
| **ESLint (`npm run lint`)** | ❌ فشل (1 خطأ) | `src/lib/integrations/suriix.ts:462:13` — `'plan' is never reassigned. Use 'const' instead (prefer-const)` |
| **Prisma Validate** | ✅ ناجح | `The schema at prisma\schema.prisma is valid` |
| **Production Build (`next build`)** | ✅ ناجح | `exit code 0` — توليد 30 مساراً |
| **Supabase Read-Only Audit** | ✅ ناجح | PostgreSQL 17.12، 15 جدولاً، 0 صفوف، 1 migration مطبّق، 1 migration غير مطبّق |
| **API / Auth / E2E Runtime Tests** | ⚠️ لم تُشغّل | قاعدة البيانات فارغة (0 مستخدمين/0 باقات)، ولا توجد بيانات دخول حقيقية بعد |

---

## 10. الأخطاء والمخاطر الحالية

1. **[عالي]** Migration `20261223030000_suriix_integration_inbox` موجود محلياً في `prisma/migrations/` لكنه **غير مطبّق** على Supabase — أي استعلام يمس `Clinic.externalCustomerId` أو `Subscription.externalSubscriptionId` أو `IntegrationInboxEvent` سيفشل في الإنتاج!
2. **[عالي]** لا توجد حماية Session على صفحات العيادة (`/` و`/patients` إلخ)، فلا يمكن فصل تجربة كل عيادة أو منع غير المسجّلين من الدخول.
3. **[عالي]** جميع شاشات العيادة الأساسية ما زالت تقرأ `src/data/demo-data.ts` ولا تتصل بالـ APIs الحقيقية.
4. **[متوسط]** خطأ ESLint واحد في `src/lib/integrations/suriix.ts:462`.
5. **[متوسط]** جداول `Appointment`, `Invoice`, `Payment`, `Expense`, `Service`, `Notification` غير موجودة بعد في Prisma Schema.
6. **[متوسط]** قاعدة Supabase فارغة (لا توجد باقات `Plan` ولا حساب `SUPER_ADMIN` لأن `prisma/seed.ts` لم يُشغّل).
7. **[منخفض]** مهلة TLS على الشبكة الحالية كانت قد سببت `connection pool timeout` سابقاً عبر منفذ `6543` في اختبارات متتالية سريعة (تمت إضافة `sslmode=require&connect_timeout=20` بالفعل).

---

## 11. الملفات التي تحتاج إلى تعديل (في المراحل القادمة)

- `src/lib/integrations/suriix.ts` (إصلاح خطأ `prefer-const` سطر 462)
- `prisma/schema.prisma` (إضافة `Appointment`, `Invoice`, `Payment`, `Service`, `Expense`, `Notification` عند البدء بالربط المالي/المواعيد)
- `src/app/layout.tsx` و`src/components/layout/app-shell.tsx` و`src/components/layout/sidebar.tsx` و`src/components/layout/topbar.tsx` (ربط Session الحقيقية + تكييف القوائم حسب `Role` و`Plan`)
- `src/components/dashboard/dashboard-view.tsx` (تبديل البيانات التجريبية ببيانات الخادم وتكييف اللوحة بين `Basic` و`Professional` و`Enterprise`)
- `src/components/pages/*` (`patients-view`, `doctors-view`, `appointments-view`, `billing-view`, `prescriptions-view`, `queue-view`, `settings-view`, `reports-view`)

---

## 12. خطة التطوير المرتبة بالأولوية وتقدير حجم العمل

| الأولوية | المرحلة | المهام الرئيسية | التقدير |
| --- | --- | --- | --- |
| **P0** | **تسوية القاعدة والأساس** | إصلاح خطأ ESLint في `suriix.ts`، تطبيق `prisma migrate deploy` لـ `20261223030000_suriix_integration_inbox`، تشغيل `prisma/seed.ts` لإنشاء الباقات و`SUPER_ADMIN`، إضافة سرّ التكامل في `.env` | قصير (جلسة واحدة) |
| **P0** | **الحماية والتوجيه حسب الباقة** | إضافة Server-side Session Guard (تحويل غير المسجّلين إلى `/login`)، إنشاء دالة `getActiveClinicContext()` لتحميل `clinic + subscription + plan.features`، وتكييف الـ Dashboard والـ Sidebar بين `Basic` و`Professional` | متوسط (1–2 جلسة) |
| **P1** | **لوحة إدارة Suriix (`/admin`)** | بناء `/admin` و`/api/admin/*` لإدارة العيادات والمستخدمين والباقات والاشتراكات وطلبات الاشتراك وسجل `AuditLog` | متوسط (2–3 جلسات) |
| **P1** | **ربط وحدات العيادة الأساسية** | إنشاء `/api/patients` و`/api/visits` و`/api/clinic/settings`، وربط صفحات `patients`, `doctors`, `prescriptions`, `queue`, `settings` بالـ APIs الحقيقية بدلاً من `demo-data.ts` | كبير (3–4 جلسات) |
| **P1** | **المواعيد والفواتير والمدفوعات** | إضافة جداول `Appointment`, `Service`, `Invoice`, `Payment`, `Expense` (Migration آمن)، وبناء الـ APIs وربط صفحات `/appointments`, `/billing`, `/reports` | كبير (3–4 جلسات) |
| **P2** | **الإطلاق التجاري والتحسين** | ربط مزود بريد لاستعادة كلمات المرور، إشعارات حقيقية، Service Worker للـ PWA/Offline Sync، واختبارات E2E لصلاحيات كل دور وعزل العيادات | متوسط (2–3 جلسات) |

---

*تم إعداد هذا التقرير بناءً على فحص فعلي للملفات والأوامر وقاعدة Supabase دون إجراء أي تعديلات على الكود أو قاعدة البيانات.*

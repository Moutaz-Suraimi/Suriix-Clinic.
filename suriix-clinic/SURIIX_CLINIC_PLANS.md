# باقات Suriix Clinic (جاهزة للعرض والإضافة في Suriix.com)

> هذا الملف مرجع مستقل يطابق تماماً الباقات المعرّفة في `prisma/seed.ts` و`src/app/api/plans/route.ts` والموجودة في جدول `Plan` داخل قاعدة **Supabase**.
>
> **ملاحظة مهمة:** يجب استخدام نفس قيمة `code` تماماً (`basic` / `professional` / `enterprise`) عند ربط أو إرسال الأحداث من **Suriix.com** إلى **Suriix Clinic**.

---

## مقارنة سريعة بين الباقات

| البند | Basic (الأساسية) | Professional (الاحترافية) | Enterprise (المؤسسات) |
| --- | :---: | :---: | :---: |
| **`code`** | `basic` | `professional` | `enterprise` |
| **السعر الشهري** | `199` SAR | `449` SAR | `999` SAR |
| **السعر السنوي** | `1990` SAR | `4490` SAR | `9990` SAR |
| **العملة** | `SAR` | `SAR` | `SAR` |
| **حد الأطباء (`maxDoctors`)** | `2` | `8` | `50` |
| **حد الموظفين (`maxStaff`)** | `3` | `12` | `100` |
| **حد إجمالي المستخدمين (`maxUsers`)** | `5` | `20` | `150` |
| **حد الفروع (`maxBranches`)** | `1` | `1` | `10` |
| **المرضى (`patients`)** | ✅ | ✅ | ✅ |
| **المواعيد (`appointments`)** | ✅ | ✅ | ✅ |
| **الوصفات الطبية (`prescriptions`)** | ✅ | ✅ | ✅ |
| **طابور الانتظار (`queue`)** | ✅ | ✅ | ✅ |
| **الفواتير (`billing`)** | ✅ | ✅ | ✅ |
| **التقارير (`reports`)** | ❌ | ✅ | ✅ |
| **سجل التدقيق (`auditTrail`)** | ❌ | ✅ | ✅ |
| **تعدد الفروع (`multiBranch`)** | ❌ | ❌ | ✅ *(قيد التطوير)* |

---

## 1. الباقة الأساسية — `basic`

- **الاسم بالعربية:** `Basic — الأساسية`
- **الاسم بالإنجليزية:** `Basic`
- **الوصف بالعربية:** مناسبة للعيادات الصغيرة ذات الفرع الواحد.
- **الوصف بالإنجليزية:** Built for small single-branch clinics.
- **الترتيب (`sortOrder`):** `1`
- **الأسعار:** شهري `199` SAR · سنوي `1990` SAR
- **الحدود:** الأطباء `2` · الموظفون `3` · المستخدمون `5` · الفروع `1`

```json
{
  "code": "basic",
  "nameAr": "Basic — الأساسية",
  "nameEn": "Basic",
  "descriptionAr": "مناسبة للعيادات الصغيرة ذات الفرع الواحد.",
  "descriptionEn": "Built for small single-branch clinics.",
  "monthlyPrice": 199,
  "yearlyPrice": 1990,
  "currency": "SAR",
  "maxDoctors": 2,
  "maxStaff": 3,
  "maxUsers": 5,
  "maxBranches": 1,
  "sortOrder": 1,
  "features": {
    "patients": true,
    "appointments": true,
    "prescriptions": true,
    "queue": true,
    "billing": true,
    "multiBranch": false
  }
}
```

---

## 2. الباقة الاحترافية — `professional`

- **الاسم بالعربية:** `Professional — الاحترافية`
- **الاسم بالإنجليزية:** `Professional`
- **الوصف بالعربية:** للعيادات المتوسطة مع حدود استخدام أعلى وتقارير متقدمة.
- **الوصف بالإنجليزية:** For growing clinics with higher limits and reports.
- **الترتيب (`sortOrder`):** `2`
- **الأسعار:** شهري `449` SAR · سنوي `4490` SAR
- **الحدود:** الأطباء `8` · الموظفون `12` · المستخدمون `20` · الفروع `1`

```json
{
  "code": "professional",
  "nameAr": "Professional — الاحترافية",
  "nameEn": "Professional",
  "descriptionAr": "للعيادات المتوسطة مع حدود استخدام أعلى وتقارير متقدمة.",
  "descriptionEn": "For growing clinics with higher limits and reports.",
  "monthlyPrice": 449,
  "yearlyPrice": 4490,
  "currency": "SAR",
  "maxDoctors": 8,
  "maxStaff": 12,
  "maxUsers": 20,
  "maxBranches": 1,
  "sortOrder": 2,
  "features": {
    "patients": true,
    "appointments": true,
    "prescriptions": true,
    "queue": true,
    "billing": true,
    "reports": true,
    "auditTrail": true,
    "multiBranch": false
  }
}
```

---

## 3. باقة المؤسسات — `enterprise` *(ميزات تعدد الفروع قيد التطوير)*

- **الاسم بالعربية:** `Enterprise — المؤسسات`
- **الاسم بالإنجليزية:** `Enterprise`
- **الوصف بالعربية:** للمراكز الطبية الكبيرة مع قابلية تفعيل الفروع المتعددة مستقبلاً.
- **الوصف بالإنجليزية:** For larger medical centers with optional multi-branch capability.
- **الترتيب (`sortOrder`):** `3`
- **الأسعار:** شهري `999` SAR · سنوي `9990` SAR
- **الحدود:** الأطباء `50` · الموظفون `100` · المستخدمون `150` · الفروع `10`

```json
{
  "code": "enterprise",
  "nameAr": "Enterprise — المؤسسات",
  "nameEn": "Enterprise",
  "descriptionAr": "للمراكز الطبية الكبيرة مع قابلية تفعيل الفروع المتعددة مستقبلاً.",
  "descriptionEn": "For larger medical centers with optional multi-branch capability.",
  "monthlyPrice": 999,
  "yearlyPrice": 9990,
  "currency": "SAR",
  "maxDoctors": 50,
  "maxStaff": 100,
  "maxUsers": 150,
  "maxBranches": 10,
  "sortOrder": 3,
  "features": {
    "patients": true,
    "appointments": true,
    "prescriptions": true,
    "queue": true,
    "billing": true,
    "reports": true,
    "auditTrail": true,
    "multiBranch": true
  }
}
```

---

## ملاحظة حول إضافة الباقات في Suriix.com

- **في Suriix Clinic:** الباقات الثلاث مضافة بالفعل في قاعدة بيانات Supabase عبر `prisma/seed.ts`.
- **في Suriix.com:** أضف الباقات بنفس قيم `code` أعلاه (`basic`, `professional`, `enterprise`). عند إرسال حدث `CLINIC_CREATE` أو `SUBSCRIPTION_APPROVED` أو `PLAN_CHANGED` عبر Webhook، يتعرّف عليها Suriix Clinic تلقائياً باستخدام `plan.code`.
- يمكنك تعديل الأسعار التجارية لاحقاً من **Suriix.com** (وهو مصدر الحقيقة للأسعار والمدفوعات)، ويحتفظ Suriix Clinic بنسخة `priceSnapshot` مع كل اشتراك.

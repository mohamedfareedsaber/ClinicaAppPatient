# Clinica Patient Mobile API — Quick Reference

> ملف مختصر لمطوّر الموبايل. يعكس الـ APIs **المبنية فعليًا** في ClinicaBE.
> Base path: `/api/patient/v1/...`
> Production example: `https://196.218.246.250:2029/ClinicaV2_BE/api/patient/v1/...`

---

## 1) Response envelope (كل الـ JSON APIs)

```json
{
  "ok": true,
  "data": {},
  "error": null,
  "meta": null
}
```

فشل:

```json
{
  "ok": false,
  "data": null,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "...",
    "fields": [{ "field": "...", "message": "..." }]
  },
  "meta": null
}
```

Pagination `meta` (لما ينطبق):

```json
{
  "page": 1,
  "pageSize": 20,
  "totalCount": 50,
  "totalPages": 3,
  "hasMore": true
}
```

> أسماء الـ JSON غالبًا **camelCase**.

---

## 2) Auth flow

1. أول مرة: مسح QR → `patientCode` مثل `PT-000123`
2. `POST /device/bind` → يرجع `accessToken`
3. كل فتح للتطبيق: `POST /device/session` بنفس `deviceId` → JWT جديد
4. كل request محمي:
   - `Authorization: Bearer <accessToken>`
   - `X-Device-Id: <نفس deviceId>`
5. عند `401` / `DEVICE_REVOKED`: نادِ `/device/session` أو اطلب إعادة الربط من العيادة
6. **ممنوع** إرسال `patientId` في query أو body — السيرفر يرفضه (`PATIENT_ID_NOT_ALLOWED`)

Headers مفيدة:

| Header            | مطلوب؟         | ملاحظة                         |
| ----------------- | -------------- | ------------------------------ |
| `Authorization`   | نعم (بعد bind) | Bearer JWT                     |
| `X-Device-Id`     | نعم            | لازم يطابق الـ claim في التوكن |
| `Accept-Language` | اختياري        | `ar` / `en`                    |

JWT مدة تقريبًا **60 دقيقة**. التجديد = `/device/session` بالـ `deviceId` (مفيش refresh token).

---

## 3) Device / Auth

### `POST /device/bind` — بدون توكن

ربط جهاز لأول مرة بعد مسح QR.

Body:

```json
{
  "patientCode": "PT-000123",
  "deviceId": "uuid-or-stable-id",
  "platform": "android|ios",
  "deviceName": "Samsung A54",
  "osVersion": "14",
  "appVersion": "1.0.0",
  "pushToken": "optional-fcm-token"
}
```

ملاحظة: لو `X-Device-Id` موجود في الهيدر، بيستبدل `deviceId` في الـ body.

نجاح `200` → `data`:

```json
{
  "accessToken": "...",
  "expiresAt": "2026-08-09T12:00:00Z",
  "patient": {
    "id": 1,
    "code": "PT-000123",
    "nameAr": "...",
    "nameEn": "...",
    "mobileNumber": "...",
    "email": "...",
    "gender": 1,
    "genderName": "ذكر",
    "birthDate": "1990-01-01",
    "age": 36,
    "nationalityName": "...",
    "cityName": "...",
    "tenantName": "..."
  }
}
```

أخطاء شائعة: `PATIENT_CODE_NOT_FOUND` (404), `DEVICE_ALREADY_BOUND` (409), `TOO_MANY_ATTEMPTS` (429), `PATIENT_INACTIVE` (403)

### `POST /device/session` — بدون توكن

تجديد الجلسة بنفس الجهاز.

Body:

```json
{
  "deviceId": "uuid-or-stable-id",
  "appVersion": "1.0.0",
  "pushToken": "optional"
}
```

نجاح → نفس شكل `AuthSessionDto` فوق.

أخطاء: `DEVICE_NOT_BOUND` (404), `DEVICE_REVOKED` (403)

### `POST /device/unbind` — يحتاج توكن + `X-Device-Id`

فك ربط الجهاز الحالي.

نجاح:

```json
{ "ok": true, "data": { "unbound": true } }
```

---

## 4) Profile

### `GET /me`

يرجع `PatientProfileDto` (نفس حقول `patient` فوق).

### `PUT /me/contact`

Body (كلها اختيارية حسب التعديل):

```json
{
  "mobileNumber": "01xxxxxxxxx",
  "email": "a@b.com",
  "cityId": 1,
  "street": "...",
  "buildingNumber": "..."
}
```

قيود: الموبايل مصري 11 رقم يبدأ بـ `01`.

---

## 5) Catalog (فروع / تخصصات / دكاترة / سلووتس)

كلها تحتاج توكن.

| Method | Path                                 | Query                                                               |
| ------ | ------------------------------------ | ------------------------------------------------------------------- |
| GET    | `/branches`                          | —                                                                   |
| GET    | `/specialties`                       | `branchId?`                                                         |
| GET    | `/doctors`                           | `branchId?`, `specialtyId?`, `search?`, `page`, `pageSize` (max 50) |
| GET    | `/doctors/{doctorId}`                | —                                                                   |
| GET    | `/doctors/{doctorId}/available-days` | `branchId` (required), `from?`, `to?`                               |
| GET    | `/doctors/{doctorId}/slots`          | `branchId`, `date=yyyy-MM-dd`                                       |

`SlotDto`: `{ fromTime, toTime, isAvailable, unavailableReason }`

---

## 6) Reservations (حجز)

كلها تحتاج توكن.

### `POST /reservations` → غالبًا `201`

```json
{
  "doctorId": 10,
  "branchId": 2,
  "visitDate": "2026-08-15",
  "fromTime": "10:00",
  "toTime": "10:15",
  "notes": "optional",
  "idempotencyKey": "unique-client-key"
}
```

### `GET /reservations?scope=upcoming|past&page=1&pageSize=20`

### `GET /reservations/{id}`

### `POST /reservations/{id}/cancel`

```json
{ "reason": "optional" }
```

### `POST /reservations/{id}/reschedule`

```json
{
  "visitDate": "2026-08-16",
  "fromTime": "11:00",
  "toTime": "11:15",
  "idempotencyKey": "unique-key"
}
```

`ReservationDto` مهم: `id`, `reservationCode`, `doctorId/Name`, `branchId/Name`, `visitDate`, `fromTime`, `toTime`, `status`, `statusName`, `canCancel`, `canReschedule`

أخطاء حجز شائعة: `SLOT_NOT_AVAILABLE`, `DUPLICATE_RESERVATION`, `OVERLAPPING_RESERVATION`, `MAX_ACTIVE_RESERVATIONS`, `DATE_IN_PAST`, `DATE_TOO_FAR`, `CANCEL_WINDOW_PASSED`, `RESCHEDULE_LIMIT_REACHED`

حدود تقريبية من الإعدادات: حجز حتى 60 يوم قدام، حد أقصى 3 حجوزات نشطة، إلغاء قبل 24 ساعة، إعادة جدولة مرتين.

---

## 7) EMR (قراءة فقط)

Base: `/emr` — كلها GET + توكن.

| Path                                                      | وصف                               |
| --------------------------------------------------------- | --------------------------------- |
| `/emr/summary`                                            | عدّادات سريعة                     |
| `/emr/visits`                                             | قائمة زيارات (`page`, `pageSize`) |
| `/emr/visits/{visitId}`                                   | تفاصيل زيارة                      |
| `/emr/prescriptions`                                      | روشتات                            |
| `/emr/prescriptions/{id}`                                 | تفاصيل روشتة + أدوية              |
| `/emr/requests`                                           | طلبات تحاليل/أشعة (`type?`)       |
| `/emr/requests/{id}`                                      | تفاصيل طلب                        |
| `/emr/instructions`                                       | تعليمات                           |
| `/emr/diagnoses`                                          | تشخيصات                           |
| `/emr/reports`                                            | تقارير                            |
| `/emr/reports/{id}`                                       | تفاصيل تقرير                      |
| `/emr/attachments`                                        | مرفقات                            |
| `/emr/attachments/{attachmentId}/files/{fileId}/download` | تنزيل ملف                         |
| `/emr/follow-ups`                                         | متابعات                           |

---

## 8) Upload results (نتائج من المريض)

Base: `/requests`

| Method | Path                                                | ملاحظة                                                 |
| ------ | --------------------------------------------------- | ------------------------------------------------------ |
| GET    | `/requests/pending`                                 | طلبات تنتظر رفع نتيجة                                  |
| POST   | `/requests/{requestId}/results`                     | `multipart/form-data`: `file` + `note?` → غالبًا `201` |
| GET    | `/requests/{requestId}/results`                     | قائمة النتائج المرفوعة                                 |
| GET    | `/requests/{requestId}/results/{resultId}/download` | تنزيل الملف                                            |
| DELETE | `/requests/{requestId}/results/{resultId}`          | حذف (لو لسه متراجعش)                                   |

رفع: امتدادات مسموحة تقريبًا `pdf, jpg, jpeg, png` — حجم حتى ~10MB.

---

## 9) Notifications

| Method | Path                            | Body / Query                                |
| ------ | ------------------------------- | ------------------------------------------- |
| POST   | `/notifications/register-token` | `{ "pushToken": "...", "provider": "fcm" }` |
| GET    | `/notifications`                | `page`, `pageSize`, `unreadOnly`            |
| GET    | `/notifications/unread-count`   | → `{ "count": 3 }`                          |
| POST   | `/notifications/{id}/read`      | —                                           |
| POST   | `/notifications/read-all`       | —                                           |

> Push FCM قد يكون مقفول في السيرفر (`PatientApp:Push:Enabled`). الـ inbox APIs شغّالة حتى لو الـ push مش مفعّل.

---

## 10) Error codes (مختصر)

| Code                                       | معنى تقريبي         |
| ------------------------------------------ | ------------------- |
| `UNAUTHORIZED`                             | توكن/جهاز غلط       |
| `FORBIDDEN` / `DEVICE_REVOKED`             | ممنوع / الجهاز اتفك |
| `VALIDATION_ERROR`                         | بيانات ناقصة/غلط    |
| `NOT_FOUND`                                | مش موجود            |
| `TOO_MANY_REQUESTS` / `TOO_MANY_ATTEMPTS`  | Rate limit          |
| `PATIENT_ID_NOT_ALLOWED`                   | متبعتش patientId    |
| `SLOT_NOT_AVAILABLE`                       | السلوت اتاخد        |
| `FILE_TOO_LARGE` / `FILE_TYPE_NOT_ALLOWED` | ملف غير مقبول       |

HTTP status يتغير مع الكود (400/401/403/404/409/413/415/429...).

---

## 11) Checklist سريع للموبايل

- [ ] خزّن `deviceId` ثابت على الجهاز
- [ ] بعد bind/session خزّن JWT + أرسله مع كل request
- [ ] ابعت دائمًا `X-Device-Id`
- [ ] متبعتش `patientId` أبدًا
- [ ] على 401: جرّب `/device/session` ثم أعد الطلب
- [ ] للحجز: استخدم `idempotencyKey` فريد
- [ ] للرفع: `multipart/form-data` field اسمه `file`

---

## 12) ملاحظات للمراجعة

لو لقيت اختلاف بين الملف ده والـ response الحقيقي من السيرفر، اعتمد **الـ response الفعلي** وبلّغ Backend بالتعديل.

مرجع أطول (عقد تفصيلي قديم): `docs/patient-app/API-CONTRACT.md`  
هذا الملف (`MOBILE-API-QUICK.md`) هو الملخص العملي لما هو مبني حاليًا.

# Clinica Patient App — API Contract

> **مرجع تفصيلي تاريخي:** المرجع التنفيذي الحالي لما هو مبني فعليًا في الـBackend هو
> `MOBILE-API-QUICK.md`. عند أي اختلاف، الملف السريع هو المعتمد. أسماء الحقول هنا
> **حرفية** — بنفس الـcasing بالضبط.

---

## 0. معلومات عامة

### 0.1 Base URL

| البيئة      | العنوان                                                    |
| ----------- | ---------------------------------------------------------- |
| Development | قيمة `EXPO_PUBLIC_API_URL` في `.env`                       |
| Production  | `https://196.218.246.250:2029/ClinicaV2_BE/api/patient/v1` |

> `.env` يحتوي الـbase URL كاملًا، وملف endpoints يحتوي المسارات النسبية فقط.

### 0.2 بادئة كل الـ endpoints

```
{EXPO_PUBLIC_API_URL}/...
```

كل endpoints تطبيق المريض تحت البادئة دي. **أي endpoint مش تحتها = ممنوع الاستخدام** (دي endpoints بتاعة موظفي العيادة).

### 0.3 الترميز والصيغ

| النوع                    | الصيغة                | مثال                   |
| ------------------------ | --------------------- | ---------------------- |
| Encoding                 | UTF-8                 | —                      |
| Content-Type (عادي)      | `application/json`    | —                      |
| Content-Type (رفع ملفات) | `multipart/form-data` | —                      |
| التاريخ فقط              | `yyyy-MM-dd`          | `2026-08-14`           |
| الوقت فقط                | `HH:mm` (24 ساعة)     | `14:30`                |
| التاريخ والوقت           | ISO 8601 UTC          | `2026-08-14T11:30:00Z` |
| الأرقام العشرية          | نقطة عشرية            | `250.50`               |
| الـ JSON casing          | `camelCase`           | `patientName`          |

> **مهم:** كل الـ `DateTime` في الـ response بتيجي **UTC** ومنتهية بـ `Z`.
> التطبيق مسؤول عن تحويلها لتوقيت الجهاز عند العرض.
> أما `visitDate` و `slotTime` فبيتبعتوا كـ **تاريخ/وقت محلي للعيادة** بدون timezone (لأنهم مواعيد عمل مش لحظات زمنية).

---

## 1. الـ Response Envelope

**كل** response من الـ API (نجاح أو فشل) بيرجع بالشكل ده:

```json
{
  "ok": true,
  "data": {},
  "error": null,
  "meta": null
}
```

### 1.1 حقول الـ Envelope

| الحقل   | النوع                     | الوصف                                    |
| ------- | ------------------------- | ---------------------------------------- |
| `ok`    | `bool`                    | `true` = العملية نجحت، `false` = فشلت    |
| `data`  | `object \| array \| null` | البيانات. `null` لو فيه خطأ              |
| `error` | `ErrorDto \| null`        | تفاصيل الخطأ. `null` لو نجحت             |
| `meta`  | `MetaDto \| null`         | بيانات الـ pagination. `null` لو مش list |

### 1.2 ErrorDto

```json
{
  "code": "SLOT_NOT_AVAILABLE",
  "message": "الموعد ده اتحجز خلاص، اختار موعد تاني",
  "fields": [{ "field": "slotTime", "message": "الوقت غير متاح" }]
}
```

| الحقل     | النوع           | الوصف                                                             |
| --------- | --------------- | ----------------------------------------------------------------- |
| `code`    | `string`        | كود ثابت بالإنجليزي — **استخدمه في المنطق**                       |
| `message` | `string`        | رسالة جاهزة للعرض للمستخدم (باللغة المطلوبة في `Accept-Language`) |
| `fields`  | `array \| null` | أخطاء validation على حقول معينة. `null` لو الخطأ عام              |

> **قاعدة للفرونت:** اعرض `message` للمستخدم زي ما هي. استخدم `code` في الـ `switch` بتاع المنطق. **متعتمدش على نص الرسالة في أي شرط.**

### 1.3 MetaDto (للـ lists فقط)

```json
{
  "page": 1,
  "pageSize": 20,
  "totalCount": 57,
  "totalPages": 3,
  "hasMore": true
}
```

### 1.4 مثال نجاح كامل

```json
{
  "ok": true,
  "data": {
    "id": 12,
    "name": "أحمد محمد"
  },
  "error": null,
  "meta": null
}
```

### 1.5 مثال فشل كامل

```json
{
  "ok": false,
  "data": null,
  "error": {
    "code": "DEVICE_NOT_BOUND",
    "message": "الجهاز ده مش مربوط بأي حساب. برجاء مسح كود QR",
    "fields": null
  },
  "meta": null
}
```

---

## 2. HTTP Status Codes

| Code                         | المعنى                      | تصرف التطبيق                                             |
| ---------------------------- | --------------------------- | -------------------------------------------------------- |
| `200 OK`                     | نجاح                        | اعرض `data`                                              |
| `201 Created`                | الرد الغالب لإنشاء حجز/رفع  | اعرض `data`                                              |
| `400 Bad Request`            | خطأ في البيانات المرسلة     | اعرض `error.message`                                     |
| `401 Unauthorized`           | التوكن منتهي أو غلط         | نادِ `/device/session` بالـ `deviceId`، لو فشل → شاشة QR |
| `403 Forbidden`              | بيحاول يوصل لداتا مش بتاعته | اعرض رسالة خطأ عامة + سجّل الحدث                         |
| `404 Not Found`              | العنصر مش موجود             | اعرض شاشة "غير موجود"                                    |
| `409 Conflict`               | تعارض (الموعد اتحجز)        | اعرض `error.message` + اعمل refresh للسلوتس              |
| `413 Payload Too Large`      | الملف كبير                  | اعرض حد الحجم                                            |
| `415 Unsupported Media Type` | نوع ملف مرفوض               | اعرض الأنواع المسموحة                                    |
| `422 Unprocessable Entity`   | فشل validation              | اربط `error.fields` بحقول الفورم                         |
| `429 Too Many Requests`      | طلبات كتير                  | اعرض "حاول بعد شوية" + احترم `Retry-After`               |
| `500 Internal Server Error`  | خطأ في السيرفر              | اعرض رسالة عامة + زرار إعادة المحاولة                    |
| `503 Service Unavailable`    | صيانة                       | اعرض شاشة الصيانة                                        |

> **مهم:** الـ body بيرجع بالـ envelope في **كل** الحالات، حتى مع `500`.

---

## 3. الـ Headers

### 3.1 Request Headers

| الهيدر            | إلزامي؟       | القيمة                                      | ملاحظات                                                   |
| ----------------- | ------------- | ------------------------------------------- | --------------------------------------------------------- |
| `X-Device-Id`     | ✅ **دايماً** | GUID                                        | معرّف الجهاز الثابت. يتبعت مع **كل** request بدون استثناء |
| `Authorization`   | ✅ بعد الربط  | `Bearer {accessToken}`                      | مش بيتبعت في `/device/bind` و `/device/session` بس        |
| `Accept-Language` | ✅            | `ar` أو `en`                                | بيحدد لغة رسائل الخطأ وأسماء العناصر                      |
| `X-Platform`      | ✅            | `android` أو `ios`                          | بحروف صغيرة                                               |
| `X-App-Version`   | ✅            | `1.0.0`                                     | نسخة التطبيق (semantic version)                           |
| `Content-Type`    | حسب الحالة    | `application/json` أو `multipart/form-data` | —                                                         |
| `Accept`          | ⬜            | `application/json`                          | مفضّل                                                     |

**مثال كامل:**

```http
POST /api/patient/v1/reservations HTTP/1.1
Host: 196.218.246.250:2029
X-Device-Id: 8f14e45f-ceea-467a-9f2e-3b1a5c7d9e01
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Accept-Language: ar
X-Platform: android
X-App-Version: 1.0.0
Content-Type: application/json
```

### 3.2 Response Headers

| الهيدر              | الوصف                                                                 |
| ------------------- | --------------------------------------------------------------------- |
| `X-Request-Id`      | معرّف الطلب — **سجّله في اللوج** عشان نتتبع أي مشكلة                  |
| `Retry-After`       | ثواني الانتظار (مع `429` و `503`)                                     |
| `X-Min-App-Version` | أقل نسخة تطبيق مدعومة — لو نسخة التطبيق أقل، اعرض شاشة "حدّث التطبيق" |

---

## 4. المصادقة (Authentication)

### 4.1 الفكرة العامة

**مفيش Login بيوزر وباسورد.** الربط بيتم مرة واحدة عن طريق QR:

```
1. العيادة بتدي المريض QR فيه كود ملفه (PatientCode)
2. المريض بيمسح الـ QR من التطبيق
3. التطبيق بيبعت (patientCode + deviceId) للسيرفر
4. السيرفر بيربط المريض بالجهاز ويرجّع JWT
5. كل فتحة بعد كده: التطبيق بيبعت deviceId ويجيب JWT جديد تلقائي
```

### 4.2 محتوى الـ QR

الـ QR الأساسي بيحتوي على **كود المريض** كنص عادي:

```
PT-001042
```

**التطبيق لازم:**

1. يقبل `PT-` متبوعًا بأرقام من غير حد أقصى لعددها. وللتوافق مع مولدات QR المختلفة يقبل أيضًا رقم المريض وحده، أو الكود داخل URL/JSON/نص أكبر، ثم يحوله إلى `PT-<digits>`.
2. لو الصيغة غلط → يعرض "كود غير صالح" **من غير ما يبعت للسيرفر**
3. يشيل المسافات الزائدة ويدعم الأرقام العربية والإنجليزية قبل التحقق

> **بديل الإدخال اليدوي:** يظهر في Development فقط بنفس التحقق، ولا يظهر أو يعمل في Production.

### 4.3 معرّف الجهاز (DeviceId)

- التطبيق بيولّده **مرة واحدة** أول تشغيل: `Guid.NewGuid().ToString()`
- بيتخزن في **`SecureStorage`** (مش `Preferences`)
- الصيغة: GUID بحروف صغيرة مع الشرطات — `8f14e45f-ceea-467a-9f2e-3b1a5c7d9e01`
- **مينفعش يتغير** طول ما التطبيق متسطب

### 4.4 دورة حياة التوكن

| العنصر              | المدة        | مكان التخزين    |
| ------------------- | ------------ | --------------- |
| `deviceId`          | دائم         | `SecureStorage` |
| `accessToken` (JWT) | **60 دقيقة** | `SecureStorage` |

> **مفيش refresh token.** الـ `deviceId` المخزّن على الجهاز هو نفسه آلية التجديد —
> التطبيق يقدر يجيب JWT جديد في أي وقت بنداء `/device/session`.

**آلية التجديد (لازم تتنفذ في `HttpMessageHandler`):**

```
لو الرد 401:
  1. اعمل قفل (lock) عشان مايحصلش تجديد متوازي
  2. نادِ POST /device/session بالـ deviceId
  3. لو نجح → خزّن الـ JWT الجديد وأعد الطلب الأصلي مرة واحدة
  4. لو رجع 404 DEVICE_NOT_BOUND أو 403 DEVICE_REVOKED
     → امسح الـ JWT وودّي المستخدم لشاشة QR
```

> **ملاحظة عن فك الربط:** لو العيادة فكّت ربط الجهاز، الـ JWT اللي مع التطبيق بالفعل
> بيفضل صالح لحد ما ينتهي (بحد أقصى 60 دقيقة). بعدها أول محاولة تجديد هترجع
> `403 DEVICE_REVOKED`. السيرفر كمان بيتحقق من حالة الجهاز دورياً فممكن الرفض يحصل أسرع.

---

## 5. Endpoints — المصادقة والجهاز

### 5.1 ربط الجهاز

```
POST /api/patient/v1/device/bind
```

**Auth:** ❌ مش محتاج توكن
**Headers:** `X-Device-Id`, `Accept-Language`, `X-Platform`, `X-App-Version`, `Content-Type: application/json`

**Request Body — `BindDeviceRequest`**

| الحقل         | النوع           | إلزامي | الوصف                                                                     |
| ------------- | --------------- | ------ | ------------------------------------------------------------------------- |
| `patientCode` | `string`        | ✅     | كود المريض من الـ QR — يبدأ بـ`PT-` وبعده رقم واحد أو أكثر من غير حد أقصى |
| `deviceId`    | `string` (GUID) | ✅     | نفس قيمة هيدر `X-Device-Id`                                               |
| `platform`    | `string`        | ✅     | `android` أو `ios`                                                        |
| `deviceName`  | `string`        | ⬜     | مثال: `Samsung S23` (حد أقصى 100 حرف)                                     |
| `osVersion`   | `string`        | ⬜     | مثال: `Android 14`                                                        |
| `appVersion`  | `string`        | ✅     | مثال: `1.0.0`                                                             |
| `pushToken`   | `string`        | ⬜     | FCM/APNs token لو متاح                                                    |

```json
{
  "patientCode": "PT-001042",
  "deviceId": "8f14e45f-ceea-467a-9f2e-3b1a5c7d9e01",
  "platform": "android",
  "deviceName": "Samsung S23",
  "osVersion": "Android 14",
  "appVersion": "1.0.0",
  "pushToken": "dK3f9..."
}
```

**Response `200` — `AuthSessionDto`**

| الحقل         | النوع               | الوصف                         |
| ------------- | ------------------- | ----------------------------- |
| `accessToken` | `string`            | JWT                           |
| `expiresAt`   | `DateTime` (UTC)    | وقت انتهاء الـ JWT            |
| `patient`     | `PatientProfileDto` | بيانات المريض (شكلها في §5.4) |

```json
{
  "ok": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresAt": "2026-07-26T15:30:00Z",
    "patient": {
      "id": 1042,
      "code": "PT-001042",
      "nameAr": "أحمد محمد علي",
      "nameEn": "Ahmed Mohamed Ali",
      "mobileNumber": "01012345678",
      "gender": 1,
      "genderName": "ذكر",
      "birthDate": "1990-05-14",
      "age": 36,
      "nationalityName": "مصري",
      "cityName": "القاهرة",
      "tenantName": "مركز كلينيكا الطبي"
    }
  },
  "error": null,
  "meta": null
}
```

**الأخطاء الممكنة**

| Status | `error.code`             | متى يحصل                                    |
| ------ | ------------------------ | ------------------------------------------- |
| `400`  | `PATIENT_CODE_INVALID`   | صيغة الكود غلط                              |
| `404`  | `PATIENT_CODE_NOT_FOUND` | مفيش مريض بالكود ده                         |
| `403`  | `PATIENT_INACTIVE`       | ملف المريض متعطل أو محذوف                   |
| `409`  | `DEVICE_ALREADY_BOUND`   | الجهاز مربوط بمريض تاني — لازم unbind الأول |
| `429`  | `TOO_MANY_ATTEMPTS`      | أكتر من 5 محاولات في 10 دقايق               |

---

### 5.2 فتح جلسة (تلقائي عند تشغيل التطبيق)

```
POST /api/patient/v1/device/session
```

**Auth:** ❌ مش محتاج توكن
**Headers:** `X-Device-Id`, `Accept-Language`, `X-Platform`, `X-App-Version`, `Content-Type: application/json`

**Request Body — `OpenSessionRequest`**

| الحقل        | النوع           | إلزامي | الوصف                  |
| ------------ | --------------- | ------ | ---------------------- |
| `deviceId`   | `string` (GUID) | ✅     | معرّف الجهاز           |
| `appVersion` | `string`        | ✅     | نسخة التطبيق           |
| `pushToken`  | `string`        | ⬜     | لتحديث التوكن لو اتغير |

```json
{
  "deviceId": "8f14e45f-ceea-467a-9f2e-3b1a5c7d9e01",
  "appVersion": "1.0.0",
  "pushToken": "dK3f9..."
}
```

**Response `200`:** نفس `AuthSessionDto` بتاع §5.1

> **الـ endpoint ده هو آلية التجديد الوحيدة.** بينادى في حالتين:
>
> 1. عند تشغيل التطبيق
> 2. عند استقبال `401` من أي طلب — ينادى مرة واحدة والطلب الأصلي يتعاد

**الأخطاء**

| Status | `error.code`       | متى يحصل                                             |
| ------ | ------------------ | ---------------------------------------------------- |
| `404`  | `DEVICE_NOT_BOUND` | الجهاز مش مربوط → **ودّي المستخدم لشاشة QR**         |
| `403`  | `DEVICE_REVOKED`   | العيادة ألغت الربط → **امسح كل شيء وودّيه لشاشة QR** |
| `403`  | `PATIENT_INACTIVE` | حساب المريض متعطل                                    |

---

### 5.3 فك الربط

```
POST /api/patient/v1/device/unbind
```

**Auth:** ✅ محتاج توكن
**Request Body:** فاضي `{}`

**Response `200`**

```json
{ "ok": true, "data": { "unbound": true }, "error": null, "meta": null }
```

بعدها التطبيق يمسح الـ `accessToken` و **يحتفظ بالـ `deviceId`**.

---

### 5.4 بيانات المريض الحالي

```
GET /api/patient/v1/me
```

**Auth:** ✅

**Response `200` — `PatientProfileDto`**

| الحقل             | النوع                   | الوصف                               |
| ----------------- | ----------------------- | ----------------------------------- |
| `id`              | `int`                   | معرّف المريض                        |
| `code`            | `string`                | كود الملف — مثال `PT-001042`        |
| `nameAr`          | `string`                | الاسم بالعربي                       |
| `nameEn`          | `string`                | الاسم بالإنجليزي (ممكن يكون `null`) |
| `mobileNumber`    | `string`                | رقم الموبايل                        |
| `email`           | `string \| null`        | الإيميل                             |
| `gender`          | `int`                   | 1 = ذكر، 2 = أنثى                   |
| `genderName`      | `string`                | الاسم المترجم                       |
| `birthDate`       | `string` (`yyyy-MM-dd`) | تاريخ الميلاد                       |
| `age`             | `int`                   | السن بالسنين                        |
| `nationalityName` | `string \| null`        | الجنسية                             |
| `cityName`        | `string \| null`        | المدينة                             |
| `tenantName`      | `string`                | اسم المركز/العيادة                  |

---

### 5.5 تحديث بيانات التواصل

```
PUT /api/patient/v1/me/contact
```

**Auth:** ✅

**Request Body — `UpdateContactRequest`**

| الحقل            | النوع    | إلزامي | Validation           |
| ---------------- | -------- | ------ | -------------------- |
| `mobileNumber`   | `string` | ⬜     | 11 رقم يبدأ بـ `01`  |
| `email`          | `string` | ⬜     | صيغة إيميل صحيحة     |
| `cityId`         | `int?`   | ⬜     | من `/lookups/cities` |
| `street`         | `string` | ⬜     | ≤ 200 حرف            |
| `buildingNumber` | `string` | ⬜     | ≤ 20 حرف             |

**Response `200`:** `PatientProfileDto` محدّث

**خطأ `422`** — `VALIDATION_ERROR` مع `error.fields`

> **ملاحظة:** المريض **مش** مسموح له يغيّر الاسم أو الرقم القومي أو تاريخ الميلاد. الحقول دي read-only ولازم يروح للعيادة.

---

## 6. Endpoints — الكتالوج (الفروع والدكاترة)

### 6.1 الفروع

```
GET /api/patient/v1/branches
```

**Auth:** ✅ | **Query:** لا يوجد

**Response `200` — `BranchDto[]`**

| الحقل       | النوع            | الوصف                |
| ----------- | ---------------- | -------------------- |
| `id`        | `int`            | معرّف الفرع          |
| `nameAr`    | `string`         | اسم الفرع بالعربي    |
| `nameEn`    | `string`         | اسم الفرع بالإنجليزي |
| `address`   | `string \| null` | العنوان              |
| `phone`     | `string \| null` | تليفون الفرع         |
| `cityName`  | `string \| null` | المدينة              |
| `latitude`  | `decimal?`       | خط العرض (للخريطة)   |
| `longitude` | `decimal?`       | خط الطول             |

```json
{
  "ok": true,
  "data": [
    {
      "id": 1,
      "nameAr": "فرع المعادي",
      "nameEn": "Maadi Branch",
      "address": "١٥ شارع ٩، المعادي",
      "phone": "0227501234",
      "cityName": "القاهرة",
      "latitude": 29.9602,
      "longitude": 31.2569
    }
  ],
  "error": null,
  "meta": null
}
```

---

### 6.2 التخصصات

```
GET /api/patient/v1/specialties
```

**Query Parameters**

| المعامل    | النوع | إلزامي | الوصف                               |
| ---------- | ----- | ------ | ----------------------------------- |
| `branchId` | `int` | ⬜     | فلترة بالتخصصات المتاحة في فرع معين |

**Response `200` — `LookupDto[]`**

| الحقل    | النوع    |
| -------- | -------- |
| `id`     | `int`    |
| `nameAr` | `string` |
| `nameEn` | `string` |

---

### 6.3 قائمة الدكاترة

```
GET /api/patient/v1/doctors
```

**Query Parameters**

| المعامل       | النوع     | إلزامي | افتراضي | الوصف                |
| ------------- | --------- | ------ | ------- | -------------------- |
| `branchId`    | `int?`    | ⬜     | —       | فلترة بالفرع         |
| `specialtyId` | `int?`    | ⬜     | —       | فلترة بالتخصص        |
| `search`      | `string?` | ⬜     | —       | بحث بالاسم (≥ 2 حرف) |
| `page`        | `int`     | ⬜     | `1`     | رقم الصفحة           |
| `pageSize`    | `int`     | ⬜     | `20`    | حد أقصى `50`         |

**Response `200` — `DoctorListItemDto[]` + `meta`**

| الحقل             | النوع            | الوصف                          |
| ----------------- | ---------------- | ------------------------------ |
| `id`              | `int`            | معرّف الدكتور                  |
| `nameAr`          | `string`         | الاسم بالعربي                  |
| `nameEn`          | `string`         | الاسم بالإنجليزي               |
| `specialtyName`   | `string \| null` | التخصص                         |
| `degreeName`      | `string \| null` | الدرجة العلمية                 |
| `imageUrl`        | `string \| null` | رابط الصورة (كامل)             |
| `branchIds`       | `int[]`          | الفروع اللي بيشتغل فيها        |
| `hasAvailability` | `bool`           | عنده مواعيد متاحة خلال ٣٠ يوم؟ |

```json
{
  "ok": true,
  "data": [
    {
      "id": 7,
      "nameAr": "د. سارة إبراهيم",
      "nameEn": "Dr. Sara Ibrahim",
      "specialtyName": "أطفال",
      "degreeName": "استشاري",
      "imageUrl": "https://196.218.246.250:2029/ClinicaV2_BE/files/doctors/7.jpg",
      "branchIds": [1, 2],
      "hasAvailability": true
    }
  ],
  "error": null,
  "meta": {
    "page": 1,
    "pageSize": 20,
    "totalCount": 34,
    "totalPages": 2,
    "hasMore": true
  }
}
```

---

### 6.4 تفاصيل دكتور

```
GET /api/patient/v1/doctors/{doctorId}
```

**Response `200` — `DoctorDetailsDto`**

كل حقول `DoctorListItemDto` بالإضافة إلى:

| الحقل      | النوع                       | الوصف               |
| ---------- | --------------------------- | ------------------- |
| `about`    | `string \| null`            | نبذة                |
| `branches` | `DoctorBranchScheduleDto[]` | جداول العمل لكل فرع |

**`DoctorBranchScheduleDto`**

| الحقل         | النوع                   | الوصف       |
| ------------- | ----------------------- | ----------- |
| `branchId`    | `int`                   | معرّف الفرع |
| `branchName`  | `string`                | اسم الفرع   |
| `workingDays` | `DoctorWorkingDayDto[]` | أيام العمل  |

**`DoctorWorkingDayDto`**

| الحقل                 | النوع              | الوصف                   |
| --------------------- | ------------------ | ----------------------- |
| `dayOfWeek`           | `int`              | 0 = الأحد ... 6 = السبت |
| `dayName`             | `string`           | اسم اليوم               |
| `fromTime`            | `string` (`HH:mm`) | بداية العمل             |
| `toTime`              | `string` (`HH:mm`) | نهاية العمل             |
| `slotDurationMinutes` | `int`              | مدة الكشف بالدقايق      |
| `maxCases`            | `int`              | أقصى عدد حالات في اليوم |

```json
{
  "ok": true,
  "data": {
    "id": 7,
    "nameAr": "د. سارة إبراهيم",
    "nameEn": "Dr. Sara Ibrahim",
    "specialtyName": "أطفال",
    "degreeName": "استشاري",
    "imageUrl": null,
    "branchIds": [1],
    "hasAvailability": true,
    "about": "استشاري طب الأطفال وحديثي الولادة",
    "branches": [
      {
        "branchId": 1,
        "branchName": "فرع المعادي",
        "workingDays": [
          {
            "dayOfWeek": 0,
            "dayName": "الأحد",
            "fromTime": "10:00",
            "toTime": "14:00",
            "slotDurationMinutes": 20,
            "maxCases": 12
          }
        ]
      }
    ]
  },
  "error": null,
  "meta": null
}
```

---

### 6.5 الأيام المتاحة (لتلوين التقويم)

```
GET /api/patient/v1/doctors/{doctorId}/available-days
```

**Query Parameters**

| المعامل    | النوع                   | إلزامي | الوصف                                |
| ---------- | ----------------------- | ------ | ------------------------------------ |
| `branchId` | `int`                   | ✅     | الفرع                                |
| `from`     | `string` (`yyyy-MM-dd`) | ✅     | من تاريخ                             |
| `to`       | `string` (`yyyy-MM-dd`) | ✅     | إلى تاريخ (حد أقصى 60 يوم من `from`) |

**Response `200` — `AvailableDayDto[]`**

| الحقل            | النوع                   | الوصف                       |
| ---------------- | ----------------------- | --------------------------- |
| `date`           | `string` (`yyyy-MM-dd`) | التاريخ                     |
| `isWorkingDay`   | `bool`                  | الدكتور بيشتغل في اليوم ده؟ |
| `totalSlots`     | `int`                   | إجمالي المواعيد             |
| `availableSlots` | `int`                   | المتاح منها                 |
| `isFull`         | `bool`                  | مكتمل العدد؟                |

```json
{
  "ok": true,
  "data": [
    {
      "date": "2026-08-02",
      "isWorkingDay": true,
      "totalSlots": 12,
      "availableSlots": 5,
      "isFull": false
    },
    {
      "date": "2026-08-03",
      "isWorkingDay": false,
      "totalSlots": 0,
      "availableSlots": 0,
      "isFull": false
    },
    {
      "date": "2026-08-04",
      "isWorkingDay": true,
      "totalSlots": 12,
      "availableSlots": 0,
      "isFull": true
    }
  ],
  "error": null,
  "meta": null
}
```

> **للفرونت:** لوّن اليوم رمادي لو `isWorkingDay = false`، وأحمر/معطّل لو `isFull = true`، وأخضر لو `availableSlots > 0`.

---

### 6.6 المواعيد المتاحة في يوم معين

```
GET /api/patient/v1/doctors/{doctorId}/slots
```

**Query Parameters**

| المعامل    | النوع                   | إلزامي | الوصف         |
| ---------- | ----------------------- | ------ | ------------- |
| `branchId` | `int`                   | ✅     | الفرع         |
| `date`     | `string` (`yyyy-MM-dd`) | ✅     | اليوم المطلوب |

**Response `200` — `DoctorSlotsDto`**

| الحقل                 | النوع       | الوصف          |
| --------------------- | ----------- | -------------- |
| `doctorId`            | `int`       | —              |
| `branchId`            | `int`       | —              |
| `date`                | `string`    | التاريخ        |
| `slotDurationMinutes` | `int`       | مدة الموعد     |
| `slots`               | `SlotDto[]` | قائمة المواعيد |

**`SlotDto`**

| الحقل               | النوع              | الوصف                                     |
| ------------------- | ------------------ | ----------------------------------------- |
| `fromTime`          | `string` (`HH:mm`) | بداية الموعد                              |
| `toTime`            | `string` (`HH:mm`) | نهاية الموعد                              |
| `isAvailable`       | `bool`             | متاح للحجز؟                               |
| `unavailableReason` | `string \| null`   | `booked` \| `past` \| `full` \| `blocked` |

```json
{
  "ok": true,
  "data": {
    "doctorId": 7,
    "branchId": 1,
    "date": "2026-08-02",
    "slotDurationMinutes": 20,
    "slots": [
      {
        "fromTime": "10:00",
        "toTime": "10:20",
        "isAvailable": false,
        "unavailableReason": "booked"
      },
      {
        "fromTime": "10:20",
        "toTime": "10:40",
        "isAvailable": true,
        "unavailableReason": null
      },
      {
        "fromTime": "10:40",
        "toTime": "11:00",
        "isAvailable": true,
        "unavailableReason": null
      }
    ]
  },
  "error": null,
  "meta": null
}
```

> **مهم جداً للفرونت:** النتيجة دي **مش مضمونة**. ممكن حد يحجز نفس السلوت في نفس اللحظة.
> لازم تتعامل مع خطأ `409 SLOT_NOT_AVAILABLE` عند الحجز وتعمل refresh للقائمة.

---

## 7. Endpoints — الحجز

### 7.1 إنشاء حجز

```
POST /api/patient/v1/reservations
```

**Auth:** ✅ | **Content-Type:** `application/json`

**Request Body — `CreateReservationRequest`**

| الحقل            | النوع                   | إلزامي | Validation                         |
| ---------------- | ----------------------- | ------ | ---------------------------------- |
| `doctorId`       | `int`                   | ✅     | > 0                                |
| `branchId`       | `int`                   | ✅     | > 0                                |
| `visitDate`      | `string` (`yyyy-MM-dd`) | ✅     | مش في الماضي، ≤ 60 يوم من النهاردة |
| `fromTime`       | `string` (`HH:mm`)      | ✅     | لازم يطابق سلوت متاح               |
| `toTime`         | `string` (`HH:mm`)      | ✅     | لازم يطابق نهاية السلوت            |
| `notes`          | `string`                | ⬜     | ≤ 500 حرف — شكوى المريض            |
| `idempotencyKey` | `string` (GUID)         | ✅     | **مهم** — يمنع الحجز المكرر        |

```json
{
  "doctorId": 7,
  "branchId": 1,
  "visitDate": "2026-08-02",
  "fromTime": "10:20",
  "toTime": "10:40",
  "notes": "صداع مستمر من أسبوع",
  "idempotencyKey": "c4a1e9d2-77b3-4f61-9a8e-2d5f0c8b3a17"
}
```

> **`idempotencyKey`:** التطبيق بيولّد GUID جديد **لما المستخدم يفتح شاشة التأكيد**، ويبعت نفس القيمة لو أعاد المحاولة بعد فشل شبكة.
> لو السيرفر شاف نفس المفتاح خلال 24 ساعة، بيرجّع نفس الحجز الأصلي بـ `200` بدل ما يعمل حجز جديد.

**Response `200/201` — `ReservationDto`**

| الحقل                | النوع                   | الوصف                               |
| -------------------- | ----------------------- | ----------------------------------- |
| `id`                 | `int`                   | معرّف الحجز                         |
| `reservationCode`    | `string`                | كود للعرض — مثال `RS-000318`        |
| `doctorId`           | `int`                   | —                                   |
| `doctorName`         | `string`                | اسم الدكتور                         |
| `doctorImageUrl`     | `string \| null`        | صورة الدكتور                        |
| `specialtyName`      | `string \| null`        | التخصص                              |
| `branchId`           | `int`                   | —                                   |
| `branchName`         | `string`                | اسم الفرع                           |
| `branchAddress`      | `string \| null`        | عنوان الفرع                         |
| `visitDate`          | `string` (`yyyy-MM-dd`) | تاريخ الزيارة                       |
| `fromTime`           | `string` (`HH:mm`)      | من                                  |
| `toTime`             | `string` (`HH:mm`)      | إلى                                 |
| `status`             | `int`                   | من enum `ReservationStatus` (§11.2) |
| `statusName`         | `string`                | الاسم المترجم                       |
| `notes`              | `string \| null`        | ملاحظات المريض                      |
| `canCancel`          | `bool`                  | يقدر يلغي دلوقتي؟                   |
| `canReschedule`      | `bool`                  | يقدر يعدّل الموعد؟                  |
| `cancellationReason` | `string \| null`        | سبب الإلغاء لو ملغي                 |
| `createdAt`          | `DateTime` (UTC)        | وقت الحجز                           |

```json
{
  "ok": true,
  "data": {
    "id": 318,
    "reservationCode": "RS-000318",
    "doctorId": 7,
    "doctorName": "د. سارة إبراهيم",
    "doctorImageUrl": null,
    "specialtyName": "أطفال",
    "branchId": 1,
    "branchName": "فرع المعادي",
    "branchAddress": "١٥ شارع ٩، المعادي",
    "visitDate": "2026-08-02",
    "fromTime": "10:20",
    "toTime": "10:40",
    "status": 1,
    "statusName": "قيد الانتظار",
    "notes": "صداع مستمر من أسبوع",
    "canCancel": true,
    "canReschedule": true,
    "cancellationReason": null,
    "createdAt": "2026-07-26T11:42:10Z"
  },
  "error": null,
  "meta": null
}
```

**الأخطاء**

| Status | `error.code`              | المعنى                                  |
| ------ | ------------------------- | --------------------------------------- |
| `409`  | `SLOT_NOT_AVAILABLE`      | الموعد اتحجز — اعمل refresh للسلوتس     |
| `409`  | `DUPLICATE_RESERVATION`   | عنده حجز في نفس اليوم مع نفس الدكتور    |
| `409`  | `OVERLAPPING_RESERVATION` | عنده حجز تاني في نفس التوقيت            |
| `400`  | `MAX_ACTIVE_RESERVATIONS` | وصل للحد الأقصى (3 حجوزات مفتوحة)       |
| `400`  | `DATE_IN_PAST`            | التاريخ فات                             |
| `400`  | `DATE_TOO_FAR`            | أبعد من 60 يوم                          |
| `404`  | `DOCTOR_NOT_FOUND`        | الدكتور مش موجود أو مش شغال في الفرع ده |
| `400`  | `DOCTOR_NOT_WORKING`      | الدكتور مش بيشتغل في اليوم ده           |
| `400`  | `DAY_FULL`                | العدد اكتمل لليوم ده                    |
| `422`  | `VALIDATION_ERROR`        | خطأ في البيانات (شوف `error.fields`)    |

---

### 7.2 قائمة الحجوزات

```
GET /api/patient/v1/reservations
```

**Query Parameters**

| المعامل    | النوع    | إلزامي | افتراضي    | القيم                |
| ---------- | -------- | ------ | ---------- | -------------------- |
| `scope`    | `string` | ⬜     | `upcoming` | `upcoming` \| `past` |
| `page`     | `int`    | ⬜     | `1`        | —                    |
| `pageSize` | `int`    | ⬜     | `20`       | حد أقصى `50`         |

**Response `200` — `ReservationDto[]` + `meta`**

الترتيب: `upcoming` تصاعدي بالتاريخ، الباقي تنازلي.

---

### 7.3 تفاصيل حجز

```
GET /api/patient/v1/reservations/{reservationId}
```

**Response `200` — `ReservationDto`**

**الأخطاء:** `404 RESERVATION_NOT_FOUND` — كمان لو الحجز بتاع مريض تاني (عشان مانكشفش وجوده)

---

### 7.4 إلغاء حجز

```
POST /api/patient/v1/reservations/{reservationId}/cancel
```

**Request Body — `CancelReservationRequest`**

| الحقل    | النوع    | إلزامي | Validation |
| -------- | -------- | ------ | ---------- |
| `reason` | `string` | ⬜     | ≤ 300 حرف  |

```json
{ "reason": "ظرف طارئ" }
```

**Response `200` — `ReservationDto`** (بحالة ملغي)

**الأخطاء**

| Status | `error.code`                  | المعنى                         |
| ------ | ----------------------------- | ------------------------------ |
| `400`  | `CANCEL_WINDOW_PASSED`        | باقي أقل من 24 ساعة على الموعد |
| `400`  | `RESERVATION_NOT_CANCELLABLE` | الحالة الحالية متسمحش بالإلغاء |
| `404`  | `RESERVATION_NOT_FOUND`       | مش موجود                       |

---

### 7.5 تعديل موعد الحجز

```
POST /api/patient/v1/reservations/{reservationId}/reschedule
```

**Request Body — `RescheduleReservationRequest`**

| الحقل            | النوع                   | إلزامي |
| ---------------- | ----------------------- | ------ |
| `visitDate`      | `string` (`yyyy-MM-dd`) | ✅     |
| `fromTime`       | `string` (`HH:mm`)      | ✅     |
| `toTime`         | `string` (`HH:mm`)      | ✅     |
| `idempotencyKey` | `string` (GUID)         | ✅     |

**Response `200` — `ReservationDto`**

**الأخطاء:** نفس أخطاء §7.1 + `400 RESCHEDULE_LIMIT_REACHED` (حد أقصى مرتين)

---

## 8. Endpoints — الملف الطبي (EMR) — قراءة فقط

> ⚠️ **كل الـ endpoints هنا `GET` فقط.** المريض **لا يستطيع** التعديل على أي بيانات طبية.
> السيرفر بيفلتر تلقائياً بالمريض من التوكن — **لا ترسل `patientId` في أي request**.

### 8.1 ملخص الملف الطبي (شاشة EMR الرئيسية)

```
GET /api/patient/v1/emr/summary
```

**Response `200` — `EmrSummaryDto`**

| الحقل                 | النوع                           | الوصف                  |
| --------------------- | ------------------------------- | ---------------------- |
| `visitsCount`         | `int`                           | عدد الزيارات           |
| `prescriptionsCount`  | `int`                           | عدد الروشتات           |
| `labRequestsCount`    | `int`                           | طلبات التحاليل         |
| `radRequestsCount`    | `int`                           | طلبات الأشعة           |
| `reportsCount`        | `int`                           | التقارير الطبية        |
| `attachmentsCount`    | `int`                           | المرفقات               |
| `pendingResultsCount` | `int`                           | طلبات محتاجة رفع نتيجة |
| `lastVisitDate`       | `string \| null` (`yyyy-MM-dd`) | آخر زيارة              |
| `nextFollowUpDate`    | `string \| null` (`yyyy-MM-dd`) | المتابعة القادمة       |

---

### 8.2 الزيارات

```
GET /api/patient/v1/emr/visits
```

**Query:** `page`, `pageSize`, `from` (`yyyy-MM-dd`)، `to` (`yyyy-MM-dd`)

**Response `200` — `VisitListItemDto[]` + `meta`**

| الحقل             | النوع                      | الوصف                         |
| ----------------- | -------------------------- | ----------------------------- |
| `id`              | `int`                      | معرّف الزيارة                 |
| `visitCode`       | `string \| null`           | كود الزيارة                   |
| `visitDate`       | `string` (`yyyy-MM-dd`)    | تاريخ الزيارة                 |
| `visitTime`       | `string \| null` (`HH:mm`) | وقت الزيارة                   |
| `doctorName`      | `string`                   | اسم الدكتور                   |
| `specialtyName`   | `string \| null`           | التخصص                        |
| `branchName`      | `string`                   | الفرع                         |
| `status`          | `int`                      | من enum `VisitStatus` (§11.1) |
| `statusName`      | `string`                   | الاسم المترجم                 |
| `hasPrescription` | `bool`                     | فيها روشتة؟                   |
| `hasLabRequests`  | `bool`                     | فيها تحاليل؟                  |
| `hasRadRequests`  | `bool`                     | فيها أشعة؟                    |
| `hasReport`       | `bool`                     | فيها تقرير؟                   |

---

### 8.3 تفاصيل زيارة

```
GET /api/patient/v1/emr/visits/{visitId}
```

**Response `200` — `VisitDetailsDto`**

كل حقول `VisitListItemDto` بالإضافة إلى:

| الحقل           | النوع                         | الوصف     |
| --------------- | ----------------------------- | --------- |
| `complaint`     | `string \| null`              | الشكوى    |
| `diagnoses`     | `DiagnosisItemDto[]`          | التشخيصات |
| `prescriptions` | `PrescriptionListItemDto[]`   | الروشتات  |
| `labRequests`   | `MedicalRequestListItemDto[]` | التحاليل  |
| `radRequests`   | `MedicalRequestListItemDto[]` | الأشعة    |
| `instructions`  | `MedicalRequestListItemDto[]` | التعليمات |
| `followUp`      | `FollowUpDto \| null`         | المتابعة  |

**`DiagnosisItemDto`**

| الحقل     | النوع            | الوصف           |
| --------- | ---------------- | --------------- |
| `id`      | `int`            | —               |
| `name`    | `string`         | اسم التشخيص     |
| `icdCode` | `string \| null` | كود ICD-11      |
| `isFinal` | `bool`           | نهائي ولا مبدئي |

---

### 8.4 الروشتات

```
GET /api/patient/v1/emr/prescriptions
```

**Query:** `page`, `pageSize`, `visitId` (`int?`)

**Response `200` — `PrescriptionListItemDto[]` + `meta`**

| الحقل            | النوع                           | الوصف         |
| ---------------- | ------------------------------- | ------------- |
| `id`             | `int`                           | —             |
| `visitId`        | `int?`                          | الزيارة       |
| `visitDate`      | `string \| null` (`yyyy-MM-dd`) | تاريخ الزيارة |
| `doctorName`     | `string`                        | الدكتور       |
| `medicinesCount` | `int`                           | عدد الأدوية   |
| `createdAt`      | `DateTime` (UTC)                | تاريخ الروشتة |

---

### 8.5 تفاصيل روشتة

```
GET /api/patient/v1/emr/prescriptions/{prescriptionId}
```

**Response `200` — `PrescriptionDetailsDto`**

| الحقل            | النوع                       | الوصف               |
| ---------------- | --------------------------- | ------------------- |
| `id`             | `int`                       | —                   |
| `visitId`        | `int?`                      | —                   |
| `visitDate`      | `string \| null`            | تاريخ الزيارة       |
| `doctorName`     | `string`                    | الدكتور             |
| `recommendation` | `string \| null`            | توصيات عامة         |
| `followUpAfter`  | `string \| null`            | مثال: `بعد أسبوعين` |
| `createdAt`      | `DateTime` (UTC)            | —                   |
| `medicines`      | `PrescriptionMedicineDto[]` | الأدوية             |

**`PrescriptionMedicineDto`**

| الحقل           | النوع            | الوصف                                  |
| --------------- | ---------------- | -------------------------------------- |
| `id`            | `int`            | —                                      |
| `medicineName`  | `string`         | اسم الدواء                             |
| `doseText`      | `string`         | الجرعة مجمّعة للعرض — مثال: `قرص واحد` |
| `frequencyText` | `string`         | التكرار — مثال: `٣ مرات يومياً`        |
| `durationText`  | `string`         | المدة — مثال: `٧ أيام`                 |
| `routeName`     | `string \| null` | طريقة الاستخدام — مثال: `عن طريق الفم` |
| `mealTimeName`  | `string \| null` | علاقته بالأكل — مثال: `بعد الأكل`      |
| `notes`         | `string \| null` | ملاحظات                                |

> **ملاحظة للفرونت:** الحقول اللي بتنتهي بـ `Text` جاهزة للعرض مباشرة — **متعملش أي حسابات عليها**.

```json
{
  "ok": true,
  "data": {
    "id": 91,
    "visitId": 412,
    "visitDate": "2026-07-20",
    "doctorName": "د. سارة إبراهيم",
    "recommendation": "راحة تامة وشرب سوائل",
    "followUpAfter": "بعد أسبوعين",
    "createdAt": "2026-07-20T12:05:00Z",
    "medicines": [
      {
        "id": 501,
        "medicineName": "Panadol Extra",
        "doseText": "قرص واحد",
        "frequencyText": "٣ مرات يومياً",
        "durationText": "٧ أيام",
        "routeName": "عن طريق الفم",
        "mealTimeName": "بعد الأكل",
        "notes": null
      }
    ]
  },
  "error": null,
  "meta": null
}
```

---

### 8.6 طلبات التحاليل والأشعة والتعليمات

```
GET /api/patient/v1/emr/requests
```

**Query Parameters**

| المعامل    | النوع  | إلزامي | القيم                                   |
| ---------- | ------ | ------ | --------------------------------------- |
| `type`     | `int`  | ✅     | `1` = تحاليل، `2` = أشعة، `3` = تعليمات |
| `page`     | `int`  | ⬜     | —                                       |
| `pageSize` | `int`  | ⬜     | —                                       |
| `visitId`  | `int?` | ⬜     | —                                       |

**Response `200` — `MedicalRequestListItemDto[]` + `meta`**

| الحقل             | النوع                           | الوصف                           |
| ----------------- | ------------------------------- | ------------------------------- |
| `id`              | `int`                           | معرّف الطلب                     |
| `type`            | `int`                           | نوع الطلب                       |
| `typeName`        | `string`                        | الاسم المترجم                   |
| `visitId`         | `int?`                          | الزيارة                         |
| `visitDate`       | `string \| null` (`yyyy-MM-dd`) | تاريخها                         |
| `doctorName`      | `string`                        | الدكتور الطالب                  |
| `itemNames`       | `string[]`                      | أسماء التحاليل/الأشعات المطلوبة |
| `notes`           | `string \| null`                | ملاحظات الدكتور                 |
| `requestedAt`     | `DateTime` (UTC)                | تاريخ الطلب                     |
| `resultsCount`    | `int`                           | عدد النتائج المرفوعة            |
| `canUploadResult` | `bool`                          | مسموح يرفع نتيجة؟               |

---

### 8.7 تفاصيل طلب

```
GET /api/patient/v1/emr/requests/{requestId}
```

**Response `200` — `MedicalRequestDetailsDto`**

كل حقول `MedicalRequestListItemDto` بالإضافة إلى:

| الحقل     | النوع                     | الوصف                            |
| --------- | ------------------------- | -------------------------------- |
| `items`   | `MedicalRequestItemDto[]` | تفاصيل العناصر                   |
| `results` | `RequestResultDto[]`      | النتائج المرفوعة (شكلها في §9.3) |

**`MedicalRequestItemDto`**

| الحقل   | النوع            | الوصف              |
| ------- | ---------------- | ------------------ |
| `id`    | `int`            | —                  |
| `name`  | `string`         | اسم التحليل/الأشعة |
| `notes` | `string \| null` | ملاحظات على العنصر |

---

### 8.8 التشخيصات

```
GET /api/patient/v1/emr/diagnoses
```

**Query:** `page`, `pageSize`

**Response `200` — `PatientDiagnosisDto[]` + `meta`**

| الحقل        | النوع            | الوصف       |
| ------------ | ---------------- | ----------- |
| `id`         | `int`            | —           |
| `name`       | `string`         | اسم التشخيص |
| `icdCode`    | `string \| null` | كود ICD-11  |
| `isFinal`    | `bool`           | نهائي؟      |
| `visitId`    | `int?`           | الزيارة     |
| `visitDate`  | `string \| null` | تاريخها     |
| `doctorName` | `string`         | الدكتور     |

---

### 8.9 التقارير الطبية

```
GET /api/patient/v1/emr/reports
```

**Response `200` — `MedicalReportListItemDto[]` + `meta`**

| الحقل        | النوع            | الوصف         |
| ------------ | ---------------- | ------------- |
| `id`         | `int`            | —             |
| `title`      | `string`         | عنوان التقرير |
| `visitId`    | `int?`           | الزيارة       |
| `visitDate`  | `string \| null` | تاريخها       |
| `doctorName` | `string`         | الدكتور       |
| `createdAt`  | `DateTime` (UTC) | تاريخ الإصدار |

```
GET /api/patient/v1/emr/reports/{reportId}
```

**Response `200` — `MedicalReportDetailsDto`**

كل حقول القائمة + :

| الحقل         | النوع    | الوصف                    |
| ------------- | -------- | ------------------------ |
| `contentHtml` | `string` | محتوى التقرير بصيغة HTML |
| `branchName`  | `string` | الفرع                    |

> **للفرونت:** اعرض `contentHtml` في `WebView` أو محوّل HTML→Label. **مافيهوش JavaScript** — HTML بسيط منسّق فقط.

---

### 8.10 المرفقات

```
GET /api/patient/v1/emr/attachments
```

**Query:** `page`, `pageSize`, `visitId` (`int?`)

**Response `200` — `AttachmentListItemDto[]` + `meta`**

| الحقل            | النوع                 | الوصف                |
| ---------------- | --------------------- | -------------------- |
| `id`             | `int`                 | معرّف المرفق         |
| `name`           | `string`              | اسم المرفق           |
| `visitId`        | `int?`                | الزيارة              |
| `visitDate`      | `string \| null`      | تاريخها              |
| `uploadedBySelf` | `bool`                | المريض هو اللي رفعه؟ |
| `createdAt`      | `DateTime` (UTC)      | —                    |
| `files`          | `AttachmentFileDto[]` | الملفات              |

**`AttachmentFileDto`**

| الحقل         | النوع    | الوصف                             |
| ------------- | -------- | --------------------------------- |
| `id`          | `int`    | معرّف الملف                       |
| `fileName`    | `string` | اسم الملف                         |
| `extension`   | `string` | الامتداد بدون نقطة — `pdf`, `jpg` |
| `sizeBytes`   | `long`   | الحجم                             |
| `downloadUrl` | `string` | المسار النسبي للتحميل             |

---

### 8.11 تحميل ملف مرفق

```
GET /api/patient/v1/emr/attachments/{attachmentId}/files/{fileId}/download
```

**Auth:** ✅
**Response:** **الملف الخام** (مش envelope!)

| الهيدر في الرد        | القيمة                                              |
| --------------------- | --------------------------------------------------- |
| `Content-Type`        | نوع الملف الحقيقي — `application/pdf`, `image/jpeg` |
| `Content-Disposition` | `attachment; filename="result.pdf"`                 |
| `Content-Length`      | حجم الملف                                           |

**الأخطاء** (دي بترجع envelope عادي)

| Status | `error.code`         |
| ------ | -------------------- |
| `404`  | `FILE_NOT_FOUND`     |
| `403`  | `FILE_ACCESS_DENIED` |

---

### 8.12 المتابعات

```
GET /api/patient/v1/emr/follow-ups
```

**Response `200` — `FollowUpDto[]` + `meta`**

| الحقل          | النوع                           | الوصف                                  |
| -------------- | ------------------------------- | -------------------------------------- |
| `id`           | `int`                           | —                                      |
| `visitId`      | `int?`                          | الزيارة                                |
| `visitDate`    | `string \| null`                | تاريخها                                |
| `doctorName`   | `string`                        | الدكتور                                |
| `followUpDate` | `string \| null` (`yyyy-MM-dd`) | تاريخ المتابعة                         |
| `followUpText` | `string`                        | نص للعرض — مثال: `متابعة بعد ٣ أسابيع` |
| `notes`        | `string \| null`                | ملاحظات                                |
| `isDue`        | `bool`                          | حان موعدها؟                            |

---

### 8.13 التعليمات الطبية

```
GET /api/patient/v1/emr/instructions
```

**Response `200` — `MedicalRequestListItemDto[]`** (نفس شكل §8.6 بـ `type = 3`)

---

## 9. Endpoints — رفع نتائج التحاليل والأشعة

### 9.1 الطلبات المعلّقة

```
GET /api/patient/v1/requests/pending
```

**Auth:** ✅

**Response `200` — `PendingRequestDto[]`**

| الحقل              | النوع            | الوصف                 |
| ------------------ | ---------------- | --------------------- |
| `id`               | `int`            | معرّف الطلب           |
| `type`             | `int`            | `1` تحاليل / `2` أشعة |
| `typeName`         | `string`         | الاسم المترجم         |
| `itemNames`        | `string[]`       | المطلوب               |
| `doctorName`       | `string`         | الدكتور               |
| `visitDate`        | `string \| null` | تاريخ الزيارة         |
| `requestedAt`      | `DateTime` (UTC) | تاريخ الطلب           |
| `daysSinceRequest` | `int`            | عدد الأيام من الطلب   |
| `resultsCount`     | `int`            | نتائج مرفوعة          |

---

### 9.2 رفع نتيجة

```
POST /api/patient/v1/requests/{requestId}/results
```

**Auth:** ✅
**Content-Type:** `multipart/form-data`

**Form Fields**

| الحقل  | النوع    | إلزامي | القيود                |
| ------ | -------- | ------ | --------------------- |
| `file` | `binary` | ✅     | ملف واحد فقط في الطلب |
| `note` | `string` | ⬜     | ≤ 300 حرف             |

**قيود الملف**

| القيد               | القيمة                              |
| ------------------- | ----------------------------------- |
| الامتدادات المسموحة | `pdf`, `jpg`, `jpeg`, `png` **فقط** |
| الحد الأقصى للحجم   | **10 MB** (10,485,760 bytes)        |
| عدد الملفات لكل طلب | حد أقصى **10**                      |

> **الفرونت لازم يتحقق من الامتداد والحجم قبل الرفع** ويعرض رسالة واضحة بدل ما يستنى رد السيرفر.

**مثال Request**

```http
POST /api/patient/v1/requests/205/results HTTP/1.1
X-Device-Id: 8f14e45f-ceea-467a-9f2e-3b1a5c7d9e01
Authorization: Bearer eyJhbGci...
Accept-Language: ar
X-Platform: android
X-App-Version: 1.0.0
Content-Type: multipart/form-data; boundary=----Boundary

------Boundary
Content-Disposition: form-data; name="file"; filename="cbc_result.pdf"
Content-Type: application/pdf

<binary>
------Boundary
Content-Disposition: form-data; name="note"

نتيجة صورة الدم من معمل المختبر
------Boundary--
```

**Response `200/201` — `RequestResultDto`**

**الأخطاء**

| Status | `error.code`                    | المعنى                     |
| ------ | ------------------------------- | -------------------------- |
| `413`  | `FILE_TOO_LARGE`                | أكبر من 10 ميجا            |
| `415`  | `FILE_TYPE_NOT_ALLOWED`         | امتداد مرفوض               |
| `400`  | `MAX_RESULTS_REACHED`           | وصل لـ 10 ملفات            |
| `400`  | `REQUEST_NOT_ACCEPTING_RESULTS` | الطلب اتقفل أو اتراجع      |
| `404`  | `REQUEST_NOT_FOUND`             | الطلب مش موجود أو مش بتاعه |

---

### 9.3 عرض النتائج المرفوعة

```
GET /api/patient/v1/requests/{requestId}/results
```

**Response `200` — `RequestResultDto[]`**

| الحقل              | النوع            | الوصف                                  |
| ------------------ | ---------------- | -------------------------------------- |
| `id`               | `int`            | معرّف النتيجة                          |
| `medicalRequestId` | `int`            | الطلب                                  |
| `fileName`         | `string`         | اسم الملف                              |
| `extension`        | `string`         | الامتداد                               |
| `sizeBytes`        | `long`           | الحجم                                  |
| `note`             | `string \| null` | ملاحظة المريض                          |
| `reviewStatus`     | `int`            | من enum `ResultReviewStatus` (§11.4)   |
| `reviewStatusName` | `string`         | الاسم المترجم                          |
| `reviewNote`       | `string \| null` | رد العيادة                             |
| `uploadedAt`       | `DateTime` (UTC) | وقت الرفع                              |
| `canDelete`        | `bool`           | يقدر يمسحه؟ (بس لو `reviewStatus = 1`) |
| `downloadUrl`      | `string`         | مسار التحميل النسبي                    |

```json
{
  "ok": true,
  "data": [
    {
      "id": 77,
      "medicalRequestId": 205,
      "fileName": "cbc_result.pdf",
      "extension": "pdf",
      "sizeBytes": 248310,
      "note": "نتيجة صورة الدم",
      "reviewStatus": 1,
      "reviewStatusName": "في انتظار المراجعة",
      "reviewNote": null,
      "uploadedAt": "2026-07-26T09:14:00Z",
      "canDelete": true,
      "downloadUrl": "/api/patient/v1/requests/205/results/77/download"
    }
  ],
  "error": null,
  "meta": null
}
```

---

### 9.4 تحميل نتيجة

```
GET /api/patient/v1/requests/{requestId}/results/{resultId}/download
```

**Response:** الملف الخام (زي §8.11)

---

### 9.5 حذف نتيجة

```
DELETE /api/patient/v1/requests/{requestId}/results/{resultId}
```

**Response `200`**

```json
{ "ok": true, "data": { "deleted": true }, "error": null, "meta": null }
```

**الأخطاء**

| Status | `error.code`              | المعنى                        |
| ------ | ------------------------- | ----------------------------- |
| `400`  | `RESULT_ALREADY_REVIEWED` | العيادة راجعته — مينفعش يتمسح |
| `404`  | `RESULT_NOT_FOUND`        | مش موجود                      |

---

## 10. Endpoints — الإشعارات

### 10.1 تسجيل توكن الإشعارات

```
POST /api/patient/v1/notifications/register-token
```

**Request Body — `RegisterPushTokenRequest`**

| الحقل       | النوع    | إلزامي | الوصف             |
| ----------- | -------- | ------ | ----------------- |
| `pushToken` | `string` | ✅     | FCM أو APNs token |
| `provider`  | `string` | ✅     | `fcm` أو `apns`   |

**Response `200`**

```json
{ "ok": true, "data": { "registered": true }, "error": null, "meta": null }
```

> **الفرونت لازم ينادي الـ endpoint ده:**
>
> 1. بعد نجاح الـ bind أو الـ session
> 2. كل مرة الـ push token يتغيّر

---

### 10.2 قائمة الإشعارات

```
GET /api/patient/v1/notifications
```

**Query:** `page`, `pageSize`, `unreadOnly` (`bool`, افتراضي `false`)

**Response `200` — `NotificationDto[]` + `meta`**

| الحقل         | النوع            | الوصف                |
| ------------- | ---------------- | -------------------- |
| `id`          | `int`            | —                    |
| `title`       | `string`         | العنوان              |
| `body`        | `string`         | النص                 |
| `type`        | `string`         | نوع الإشعار (§10.5)  |
| `referenceId` | `int?`           | معرّف العنصر المرتبط |
| `isRead`      | `bool`           | مقروء؟               |
| `createdAt`   | `DateTime` (UTC) | —                    |

---

### 10.3 عدد غير المقروء

```
GET /api/patient/v1/notifications/unread-count
```

**Response `200`**

```json
{ "ok": true, "data": { "count": 3 }, "error": null, "meta": null }
```

---

### 10.4 تعليم كمقروء

```
POST /api/patient/v1/notifications/{notificationId}/read
POST /api/patient/v1/notifications/read-all
```

**Response `200`:** `{ "ok": true, "data": { "updated": 1 }, ... }`

---

### 10.5 أنواع الإشعارات و الـ Push Payload

| `type`                  | المعنى                         | `referenceId` يشير لـ |
| ----------------------- | ------------------------------ | --------------------- |
| `reservation_confirmed` | الحجز اتأكد                    | `reservationId`       |
| `reservation_cancelled` | الحجز اتلغى من العيادة         | `reservationId`       |
| `reservation_reminder`  | تذكير قبل الموعد بـ 24 ساعة    | `reservationId`       |
| `prescription_ready`    | روشتة جديدة                    | `prescriptionId`      |
| `report_ready`          | تقرير جديد                     | `reportId`            |
| `result_reviewed`       | العيادة راجعت النتيجة المرفوعة | `resultId`            |
| `follow_up_due`         | موعد المتابعة قرب              | `followUpId`          |
| `general`               | إشعار عام                      | `null`                |

**شكل الـ Push Notification data payload:**

```json
{
  "type": "reservation_reminder",
  "referenceId": "318",
  "notificationId": "1204"
}
```

> **للفرونت:** استخدم `type` + `referenceId` للتنقل للشاشة الصحيحة عند الضغط على الإشعار (deep linking).

---

## 11. الـ Enums

> **قاعدة:** كل حقل enum بيتبعت كـ `int` + معاه حقل `{name}Name` فيه النص المترجم.
> **اعرض الـ `Name` واستخدم الـ `int` في المنطق.**

### 11.1 VisitStatus

| القيمة | الاسم       | الوصف |
| ------ | ----------- | ----- |
| `1`    | `New`       | جديدة |
| `2`    | `Confirmed` | مؤكدة |
| `3`    | `Arrived`   | حضر   |
| `4`    | `Done`      | تمت   |
| `5`    | `Cancelled` | ملغاة |

### 11.2 ReservationStatus

| القيمة | الاسم       | الوصف        | `canCancel` |
| ------ | ----------- | ------------ | ----------- |
| `1`    | `Pending`   | قيد الانتظار | ✅          |
| `2`    | `Confirmed` | مؤكد         | ✅          |
| `3`    | `Arrived`   | حضر          | ❌          |
| `4`    | `Completed` | تم الكشف     | ❌          |
| `5`    | `Cancelled` | ملغي         | ❌          |
| `6`    | `NoShow`    | لم يحضر      | ❌          |

> **لا تحسب `canCancel` بنفسك** — السيرفر بيرجّعه جاهز في `ReservationDto`.

### 11.3 MedicalRequestType

| القيمة | الاسم                  |
| ------ | ---------------------- |
| `1`    | تحاليل (Labs)          |
| `2`    | أشعة (Rads)            |
| `3`    | تعليمات (Instructions) |

### 11.4 ResultReviewStatus

| القيمة | الاسم                | `canDelete` |
| ------ | -------------------- | ----------- |
| `1`    | في انتظار المراجعة   | ✅          |
| `2`    | تمت المراجعة         | ❌          |
| `3`    | مرفوض (ملف غير واضح) | ❌          |

### 11.5 Gender

| القيمة | الاسم |
| ------ | ----- |
| `1`    | ذكر   |
| `2`    | أنثى  |

---

## 12. قواعد أمان إلزامية

| القاعدة                                                           | السبب                                                                                       |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| **لا ترسل `patientId` في أي request**                             | السيرفر بياخده من التوكن. أي request فيه `patientId` هيترفض بـ `400 PATIENT_ID_NOT_ALLOWED` |
| **لا تستخدم أي endpoint خارج `/api/patient/v1/`**                 | باقي الـ API بتاع موظفي العيادة ومحمي بتوكن مختلف                                           |
| **خزّن الـ `deviceId` والـ `accessToken` في `SecureStorage` فقط** | مش `Preferences` ولا ملفات                                                                  |
| **لا تسجّل التوكن ولا الـ `deviceId` في اللوج**                   | حتى في debug — الـ `deviceId` بيفتح الجلسة                                                  |
| **فعّل HTTPS فقط**                                                | امنع cleartext traffic في `AndroidManifest` و `Info.plist`                                  |
| **امسح الـ `accessToken` عند `DEVICE_REVOKED`**                   | العيادة ألغت الوصول. **احتفظ بالـ `deviceId`**                                              |
| **لا تعرض كود المريض في مكان مكشوف**                              | الكود متسلسل ويمكن تخمينه                                                                   |

---

## 13. جدول Endpoints كامل (مرجع سريع)

| #   | Method | Route                                         | Auth | القسم |
| --- | ------ | --------------------------------------------- | ---- | ----- |
| 1   | POST   | `/device/bind`                                | ❌   | §5.1  |
| 2   | POST   | `/device/session`                             | ❌   | §5.2  |
| 3   | POST   | `/device/unbind`                              | ✅   | §5.3  |
| 4   | GET    | `/me`                                         | ✅   | §5.4  |
| 5   | PUT    | `/me/contact`                                 | ✅   | §5.5  |
| 6   | GET    | `/branches`                                   | ✅   | §6.1  |
| 7   | GET    | `/specialties`                                | ✅   | §6.2  |
| 8   | GET    | `/doctors`                                    | ✅   | §6.3  |
| 9   | GET    | `/doctors/{id}`                               | ✅   | §6.4  |
| 10  | GET    | `/doctors/{id}/available-days`                | ✅   | §6.5  |
| 11  | GET    | `/doctors/{id}/slots`                         | ✅   | §6.6  |
| 12  | POST   | `/reservations`                               | ✅   | §7.1  |
| 13  | GET    | `/reservations`                               | ✅   | §7.2  |
| 14  | GET    | `/reservations/{id}`                          | ✅   | §7.3  |
| 15  | POST   | `/reservations/{id}/cancel`                   | ✅   | §7.4  |
| 16  | POST   | `/reservations/{id}/reschedule`               | ✅   | §7.5  |
| 17  | GET    | `/emr/summary`                                | ✅   | §8.1  |
| 18  | GET    | `/emr/visits`                                 | ✅   | §8.2  |
| 19  | GET    | `/emr/visits/{id}`                            | ✅   | §8.3  |
| 20  | GET    | `/emr/prescriptions`                          | ✅   | §8.4  |
| 21  | GET    | `/emr/prescriptions/{id}`                     | ✅   | §8.5  |
| 22  | GET    | `/emr/requests`                               | ✅   | §8.6  |
| 23  | GET    | `/emr/requests/{id}`                          | ✅   | §8.7  |
| 24  | GET    | `/emr/diagnoses`                              | ✅   | §8.8  |
| 25  | GET    | `/emr/reports`                                | ✅   | §8.9  |
| 26  | GET    | `/emr/reports/{id}`                           | ✅   | §8.9  |
| 27  | GET    | `/emr/attachments`                            | ✅   | §8.10 |
| 28  | GET    | `/emr/attachments/{aId}/files/{fId}/download` | ✅   | §8.11 |
| 29  | GET    | `/emr/follow-ups`                             | ✅   | §8.12 |
| 30  | GET    | `/emr/instructions`                           | ✅   | §8.13 |
| 31  | GET    | `/requests/pending`                           | ✅   | §9.1  |
| 32  | POST   | `/requests/{id}/results`                      | ✅   | §9.2  |
| 33  | GET    | `/requests/{id}/results`                      | ✅   | §9.3  |
| 34  | GET    | `/requests/{id}/results/{rId}/download`       | ✅   | §9.4  |
| 35  | DELETE | `/requests/{id}/results/{rId}`                | ✅   | §9.5  |
| 36  | POST   | `/notifications/register-token`               | ✅   | §10.1 |
| 37  | GET    | `/notifications`                              | ✅   | §10.2 |
| 38  | GET    | `/notifications/unread-count`                 | ✅   | §10.3 |
| 39  | POST   | `/notifications/{id}/read`                    | ✅   | §10.4 |
| 40  | POST   | `/notifications/read-all`                     | ✅   | §10.4 |

---

## 14. قائمة أكواد الأخطاء كاملة

| `error.code`                    | Status | القسم    |
| ------------------------------- | ------ | -------- |
| `PATIENT_CODE_INVALID`          | 400    | المصادقة |
| `PATIENT_CODE_NOT_FOUND`        | 404    | المصادقة |
| `DEVICE_ALREADY_BOUND`          | 409    | المصادقة |
| `DEVICE_NOT_BOUND`              | 404    | المصادقة |
| `DEVICE_REVOKED`                | 403    | المصادقة |
| `PATIENT_INACTIVE`              | 403    | المصادقة |
| `TOKEN_EXPIRED`                 | 401    | عام      |
| `UNAUTHORIZED`                  | 401    | عام      |
| `FORBIDDEN`                     | 403    | عام      |
| `PATIENT_ID_NOT_ALLOWED`        | 400    | عام      |
| `VALIDATION_ERROR`              | 422    | عام      |
| `NOT_FOUND`                     | 404    | عام      |
| `TOO_MANY_ATTEMPTS`             | 429    | عام      |
| `TOO_MANY_REQUESTS`             | 429    | عام      |
| `SERVER_ERROR`                  | 500    | عام      |
| `SERVICE_UNAVAILABLE`           | 503    | عام      |
| `APP_VERSION_TOO_OLD`           | 426    | عام      |
| `SLOT_NOT_AVAILABLE`            | 409    | الحجز    |
| `DUPLICATE_RESERVATION`         | 409    | الحجز    |
| `OVERLAPPING_RESERVATION`       | 409    | الحجز    |
| `MAX_ACTIVE_RESERVATIONS`       | 400    | الحجز    |
| `DATE_IN_PAST`                  | 400    | الحجز    |
| `DATE_TOO_FAR`                  | 400    | الحجز    |
| `DOCTOR_NOT_FOUND`              | 404    | الحجز    |
| `DOCTOR_NOT_WORKING`            | 400    | الحجز    |
| `DAY_FULL`                      | 400    | الحجز    |
| `RESERVATION_NOT_FOUND`         | 404    | الحجز    |
| `RESERVATION_NOT_CANCELLABLE`   | 400    | الحجز    |
| `CANCEL_WINDOW_PASSED`          | 400    | الحجز    |
| `RESCHEDULE_LIMIT_REACHED`      | 400    | الحجز    |
| `FILE_NOT_FOUND`                | 404    | الملفات  |
| `FILE_ACCESS_DENIED`            | 403    | الملفات  |
| `FILE_TOO_LARGE`                | 413    | الملفات  |
| `FILE_TYPE_NOT_ALLOWED`         | 415    | الملفات  |
| `MAX_RESULTS_REACHED`           | 400    | النتائج  |
| `REQUEST_NOT_ACCEPTING_RESULTS` | 400    | النتائج  |
| `REQUEST_NOT_FOUND`             | 404    | النتائج  |
| `RESULT_NOT_FOUND`              | 404    | النتائج  |
| `RESULT_ALREADY_REVIEWED`       | 400    | النتائج  |

---

## 15. سجل التغييرات

| النسخة | التاريخ    | التغيير                                                                                                                                                                   |
| ------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `1.0`  | 2026-07-26 | الإصدار الأول                                                                                                                                                             |
| `1.1`  | 2026-07-26 | الـ QR بيحمل `PatientCode` مباشرة بدل `bindToken`. حذف `refreshToken` و endpoint `/auth/refresh` — التجديد بقى عن طريق `/device/session` بالـ `deviceId`. إعادة ترقيم §5. |

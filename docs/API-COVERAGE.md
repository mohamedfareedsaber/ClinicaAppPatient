# تغطية عقد الـAPI

المصدر العملي الحالي هو `docs/MOBILE-API-QUICK.md`. ملف `.env` يحدد الـbase URL الكامل `https://196.218.246.250:2029/ClinicaV2_BE/api/patient/v1`، و`src/api/endpoints.ts` يحتوي المسارات النسبية التالية. لا يرسل المشروع `patientId` في أي request.

|   # | Method | Endpoint                                      | التنفيذ                                                               |
| --: | ------ | --------------------------------------------- | --------------------------------------------------------------------- |
|   1 | POST   | `/device/bind`                                | QR في Production، وPatient Code يدوي في Development فقط               |
|   2 | POST   | `/device/session`                             | Startup + 401 single-flight renewal                                   |
|   3 | POST   | `/device/unbind`                              | Identity reject + Settings                                            |
|   4 | GET    | `/me`                                         | Home + Profile                                                        |
|   5 | PUT    | `/me/contact`                                 | Profile validation/form                                               |
|   6 | GET    | `/branches`                                   | Catalog service جاهز؛ الرحلة الحالية تختار الطبيب ثم فروعه من تفاصيله |
|   7 | GET    | `/specialties`                                | Doctor filters                                                        |
|   8 | GET    | `/doctors`                                    | Search/filter/pagination                                              |
|   9 | GET    | `/doctors/{id}`                               | Doctor + branch selection                                             |
|  10 | GET    | `/doctors/{id}/available-days`                | 30-day availability                                                   |
|  11 | GET    | `/doctors/{id}/slots`                         | Slot grid/reasons                                                     |
|  12 | POST   | `/reservations`                               | Confirm booking + idempotency                                         |
|  13 | GET    | `/reservations`                               | Home + paginated tabs                                                 |
|  14 | GET    | `/reservations/{id}`                          | Reservation details                                                   |
|  15 | POST   | `/reservations/{id}/cancel`                   | Cancel flow                                                           |
|  16 | POST   | `/reservations/{id}/reschedule`               | Reschedule flow                                                       |
|  17 | GET    | `/emr/summary`                                | Home + EMR dashboard                                                  |
|  18 | GET    | `/emr/visits`                                 | Paginated visits                                                      |
|  19 | GET    | `/emr/visits/{id}`                            | Visit timeline                                                        |
|  20 | GET    | `/emr/prescriptions`                          | Paginated prescriptions                                               |
|  21 | GET    | `/emr/prescriptions/{id}`                     | Prescription details                                                  |
|  22 | GET    | `/emr/requests`                               | Labs/radiology requests                                               |
|  23 | GET    | `/emr/requests/{id}`                          | Request/results timeline                                              |
|  24 | GET    | `/emr/diagnoses`                              | Paginated diagnoses                                                   |
|  25 | GET    | `/emr/reports`                                | Paginated reports                                                     |
|  26 | GET    | `/emr/reports/{id}`                           | Sanitized WebView report                                              |
|  27 | GET    | `/emr/attachments`                            | Paginated attachments                                                 |
|  28 | GET    | `/emr/attachments/{aId}/files/{fId}/download` | Authenticated download/share                                          |
|  29 | GET    | `/emr/follow-ups`                             | Paginated follow-ups                                                  |
|  30 | GET    | `/emr/instructions`                           | Dedicated instructions screen                                         |
|  31 | GET    | `/requests/pending`                           | Home + pending results                                                |
|  32 | POST   | `/requests/{id}/results`                      | Multipart upload/progress                                             |
|  33 | GET    | `/requests/{id}/results`                      | Result preview query                                                  |
|  34 | GET    | `/requests/{id}/results/{rId}/download`       | Authenticated preview/download                                        |
|  35 | DELETE | `/requests/{id}/results/{rId}`                | Delete when `canDelete`                                               |
|  36 | POST   | `/notifications/register-token`               | FCM/APNs register + token-change listener                             |
|  37 | GET    | `/notifications`                              | All/unread pagination                                                 |
|  38 | GET    | `/notifications/unread-count`                 | Home badge                                                            |
|  39 | POST   | `/notifications/{id}/read`                    | Notification tap                                                      |
|  40 | POST   | `/notifications/read-all`                     | Header action                                                         |

## قواعد الشبكة المنفذة

- Headers: `X-Device-Id`، `Accept-Language`، `X-Platform`، `X-App-Version`، و`Authorization: Bearer` بعد الربط فقط.
- Timeout: 30 ثانية، و`pageSize=20` ضمن حد الدكاترة الأقصى 50.
- Retry لطلبات GET فقط: 0، 1، 2، 4 ثوانٍ للشبكة/timeout/5xx.
- لا يوجد retry تلقائي لعمليات POST/PUT/DELETE.
- 401 يجدد الجلسة مرة واحدة بعملية single-flight.
- انقطاع الشبكة أثناء التجديد لا يمسح ربط الجهاز.
- `DEVICE_REVOKED` يمسح الجلسة ويحتفظ بالـDevice ID.
- Production يقبل HTTPS فقط.
- Android Native build يثبت شهادة Host الـClinic المحدد من `.env`؛ الاستثناء لا يعمل داخل Expo Go ولا يمتد لأي Host آخر.
- التنزيلات الطبية تستخدم headers المصادقة ولا تعتمد على فتح URL خام.
- `X-Min-App-Version` و`APP_VERSION_TOO_OLD` يفتحان شاشة تحديث إجبارية.
- HTTP 503 و`SERVICE_UNAVAILABLE` يفتحان شاشة الصيانة مع إعادة المحاولة.
- إشعار `result_reviewed` يفتح الملف الطبي بأمان؛ العقد يرسل `resultId` فقط بينما فتح النتيجة مباشرة يحتاج `requestId` أيضًا.
- قائمة الحجوزات ترسل فقط `scope=upcoming|past` كما يدعم الـBackend؛ الحجوزات الملغاة تظهر بحالتها داخل النتائج السابقة.
- رفع النتيجة يقبل أي HTTP نجاح 2xx مع envelope وDTO صحيحين؛ `201` هو الرد الغالب لكنه ليس شرطًا وحيدًا.

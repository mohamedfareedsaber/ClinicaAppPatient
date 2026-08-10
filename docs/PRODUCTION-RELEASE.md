# قائمة إصدار الإنتاج

## Backend

- [ ] Swagger مطابق لعقد الإصدار 1.1.
- [ ] رابط HTTPS نهائي وشهادة صحيحة.
- [ ] QR حقيقي للاختبار.
- [ ] `result_reviewed` يرسل `requestId` مع `resultId` لفتح النتيجة مباشرة.
- [ ] حسم endpoint المدن وإضافة الحقول الناقصة إلى `PatientProfileDto`.
- [ ] اختبار race condition على آخر slot.
- [ ] اختبار الحد الأقصى للحجم والأنواع على السيرفر.

## Expo وبيانات المتاجر

- [ ] `EXPO_PUBLIC_API_URL` مضبوط على رابط HTTPS الكامل وينتهي بـ`/api/patient/v1`.
- [ ] `EXPO_PUBLIC_API_CERT_SHA1` يطابق شهادة Host الـClinic الحالية، وتم إنشاء Native build جديد بعد أي تغيير للشهادة.
- [ ] اختبار الـAPI على Android تم داخل Development/Preview build وليس Expo Go.
- [ ] EAS project مربوط و`EXPO_PUBLIC_EAS_PROJECT_ID` مضبوط.
- [ ] Android package وiOS bundle identifier نهائيان.
- [ ] Firebase Android وAPNs/iOS credentials مضبوطة في EAS.
- [ ] `POST /notifications/register-token` ظاهر في Backend logs بتوكن FCM/APNs حقيقي من جهاز فعلي.
- [ ] Sentry DSN/org/project/auth token مضبوطة.
- [ ] Apple Developer وGoogle Play Console جاهزان.
- [ ] Privacy Policy وSupport URL وبيانات Data Safety/Privacy جاهزة.
- [ ] رقم الإصدار وBuild Number محدثان.

## QA وظيفي

- [ ] QR فقط وتأكيد الهوية في Production، وعدم ظهور Patient Code أو Developer tools.
- [ ] Restart وSession renewal وOffline وRevoked device.
- [ ] Notification permission وOpen settings وForeground/Background tap.
- [ ] Push حقيقي داخل EAS build على Android وiOS، وليس Expo Go فقط.
- [ ] Backend أرسل Push اختبار عبر Firebase/APNs ووصل في Foreground/Background/Killed state.
- [ ] Create/Conflict/Cancel/Reschedule/Calendar/Directions للحجز.
- [ ] كل قوائم EMR والـpagination والـpull-to-refresh.
- [ ] PDF/JPG/PNG upload، ملف أكبر من 10 MB، ومنع الخروج أثناء الرفع.
- [ ] طلب الرفع يحتوي multipart field باسم `file` وboundary، ونجاح الواجهة لا يظهر قبل Response 201 الصحيح.
- [ ] الحجز يعرض الأيام المتاحة فقط، ويفرغ الاختيار إذا اختفى اليوم بعد refresh.
- [ ] تبويب الحجوزات السابقة وشاشة الزيارات ينفذان GET جديدًا عند الفتح.
- [ ] Authenticated image/PDF preview وDownload وDelete.
- [ ] RTL وأحجام خطوط النظام وTalkBack/VoiceOver ومقاسات شاشات مختلفة.

## أوامر التحقق والإصدار

```powershell
npm ci
npm run validate
npm run doctor
npm run build:all
```

- [ ] `npm run validate` ناجح.
- [ ] `npm run doctor` ناجح.
- [ ] EAS preview build ناجح على Android وiOS.
- [ ] EAS production build ناجح على Android وiOS.
- [ ] Smoke test على جهاز Android حقيقي وiPhone حقيقي.

## تحقق المصدر المنفذ في هذه النسخة

- [x] Expo Managed على SDK 54 ومتوافق مع Expo Go على Android وiOS.
- [x] لا توجد مجلدات Native مولّدة `android` أو `ios` في المشروع.
- [x] لا توجد أوامر Local Gradle أو Java أو Kotlin في scripts.
- [x] TypeScript بدون أخطاء.
- [x] ESLint بدون أخطاء.
- [x] اختبارات العقد والحماية والإصلاحات الحرجة تعمل عبر `npm run test`.
- [x] لا توجد بيانات تجريبية أو Transport بديل داخل المشروع.
- [x] Design System الجديد مبني بـNativeWind بدون `StyleSheet` للشاشات.
- [x] التحقق من توافق إصدارات حزم Expo ناجح.
- [x] جميع القوائم التي تستخدم Pagination افتراضية.
- [x] الوضع الداكن والترجمة والكاش الآمن وحالة Offline مطبقة.
- [x] Patient Code وAPI Requests معزولان داخل Development فقط، مع حجب القيم الحساسة.
- [x] Expo Go لا يعلن نجاح Push وهميًا، وDevelopment/Store build يسجل FCM/APNs token في الـBackend.

APK/AAB ونسخة iOS الأصلية تُبنى على EAS Cloud. لا يلزم Android Studio أو Java على جهاز المطور لتجربة Expo Go أو لإرسال Cloud Build، بينما نشر iOS يحتاج حساب Apple Developer صالحًا.

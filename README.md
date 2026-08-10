# Ma3n Clinic Patient

تطبيق مريض حقيقي مبني بـReact Native وExpo Managed SDK 54 وNativeWind، ويعمل على Android وiOS من قاعدة كود واحدة. لا توجد بيانات تجريبية أو API بديلة؛ كل الشاشات متصلة بعقد `/api/patient/v1`.

## تشغيل المشروع لأول مرة

المطلوب: Node.js 20 LTS، حساب Expo/EAS، واتصال الجهاز والكمبيوتر بالشبكة نفسها.

```powershell
npm ci
```

المشروع يقرأ عنوان الـAPI مباشرة من ملف `.env` المرفق. لو الملف غير موجود، انسخ المثال:

```powershell
Copy-Item .env.example .env
```

الملف المرفق مضبوط بالفعل على API الإنتاج الحالي:

```env
EXPO_PUBLIC_API_URL=https://196.218.246.250:2029/ClinicaV2_BE/api/patient/v1
```

`EXPO_PUBLIC_API_URL` هو رابط الـPatient API كاملًا، وكل endpoint في الكود مسار نسبي له. في التطوير المحلي على هاتف حقيقي استخدم IPv4 الخاص بالكمبيوتر مع نفس الـbase path، مثل:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.10:5000/api/patient/v1
```

لا تستخدم `localhost` مع هاتف أو Emulator لأنه يشير إلى الجهاز نفسه. نسخة Production لا تقبل إلا HTTPS.

الـAPI الحالي يعمل على IP وشهادة تحتاج Native SSL Pinning. لذلك اختبار الربط الحقيقي لا يتم من Expo Go؛ ابنِ Development Client مرة واحدة:

```powershell
npm run build:development:android
```

نزّل وثبّت ملف APK الناتج من EAS، وبعدها شغّل Metro:

```powershell
npm start
```

ثم افتح تطبيق Development Build أو اضغط `a`. أمر Android المباشر:

```powershell
npm run android
```

`npm run start:go` و`npm run android:go` متاحان لمراجعة الـUI فقط، لكن SSL Pinning والـPush الأصلي لن يعملا داخل Expo Go.

الـplugin المرفق حاليًا يضيف SSL Pinning إلى Android مثل تطبيق HR. iOS يحتاج شهادة Backend موثوقة أو تنفيذ pinning أصلي ببصمة/شهادة iOS الصحيحة؛ مجرد ATS exception لا يجعل شهادة self-signed آمنة أو صالحة.

## تسجيل الدخول

في نسخة Production الدخول QR فقط. شاشة الكاميرا لا تضع حدًا أقصى لرقم المريض، وتحوّل القيمة إلى الصيغة الموحدة `PT-<digits>` قبل إرسالها. وهي تقبل كودًا مباشرًا مثل `PT-123456` أو `PT-1000000`، رقم المريض فقط، والأكواد الموجودة داخل URL أو JSON أو نص QR أكبر، وتشمل الأرقام العربية والإنجليزية.

أثناء Development فقط يظهر اختيار **Patient Code** بجانب QR لتسهيل ربط التطبيق بالـBackend من غير كاميرا. هذا الاختيار محمي بـ`__DEV__` وبحالة EAS Production، ولا يظهر أو يعمل داخل نسخة الإنتاج.

بعد المسح:

1. `POST /device/bind`
2. تأكيد اسم المريض
3. حفظ الجلسة في SecureStore
4. فتح التطبيق وتجديد الجلسة عبر `POST /device/session` عند الحاجة

## ربط الـBackend

بنية الشبكة مباشرة وواضحة:

- `.env` هو المصدر الوحيد لرابط الـAPI الكامل.
- `.env` يحتوي أيضًا بصمة الشهادة العامة `EXPO_PUBLIC_API_CERT_SHA1` المستخدمة عند توليد Android native project.
- `src/config/env.ts` يقرأ `EXPO_PUBLIC_API_URL` مباشرة ويتحقق منه.
- `src/api/client.ts` يحتوي Axios والـheaders وتجديد الجلسة والأخطاء.
- `src/api/endpoints.ts` يحتوي المسارات النسبية فقط.
- `src/api/services/` يفصل Auth وProfile وCatalog وBooking وEMR وResults وNotifications.

لا يوجد تركيب للرابط داخل الشاشات، ولا `extra.apiUrl`، ولا رابط احتياطي hard-coded.

`plugins/withClinicaPinnedSsl.js` يستخرج الـHost من رابط الـAPI في `app.config.ts` ويقبل الاتصال الاستثنائي فقط عندما يطابق كلٌ من Host الـClinic وبصمة الشهادة. أي Host آخر يحتفظ بتحقق Android الافتراضي. عند تجديد شهادة الـBackend حدّث `EXPO_PUBLIC_API_CERT_SHA1` ثم أعد بناء Development/Preview/Production؛ إعادة تشغيل Metro وحدها لا تكفي.

كل request يرسل:

- `X-Device-Id`
- `Accept-Language`
- `X-Platform`
- `X-App-Version`
- `Authorization: Bearer ...` بعد نجاح الربط فقط

`device/bind` و`device/session` لا يرسلان Bearer token. طلبات GET فقط يعاد تنفيذها عند خطأ شبكة/timeout/5xx بتأخير 1 ثم 2 ثم 4 ثوانٍ. عمليات الكتابة لا يعاد إرسالها تلقائيًا.

### API Requests في Development

داخل `Profile` يظهر قسم **Developer tools** في وضع Development فقط. شاشة **API Requests** تعرض آخر 100 طلب في الذاكرة مع:

- Method وendpoint وحالة الطلب وHTTP status والمدة.
- فلترة الناجح والأخطاء والطلبات الجارية.
- ملخص آمن للطلب والاستجابة.
- إخفاء التوكنات وكود المريض وDevice ID وبيانات المريض الحساسة.

السجل غير محفوظ على الجهاز، ويتم مسحه عند إعادة تشغيل التطبيق، والمسار نفسه يعيد المستخدم إلى Profile إذا فُتح من Production deep link.

## الإشعارات

قائمة الإشعارات وقراءة إشعار وقراءة الكل والـbadge مربوطة بالـAPI. أخطاء تغيير حالة القراءة تظهر داخل الشاشة ولا تتسبب في Runtime Error.

Expo Go لا يدعم Android remote push في الإصدارات الحديثة. التطبيق لا يدّعي نجاح التسجيل داخله؛ شاشة الإعدادات توضّح أن Development Build مطلوب. لاختبار Remote Push فعليًا:

1. ضع ملف Firebase Android في مكان آمن واضبط `GOOGLE_SERVICES_JSON` على مساره، واضبط APNs/iOS credentials داخل EAS.
2. اضبط `EXPO_PUBLIC_EAS_PROJECT_ID`.
3. ابنِ وثبّت Development Build على جهاز حقيقي:

```powershell
npm run build:development:android
# أو من macOS / EAS لحساب Apple
npm run build:development:ios
npm run start:dev-client
```

بعد منح الصلاحية، التطبيق يحصل على FCM/APNs device token ويرسله إلى `POST /notifications/register-token`. إرسال الرسالة نفسها يتم من الـBackend عبر Firebase/APNs؛ تطبيق الموبايل لا يستطيع إنشاء Push من تلقاء نفسه.

عقد الـAPI الحالي يرسل في `result_reviewed` قيمة `resultId` فقط، بينما فتح/تنزيل النتيجة يحتاج `requestId` و`resultId`. لذلك الإشعار يفتح الملف الطبي بأمان. لفتح النتيجة نفسها مباشرة يجب أن يضيف الـBackend `requestId` للـpayload أو endpoint للبحث بالـresultId.

## قواعد Production المنفذة

- 40 endpoint موثقة في `docs/API-COVERAGE.md`.
- لا توجد بيانات تجريبية أو Sample Transport.
- QR-only وتأكيد هوية المريض.
- SecureStore للتوكن وهوية الجهاز، ولا يرسل التطبيق `patientId`.
- HTTPS إجباري في Production.
- Session renewal بعملية واحدة عند تزامن عدة أخطاء 401.
- شاشة إجبار تحديث من `X-Min-App-Version` أو `APP_VERSION_TOO_OLD`.
- شاشة صيانة من HTTP 503 أو `SERVICE_UNAVAILABLE`.
- تنزيل ومعاينة الملفات الطبية بهيدرز المصادقة.
- رفع PDF/JPG/JPEG/PNG حتى 10 MB بـmultipart boundary صحيح، ولا يصل progress إلى 100% إلا بعد أن يؤكد الـBackend حفظ الملف ويرجع DTO مطابقًا.
- شاشة الحجز تعرض الأيام العاملة التي بها slots فقط، بحد أقصى 30 يومًا و10 عناصر في الصفحة.
- الزيارات والحجوزات السابقة تنفذ GET جديدًا عند فتح القائمة أو إعادة الاتصال، مع pull-to-refresh وpagination.
- Pagination وقوائم افتراضية، RTL/LTR فعلي، أسماء عربية/إنجليزية حسب اللغة، وLight/Dark بألوان وأيقونات متوافقة، وOffline state، وSentry اختياري.
- تنظيف كاش React Query والكتالوج المحفوظ عند فك الربط.

## التحقق قبل التسليم

```powershell
npm run validate
npm run doctor
```

`validate` يشغّل TypeScript وESLint والاختبارات وفحص الإنتاج. `doctor` يفحص توافق حزم Expo.

لإنشاء Preview من EAS:

```powershell
npm run build:android
npm run build:ios
npm run build:all
```

ولإصدار المتاجر:

```powershell
npm run build:production
```

## ملفات الإعداد السرية

لا ترفع `.env` أو مفاتيح Firebase أو Sentry إلى Git. المتغيرات الاختيارية موضحة في `.env.example`:

- `EXPO_PUBLIC_EAS_PROJECT_ID`
- `EXPO_PUBLIC_SENTRY_DSN`
- `GOOGLE_SERVICES_JSON`
- `GOOGLE_SERVICES_PLIST`
- متغيرات Sentry الخاصة بعملية البناء

قبل نشر Remote Push، اضبط Firebase لـAndroid وAPNs لـiOS داخل EAS ثم اختبر على جهاز حقيقي باستخدام Development/Preview Build.

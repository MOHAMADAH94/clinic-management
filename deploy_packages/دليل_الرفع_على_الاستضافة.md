# دليل رفع نظام حجز العيادات على استضافة موبي شوب (مشتركة / cPanel)

المشفى الوطني — أعزاز

هذا الدليل يشرح رفع ملفين جاهزين من مجلد `deploy_packages`:
1. `frontend_for_hosting.zip` — واجهة الزوار (ملفات ثابتة)
2. `backend_for_hosting.zip` — خادم Django + API

---

## متطلب مهم قبل البدء

نظام الـ API مبني على **Django (Python)**.  
على استضافة موبي شوب المشتركة تحتاج خطة تدعم واحداً مما يلي:

- **Setup Python App** / Python Selector + Passenger في cPanel  
- أو SSH مع إمكانية تشغيل تطبيقات Python  
- أو VPS صغير

> خطة الاستضافة المشتركة **PHP فقط** لا تكفي لتشغيل الباكند.  
> يمكن رفع الفرونت على أي استضافة مشتركة عادية، بينما الـ API يحتاج Python.

---

## ما تم ضبطه لتوفير المساحة

| الإجراء | التفاصيل |
|---------|----------|
| صورة الهوية | **إلزامية** — اختيار من الاستوديو/المعرض |
| ضغط الصورة | تُضغط في المتصفح قبل الرفع (حوالي أقل من 2MB) |
| تنظيف تلقائي | كل **24 ساعة** تُحذف الحجوزات القديمة وصور الهوية المرتبطة بها |
| العيادات وحساب المدير | لا تُحذف — تبقى كما هي |

---

## أولاً: إنشاء قاعدة MySQL

من cPanel → MySQL Databases:

- قاعدة: مثل `username_clinic`
- مستخدم: مثل `username_clinicu`
- كلمة مرور قوية
- اربط المستخدم بالقاعدة بصلاحيات كاملة

احفظ الأسماء كما تظهر في اللوحة (غالباً مع بادئة اسم الحساب).

---

## ثانياً: رفع الباكند (Backend)

### 1) إنشاء تطبيق Python في cPanel

Software → **Setup Python App** → Create Application:

| الحقل | قيمة مقترحة |
|-------|-------------|
| Python version | 3.10 أو 3.11 أو 3.12 |
| Application root | `clinic_api` |
| Application URL | نطاق فرعي مثل `api.yourdomain.com` أو مسار `/api-app` |
| Application startup file | `passenger_wsgi.py` |
| Entry point | `application` |

بعد الإنشاء انسخ أمر تفعيل البيئة الافتراضية الظاهر أعلى الصفحة.

### 2) رفع الملفات

1. فك ضغط `backend_for_hosting.zip` على جهازك
2. ارفع **كل المحتويات** إلى مجلد التطبيق (`clinic_api/`) عبر File Manager أو FTP
3. انسخ `.env.example` إلى `.env` وعدّل القيم:

```env
DJANGO_SECRET_KEY=مفتاح-عشوائي-طويل-جداً
DJANGO_DEBUG=False
DJANGO_ALLOWED_HOSTS=api.yourdomain.com
DJANGO_TIME_ZONE=Asia/Damascus

DB_ENGINE=mysql
DB_NAME=username_clinic
DB_USER=username_clinicu
DB_PASSWORD=********
DB_HOST=localhost
DB_PORT=3306

CORS_ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
CSRF_TRUSTED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com,https://api.yourdomain.com

BOOKING_RETENTION_HOURS=24
CLEANUP_TOKEN=رمز-سري-طويل-عشوائي
```

### 3) تثبيت المكتبات وتهيئة القاعدة

من Terminal / SSH داخل بيئة التطبيق:

```bash
source ~/virtualenv/clinic_api/3.11/bin/activate   # المسار كما يظهر في Setup Python App
cd ~/clinic_api

pip install -r requirements.txt
python manage.py migrate
python manage.py collectstatic --noinput
python create_admin.py
```

هذا التحديث يضيف إعداد أوقات فتح وإغلاق التسجيل من لوحة التحكم (الافتراضي 6:00 مساءً حتى 10:00 مساءً بتوقيت سوريا). بعد استبدال ملفات الباكند **يجب** تشغيل `migrate`.

حساب المدير الافتراضي (غيّره فوراً):
- المستخدم: `admin`
- كلمة المرور: `admin123`

أو:
```bash
ADMIN_USER=manager ADMIN_PASS=StrongPass123 python create_admin.py
```

### 4) صلاحيات مجلد الصور

تأكد أن المجلد قابل للكتابة:

```bash
mkdir -p media/id_photos
chmod 755 media media/id_photos
```

### 5) إعادة تشغيل التطبيق

من صفحة Setup Python App اضغط **Restart**.

### 6) تحقق سريع

- `https://api.yourdomain.com/api/clinics/` → JSON
- `https://api.yourdomain.com/admin/` → لوحة الإدارة

---

## ثالثاً: رفع الفرونت (Frontend)

### 1) الرفع إلى public_html

1. فك ضغط `frontend_for_hosting.zip`
2. ارفع كل المحتويات إلى `public_html` (أو مجلد النطاق الرئيسي)
3. تأكد من وجود:
   - `index.html`
   - `config.js`
   - `img.jpg`
   - مجلد `static/`
   - ملف `.htaccess`

### 2) ربط الفرونت بالـ API

عدّل `config.js`:

```js
window.APP_CONFIG = {
  API_URL: 'https://api.yourdomain.com/api'
};
```

بدون شرطة مائلة زائدة في النهاية.

### 3) SSL

فعّل شهادة SSL مجانية للنطاق وللنطاق الفرعي للـ API من cPanel.

---

## رابعاً: مهمة حذف البيانات كل 24 ساعة (Cron)

لحفظ مساحة الاستضافة المشتركة، فعّل تنظيفاً يومياً.

### الطريقة المفضّلة على موبي شوب (بدون SSH دائم)

cPanel → **Cron Jobs** → أضف مهمة تعمل مرة يومياً (مثلاً الساعة 03:00):

```bash
curl -fsS "https://api.yourdomain.com/api/maintenance/cleanup/?token=رمزك_من_CLEANUP_TOKEN"
```

أو:

```bash
wget -q -O - "https://api.yourdomain.com/api/maintenance/cleanup/?token=رمزك_من_CLEANUP_TOKEN"
```

استبدل `رمزك_من_CLEANUP_TOKEN` بنفس قيمة `CLEANUP_TOKEN` في ملف `.env`.

الاستجابة المتوقعة JSON مثل:
```json
{"ok": true, "deleted_bookings": 12, "deleted_photos": 5, "retention_hours": 24}
```

### بديل عبر SSH

```bash
cd ~/clinic_api && source ~/virtualenv/clinic_api/3.11/bin/activate && python manage.py cleanup_old_bookings
```

---

## هيكل مقترح للنطاقات

| الخدمة | مثال |
|--------|------|
| واجهة المرضى | `https://yourdomain.com` |
| API / إدارة | `https://api.yourdomain.com` |

---

## قائمة تحقق قبل الإطلاق

- [ ] خطة الاستضافة تدعم Python / Setup Python App
- [ ] `DJANGO_DEBUG=False`
- [ ] تم تغيير `DJANGO_SECRET_KEY` وكلمة مرور `admin`
- [ ] MySQL و`migrate` نجحت
- [ ] `config.js` يشير لرابط API الصحيح (HTTPS)
- [ ] CORS مضبوط على دومين الفرونت فقط
- [ ] `CLEANUP_TOKEN` مضبوط ومهمة Cron تعمل
- [ ] مجلد `media/id_photos` قابل للكتابة
- [ ] تجربة تسجيل دور مع صورة هوية إلزامية

---

## استكشاف الأخطاء الشائعة

| المشكلة | الحل المحتمل |
|---------|--------------|
| الفرونت لا يجلب العيادات | راجع `config.js` وCORS ورابط الـ API |
| خطأ قاعدة البيانات | راجع `DB_*` في `.env` (مع بادئة اسم الحساب) |
| 403 عند دخول الإدارة | أضف الدومين إلى `CSRF_TRUSTED_ORIGINS` |
| فشل رفع صورة الهوية | تأكد من صلاحيات `media/` ووجود Pillow |
| صفحة بيضاء | `index.html` في جذر الموقع و`.htaccess` موجود |
| Cron لا يحذف | تأكد أن `token` مطابق لـ `CLEANUP_TOKEN` |

---

## ملاحظات أمنية ومساحة

1. لا ترفع ملف `.env` إلى مستودع عام.
2. صورة الهوية إلزامية ومضغوطة قبل الرفع؛ التنظيف اليومي يحافظ على المساحة.
3. التنظيف كل 24 ساعة يحذف **الحجوزات والصور القديمة فقط**، وليس العيادات.
4. فعّل HTTPS دائماً.
5. صدّر Excel من لوحة الإدارة قبل منتصف الليل إن احتجت أرشيفاً يومياً.

---

بالتوفيق لتشغيل العيادات الخارجية في المشفى الوطني بأعزاز على استضافة موبي شوب.

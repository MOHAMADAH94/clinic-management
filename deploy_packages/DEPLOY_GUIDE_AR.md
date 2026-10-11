# دليل رفع نظام حجز العيادات الخارجية
## المشفى الوطني — أعزاز

هذا الدليل يشرح رفع ملفين:
1. `frontend_for_hosting.zip` — واجهة الزوار (ملفات ثابتة)
2. `backend_for_hosting.zip` — خادم Django + API

---

## المتطلبات على الاستضافة

- دعم **Python 3.10+** و **Django** (يفضّل VPS أو استضافة Python مثل cPanel Application Manager / Passenger)
- قاعدة بيانات **MySQL** أو MariaDB
- نطاق أو نطاق فرعي للواجهة، وآخر للـ API (أو نفس الدومين بمسارات مختلفة)

> الاستضافة المشتركة التقليدية (PHP فقط) غالباً لا تكفي لـ Django.

---

## أولاً: رفع الباكند (Backend)

### 1) إنشاء قاعدة MySQL
من لوحة الاستضافة أنشئ:
- قاعدة بيانات مثل: `clinic_db`
- مستخدم مثل: `clinic_user`
- كلمة مرور قوية
- امنح المستخدم صلاحيات كاملة على القاعدة

### 2) رفع الملفات
1. فك ضغط `backend_for_hosting.zip`
2. ارفع محتوياته إلى مجلد التطبيق على السيرفر (مثلاً `clinic_api/`)
3. انسخ `.env.example` إلى `.env` وعدّل القيم:

```
DJANGO_SECRET_KEY=مفتاح-عشوائي-طويل
DJANGO_DEBUG=False
DJANGO_ALLOWED_HOSTS=api.yourdomain.com

DB_ENGINE=mysql
DB_NAME=clinic_db
DB_USER=clinic_user
DB_PASSWORD=********
DB_HOST=127.0.0.1
DB_PORT=3306

CORS_ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
CSRF_TRUSTED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com,https://api.yourdomain.com
```

### 3) تثبيت المكتبات
من طرفية السيرفر داخل مجلد الباكند:

```bash
python -m venv venv
source venv/bin/activate        # على Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 4) تهيئة قاعدة البيانات والملفات الثابتة

```bash
python manage.py migrate
python manage.py collectstatic --noinput
python create_admin.py
```

حساب المدير الافتراضي (غيّره فوراً):
- المستخدم: `admin`
- كلمة المرور: `admin123`

يمكنك أيضاً:
```bash
ADMIN_USER=manager ADMIN_PASS=StrongPass123 python create_admin.py
```

### 5) تشغيل الباكند

**على VPS مع Gunicorn:**
```bash
gunicorn clinic_backend.wsgi:application --bind 0.0.0.0:8000
```
ثم اربط Nginx/Apache بالمنفذ أو عبر reverse proxy إلى `https://api.yourdomain.com`

**على cPanel (Passenger):**
- اجعل ملف التطبيق يشير إلى `passenger_wsgi.py`
- تأكد أن مسار المشروع صحيح داخل الملف إن لزم

### 6) تحقق سريع
افتح في المتصفح:
- `https://api.yourdomain.com/api/clinics/`
يجب أن يظهر JSON (قائمة العيادات أو قائمة فارغة).

لوحة الإدارة:
- `https://api.yourdomain.com/admin/`

---

## ثانياً: رفع الفرونت (Frontend)

### 1) فك الضغط والرفع
1. فك ضغط `frontend_for_hosting.zip`
2. ارفع **كل محتويات المجلد** إلى `public_html` (أو مجلد الموقع الرئيسي)
3. تأكد وجود الملفات:
   - `index.html`
   - `config.js`
   - `img.jpg`
   - مجلد `static/`

### 2) ضبط رابط الـ API (مهم جداً)
افتح ملف `config.js` وعدّل الرابط ليطابق عنوان الباكند:

```js
window.APP_CONFIG = {
  API_URL: 'https://api.yourdomain.com/api'
};
```

لا تضف شرطة مائلة زائدة في نهاية الرابط إلا إذا كان السيرفر يعتمد ذلك.
الصيغة الصحيحة عادة: `https://api.yourdomain.com/api`

### 3) إعداد إعادة التوجيه (SPA)
لكي تعمل الصفحة عند التحديث، أضف ملف `.htaccess` في جذر الفرونت (Apache):

```apache
RewriteEngine On
RewriteBase /
RewriteRule ^index\.html$ - [L]
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule . /index.html [L]
```

(مضمّن أيضاً داخل الحزمة باسم `.htaccess`)

---

## ثالثاً: ربط الفرونت بالباكند

1. تأكد أن `config.js` يشير إلى دومين الـ API الصحيح
2. تأكد أن `CORS_ALLOWED_ORIGINS` في `.env` يحتوي دومين الفرونت
3. افتح الموقع وجرّب:
   - عرض العيادات
   - تسجيل دور
   - دخول الإدارة من أسفل الصفحة

---

## هيكل مقترح للنطاقات

| الخدمة | مثال |
|--------|------|
| واجهة المرضى | `https://hospital-azaz.com` |
| API / إدارة | `https://api.hospital-azaz.com` |

أو نفس الدومين مع Proxy:
- `/` → الفرونت
- `/api` و `/admin` و `/static` → Django

---

## قائمة تحقق قبل الإطلاق

- [ ] `DJANGO_DEBUG=False`
- [ ] تم تغيير `DJANGO_SECRET_KEY`
- [ ] MySQL يعمل و`migrate` نجحت
- [ ] تم تغيير كلمة مرور `admin`
- [ ] `config.js` يشير لرابط API صحيح (HTTPS)
- [ ] CORS مضبوط على دومين الفرونت فقط
- [ ] HTTPS مفعّل على الفرونت والباكند
- [ ] تجربة تسجيل دور من متصفح/جوال

---

## استكشاف الأخطاء الشائعة

| المشكلة | الحل المحتمل |
|---------|--------------|
| الفرونت لا يجلب العيادات | راجع `config.js` وCORS ورابط الـ API |
| خطأ اتصال بقاعدة البيانات | راجع `DB_*` في `.env` وصلاحيات MySQL |
| 403 عند تسجيل الدخول للإدارة | أضف الدومين إلى `CSRF_TRUSTED_ORIGINS` |
| صفحة بيضاء بعد الرفع | تأكد أن `index.html` في الجذر وأن المسارات نسبية `/` |
| database is locked | يحدث مع SQLite فقط — استخدم MySQL في الإنتاج |

---

## ملاحظات أمنية

1. لا ترفع ملف `.env` إلى مستودع عام.
2. غيّر كلمة مرور المدير مباشرة بعد أول دخول.
3. فعّل HTTPS دائماً.
4. خذ نسخة احتياطية دورية من قاعدة MySQL.

---

تم تجهيز الحزمتين للاختبار ثم التحويل إلى MySQL كما اتفقتم.
بالتوفيق لتشغيل العيادات الخارجية في المشفى الوطني بأعزاز.

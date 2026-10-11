# 🏥 نظام إدارة العيادات الخارجية

نظام متكامل لإدارة وحجز مواعيد العيادات الخارجية — Django REST API + React Frontend.

---

## 🗂 هيكل المشروع

```
clinic_project/
├── backend/          ← Django REST API
│   ├── clinic_backend/   ← إعدادات المشروع
│   ├── clinics/          ← التطبيق الرئيسي (Models, Views, Serializers)
│   ├── manage.py
│   ├── requirements.txt
│   └── db.sqlite3        ← قاعدة البيانات (تُنشأ تلقائياً)
└── frontend/         ← React App
    ├── src/
    │   ├── api/           ← axios client
    │   ├── components/    ← المكونات
    │   └── App.jsx
    └── package.json
```

---

## ⚙️ تشغيل الباك إند (Django)

```bash
cd backend

# 1. تثبيت المكتبات
pip install -r requirements.txt

# 2. تطبيق قاعدة البيانات
python manage.py migrate

# 3. تحميل بيانات تجريبية (5 عيادات)
python manage.py loaddata clinics/fixtures/initial_data.json

# 4. إنشاء مستخدم Admin
python create_admin.py
# المستخدم: admin  |  كلمة المرور: admin123

# 5. تشغيل السيرفر
python manage.py runserver
# API متاح على: http://localhost:8000/api/
# Django Admin: http://localhost:8000/admin/
```

---

## 🖥 تشغيل الفرونت إند (React)

```bash
cd frontend

# 1. تثبيت المكتبات
npm install

# 2. تشغيل التطبيق
npm start
# يفتح تلقائياً على: http://localhost:3000
```

> تأكد أن Django يعمل على المنفذ 8000 قبل تشغيل React.

---

## 🔌 API Endpoints

| الوصف | Method | Endpoint |
|-------|--------|----------|
| قائمة العيادات | GET | `/api/clinics/` |
| إضافة عيادة | POST | `/api/clinics/` |
| تعديل عيادة | PUT | `/api/clinics/{id}/` |
| حذف عيادة | DELETE | `/api/clinics/{id}/` |
| تفعيل/تعطيل | POST | `/api/clinics/{id}/toggle_active/` |
| مواعيد العيادة | GET | `/api/clinics/{id}/slots/` |
| إحصائيات | GET | `/api/clinics/stats/` |
| قائمة الحجوزات | GET | `/api/bookings/` |
| إضافة حجز | POST | `/api/bookings/` |
| إلغاء حجز | DELETE | `/api/bookings/{id}/` |

### مثال: إضافة حجز
```json
POST /api/bookings/
{
  "clinic": 1,
  "patient_name": "محمد العمري",
  "patient_id": "1234567890",
  "phone": "0512345678",
  "slot_time": "09:00:00"
}
```

---

## ✨ المميزات

- ✅ إضافة / تعديل / حذف العيادات
- ✅ تحديد عدد المواعيد، مدتها، ووقت البداية
- ✅ تفعيل / تعطيل العيادة
- ✅ حجز مواعيد مع بيانات المريض
- ✅ المواعيد المحجوزة تُحذف من القائمة تلقائياً
- ✅ إلغاء الحجز يُعيد الموعد للقائمة
- ✅ إحصائيات لحظية (عيادات نشطة، مواعيد متاحة، حجوزات)
- ✅ بحث وفلترة
- ✅ Django Admin للتحكم الكامل
- ✅ قاعدة بيانات SQLite (قابلة للتبديل لـ PostgreSQL)

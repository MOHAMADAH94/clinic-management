import os
import uuid
from datetime import time

from django.db import models
from django.db.models.signals import post_delete
from django.dispatch import receiver


# دوام العيادات العام
WORK_START = time(8, 30)
WORK_END = time(15, 30)
BREAK_START = time(12, 0)
BREAK_END = time(13, 30)


def booking_id_photo_path(instance, filename):
    ext = os.path.splitext(filename)[1].lower()
    if ext not in ('.jpg', '.jpeg', '.png', '.webp'):
        ext = '.jpg'
    return f'id_photos/{uuid.uuid4().hex}{ext}'


class Clinic(models.Model):
    DAY_CHOICES = [
        ('الأحد', 'الأحد'),
        ('الاثنين', 'الاثنين'),
        ('الثلاثاء', 'الثلاثاء'),
        ('الأربعاء', 'الأربعاء'),
        ('الخميس', 'الخميس'),
        ('الجمعة', 'الجمعة'),
        ('السبت', 'السبت'),
    ]

    name = models.CharField(max_length=200, verbose_name='اسم العيادة')
    doctor = models.CharField(max_length=200, verbose_name='اسم الطبيب')
    day = models.CharField(max_length=20, choices=DAY_CHOICES, verbose_name='يوم العمل')
    slots = models.PositiveIntegerField(default=20, verbose_name='عدد المواعيد اليومية')
    duration = models.PositiveIntegerField(default=20, verbose_name='مدة الموعد (دقيقة)')
    start_time = models.TimeField(default=WORK_START, verbose_name='وقت البداية')
    active = models.BooleanField(default=True, verbose_name='نشطة')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'عيادة'
        verbose_name_plural = 'العيادات'
        ordering = ['name']

    def __str__(self):
        return f"{self.name} - {self.doctor}"

    def capacity(self):
        """عدد الأدوار اليومية كما حُدّد للعيادة."""
        return self.slots or 0

    def free_slots_count(self):
        return max(0, self.capacity() - self.booked_slots_count())

    def booked_slots_count(self):
        return self.bookings.count()

    def total_slots_count(self):
        return self.capacity()

    def is_full(self):
        return self.free_slots_count() <= 0

    def occupancy_percent(self):
        total = self.total_slots_count()
        if total == 0:
            return 0
        return round((self.booked_slots_count() / total) * 100)


class BookingWindowSettings(models.Model):
    """إعداد واحد لوقت فتح وإغلاق تسجيل المرضى بتوقيت سوريا."""
    open_time = models.TimeField(default=time(18, 0), verbose_name='وقت فتح التسجيل')
    close_time = models.TimeField(default=time(22, 0), verbose_name='وقت إغلاق التسجيل')
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'نافذة التسجيل'
        verbose_name_plural = 'نافذة التسجيل'

    def __str__(self):
        return f'{self.open_time} – {self.close_time}'

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(
            pk=1,
            defaults={'open_time': time(18, 0), 'close_time': time(22, 0)},
        )
        return obj


class Booking(models.Model):
    GENDER_CHOICES = [
        ('ذكر', 'ذكر'),
        ('أنثى', 'أنثى'),
    ]
    MARITAL_STATUS_CHOICES = [
        ('أعزب', 'أعزب'),
        ('متزوج', 'متزوج'),
        ('مطلق', 'مطلق'),
        ('أرمل', 'أرمل'),
    ]

    clinic = models.ForeignKey(Clinic, on_delete=models.CASCADE, related_name='bookings', verbose_name='العيادة')
    patient_id = models.CharField(max_length=50, blank=True, default='', verbose_name='الرقم الوطني')
    patient_name = models.CharField(max_length=200, verbose_name='الاسم الثلاثي')
    mother_name = models.CharField(max_length=200, verbose_name='اسم الأم', default='')
    date_of_birth = models.DateField(verbose_name='تاريخ الولادة', null=True, blank=True)
    place_of_birth = models.CharField(max_length=200, verbose_name='مكان الولادة', default='')
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES, verbose_name='الجنس', default='')
    marital_status = models.CharField(
        max_length=20, choices=MARITAL_STATUS_CHOICES, verbose_name='الحالة الاجتماعية', default=''
    )
    phone = models.CharField(max_length=20, verbose_name='رقم الهاتف', default='')
    id_photo = models.ImageField(
        upload_to=booking_id_photo_path,
        blank=True,
        null=True,
        verbose_name='صورة الهوية',
    )
    slot_time = models.TimeField(verbose_name='وقت الموعد', null=True, blank=True)
    queue_number = models.PositiveIntegerField(verbose_name='رقم الدور', null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'حجز'
        verbose_name_plural = 'الحجوزات'
        ordering = ['queue_number', 'created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['clinic', 'queue_number'],
                name='unique_clinic_queue_number',
            ),
        ]

    def __str__(self):
        q = f'#{self.queue_number}' if self.queue_number else ''
        return f"{self.patient_name} - {self.clinic.name} {q}".strip()

    @classmethod
    def next_queue_number(cls, clinic):
        from django.db.models import Max
        last = cls.objects.filter(clinic=clinic).aggregate(m=Max('queue_number'))['m']
        return (last or 0) + 1


@receiver(post_delete, sender=Booking)
def delete_booking_id_photo(sender, instance, **kwargs):
    """حذف ملف صورة الهوية من القرص عند حذف الحجز."""
    if instance.id_photo:
        try:
            storage = instance.id_photo.storage
            if storage.exists(instance.id_photo.name):
                storage.delete(instance.id_photo.name)
        except Exception:
            pass

"""تنظيف الحجوزات وصور الهوية للحفاظ على مساحة الاستضافة."""
from __future__ import annotations

import os
from datetime import timedelta

from django.conf import settings
from django.utils import timezone

from .models import Booking


def cleanup_old_bookings(retention_hours: int | None = None) -> dict:
    """
    يحذف الحجوزات الأقدم من مدة الاحتفاظ (افتراضي 24 ساعة)
    مع ملفات صور الهوية المرتبطة، ثم ينظّف الملفات اليتيمة في media/id_photos.
    """
    hours = retention_hours
    if hours is None:
        hours = int(getattr(settings, 'BOOKING_RETENTION_HOURS', 24) or 24)
    hours = max(1, int(hours))

    cutoff = timezone.now() - timedelta(hours=hours)
    qs = list(Booking.objects.filter(created_at__lt=cutoff))
    deleted_bookings = 0
    deleted_photos = 0

    for booking in qs:
        if booking.id_photo:
            deleted_photos += 1
        # post_delete يحذف ملف الصورة من القرص
        booking.delete()
        deleted_bookings += 1

    orphaned = _cleanup_orphan_photos()
    deleted_photos += orphaned

    return {
        'retention_hours': hours,
        'cutoff': cutoff.isoformat(),
        'deleted_bookings': deleted_bookings,
        'deleted_photos': deleted_photos,
    }


def _cleanup_orphan_photos() -> int:
    """حذف ملفات صور غير مرتبطة بأي حجز."""
    media_root = getattr(settings, 'MEDIA_ROOT', None)
    if not media_root:
        return 0

    photos_dir = os.path.join(str(media_root), 'id_photos')
    if not os.path.isdir(photos_dir):
        return 0

    referenced = set(
        Booking.objects.exclude(id_photo='')
        .exclude(id_photo__isnull=True)
        .values_list('id_photo', flat=True)
    )
    referenced_names = {os.path.basename(p) for p in referenced if p}

    removed = 0
    for name in os.listdir(photos_dir):
        path = os.path.join(photos_dir, name)
        if not os.path.isfile(path):
            continue
        if name in referenced_names:
            continue
        try:
            os.remove(path)
            removed += 1
        except OSError:
            pass
    return removed

from django.core.management.base import BaseCommand

from clinics.cleanup import cleanup_old_bookings


class Command(BaseCommand):
    help = 'حذف الحجوزات وصور الهوية الأقدم من مدة الاحتفاظ (افتراضي 24 ساعة)'

    def add_arguments(self, parser):
        parser.add_argument(
            '--hours',
            type=int,
            default=None,
            help='عدد الساعات للاحتفاظ (افتراضي من BOOKING_RETENTION_HOURS)',
        )

    def handle(self, *args, **options):
        result = cleanup_old_bookings(retention_hours=options.get('hours'))
        self.stdout.write(self.style.SUCCESS(
            f"تم الحذف: {result['deleted_bookings']} حجز، "
            f"{result['deleted_photos']} صورة "
            f"(أقدم من {result['retention_hours']} ساعة)"
        ))

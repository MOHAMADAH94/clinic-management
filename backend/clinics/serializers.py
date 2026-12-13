import time

from django.db import IntegrityError, OperationalError, connection, transaction
from rest_framework import serializers

from .booking_window import closed_message_text, is_open as booking_window_is_open
from .models import Clinic, Booking


def _lock_clinic_row(clinic_id):
    """قفل صف العيادة ليمنع منح رقم دور مكرر عند التسجيل المتزامن."""
    clinic = Clinic.objects.select_for_update().get(pk=clinic_id)
    # SQLite لا يدعم SELECT FOR UPDATE فعلياً — نحدّث الصف لنيل قفل كتابة
    if connection.vendor == 'sqlite':
        with connection.cursor() as cursor:
            cursor.execute(
                'UPDATE clinics_clinic SET id = id WHERE id = %s',
                [clinic_id],
            )
    return clinic


class BookingSerializer(serializers.ModelSerializer):
    clinic_name = serializers.CharField(source='clinic.name', read_only=True)
    id_photo_url = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = [
            'id', 'clinic', 'clinic_name',
            'patient_id', 'patient_name', 'mother_name',
            'date_of_birth', 'place_of_birth', 'gender', 'marital_status',
            'phone', 'id_photo', 'id_photo_url', 'queue_number', 'created_at',
        ]
        read_only_fields = ['id', 'created_at', 'queue_number', 'id_photo_url']
        extra_kwargs = {
            'patient_id': {'required': False, 'allow_blank': True},
            'id_photo': {'required': True, 'allow_null': False},
        }

    def get_id_photo_url(self, obj):
        if not obj.id_photo:
            return None
        request = self.context.get('request')
        url = obj.id_photo.url
        if request is not None:
            return request.build_absolute_uri(url)
        return url

    def validate_id_photo(self, value):
        if not value:
            raise serializers.ValidationError('صورة الهوية مطلوبة')
        max_bytes = 2 * 1024 * 1024  # 2MB بعد الضغط من المتصفح
        if getattr(value, 'size', 0) > max_bytes:
            raise serializers.ValidationError('حجم صورة الهوية يجب ألا يتجاوز 2 ميغابايت')
        content_type = getattr(value, 'content_type', '') or ''
        if content_type and not content_type.startswith('image/'):
            raise serializers.ValidationError('الملف يجب أن يكون صورة')
        return value

    def validate_patient_name(self, value):
        name = (value or '').strip()
        if not name:
            raise serializers.ValidationError('الاسم الثلاثي مطلوب')
        return name

    def validate(self, attrs):
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if user and getattr(user, 'is_authenticated', False) and getattr(user, 'is_staff', False):
            return attrs
        if not booking_window_is_open():
            raise serializers.ValidationError({
                'clinic': closed_message_text(),
            })
        return attrs

    def create(self, validated_data):
        validated_data.pop('slot_time', None)
        clinic_id = validated_data['clinic'].pk
        patient_name = validated_data['patient_name'].strip()
        validated_data['patient_name'] = patient_name

        last_error = None
        for attempt in range(8):
            try:
                with transaction.atomic():
                    clinic = _lock_clinic_row(clinic_id)

                    if not clinic.active:
                        raise serializers.ValidationError({'clinic': 'العيادة غير نشطة'})

                    if clinic.is_full():
                        raise serializers.ValidationError({
                            'clinic': 'اكتملت أرقام الدور لهذه العيادة اليوم',
                        })

                    existing = (
                        Booking.objects
                        .select_related('clinic')
                        .filter(patient_name__iexact=patient_name)
                        .first()
                    )
                    if existing:
                        raise serializers.ValidationError({
                            'patient_name': (
                                f'هذا الاسم مسجّل مسبقاً في عيادة «{existing.clinic.name}». '
                                'مسموح بحجز عيادة واحدة فقط لكل شخص.'
                            ),
                        })

                    booking = Booking(
                        clinic=clinic,
                        queue_number=Booking.next_queue_number(clinic),
                        **{k: v for k, v in validated_data.items() if k != 'clinic'},
                    )
                    booking.save()
                    return booking
            except serializers.ValidationError:
                raise
            except (IntegrityError, OperationalError) as exc:
                # تعارض رقم الدور أو قفل SQLite المؤقت — إعادة المحاولة
                last_error = exc
                time.sleep(0.05 * (attempt + 1))
                continue

        raise serializers.ValidationError({
            'clinic': 'تعذّر إتمام التسجيل بسبب ضغط الطلبات، يرجى المحاولة فوراً مرة أخرى',
        }) from last_error


class ClinicSerializer(serializers.ModelSerializer):
    free_slots = serializers.SerializerMethodField()
    booked_slots = serializers.SerializerMethodField()
    occupancy_percent = serializers.SerializerMethodField()
    start_time = serializers.TimeField(format='%H:%M', input_formats=['%H:%M'])

    class Meta:
        model = Clinic
        fields = [
            'id', 'name', 'doctor', 'day', 'slots', 'duration',
            'start_time', 'active', 'created_at',
            'free_slots', 'booked_slots', 'occupancy_percent',
        ]
        read_only_fields = ['id', 'created_at']

    def validate_slots(self, value):
        if value is None or int(value) < 1:
            raise serializers.ValidationError('عدد المواعيد يجب أن يكون 1 على الأقل')
        return value

    def validate_duration(self, value):
        if value is None or int(value) < 5:
            raise serializers.ValidationError('مدة الموعد يجب ألا تقل عن 5 دقائق')
        return value

    def get_free_slots(self, obj):
        return obj.free_slots_count()

    def get_booked_slots(self, obj):
        return obj.booked_slots_count()

    def get_occupancy_percent(self, obj):
        return obj.occupancy_percent()


class ClinicListSerializer(serializers.ModelSerializer):
    free_slots = serializers.SerializerMethodField()
    booked_slots = serializers.SerializerMethodField()
    occupancy_percent = serializers.SerializerMethodField()
    start_time = serializers.TimeField(format='%H:%M')

    class Meta:
        model = Clinic
        fields = [
            'id', 'name', 'doctor', 'day', 'slots', 'duration', 'start_time',
            'active', 'free_slots', 'booked_slots', 'occupancy_percent',
        ]

    def get_free_slots(self, obj):
        return obj.free_slots_count()

    def get_booked_slots(self, obj):
        return obj.booked_slots_count()

    def get_occupancy_percent(self, obj):
        return obj.occupancy_percent()

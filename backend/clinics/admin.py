from django.contrib import admin
from .models import BookingWindowSettings, Clinic, Booking


@admin.register(Clinic)
class ClinicAdmin(admin.ModelAdmin):
    list_display = ['name', 'doctor', 'day', 'slots', 'duration', 'start_time', 'active', 'free_slots_count', 'booked_slots_count']
    list_filter = ['active', 'day']
    search_fields = ['name', 'doctor']
    list_editable = ['active']
    ordering = ['name']
    actions = ['activate_clinics', 'deactivate_clinics']

    def free_slots_count(self, obj):
        return obj.free_slots_count()
    free_slots_count.short_description = 'متاح'

    def booked_slots_count(self, obj):
        return obj.booked_slots_count()
    booked_slots_count.short_description = 'محجوز'

    @admin.action(description='تفعيل العيادات المحددة')
    def activate_clinics(self, request, queryset):
        queryset.update(active=True)

    @admin.action(description='تعطيل العيادات المحددة')
    def deactivate_clinics(self, request, queryset):
        queryset.update(active=False)


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = [
        'queue_number', 'patient_name', 'patient_id', 'mother_name', 'gender',
        'marital_status', 'phone', 'has_id_photo', 'clinic', 'created_at',
    ]
    list_filter = ['clinic', 'gender', 'marital_status']
    search_fields = ['patient_name', 'patient_id', 'mother_name', 'phone', 'place_of_birth']
    readonly_fields = ['created_at', 'queue_number']
    ordering = ['clinic', 'queue_number']

    @admin.display(boolean=True, description='صورة هوية')
    def has_id_photo(self, obj):
        return bool(obj.id_photo)


@admin.register(BookingWindowSettings)
class BookingWindowSettingsAdmin(admin.ModelAdmin):
    list_display = ['open_time', 'close_time', 'updated_at']

    def has_add_permission(self, request):
        return not BookingWindowSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False

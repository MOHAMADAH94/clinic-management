from datetime import time

from django.db import migrations, models


def create_default_window(apps, schema_editor):
    BookingWindowSettings = apps.get_model('clinics', 'BookingWindowSettings')
    BookingWindowSettings.objects.get_or_create(
        pk=1,
        defaults={'open_time': time(18, 0), 'close_time': time(22, 0)},
    )


class Migration(migrations.Migration):

    dependencies = [
        ('clinics', '0008_clinic_display_order'),
    ]

    operations = [
        migrations.AlterModelOptions(
            name='clinic',
            options={'ordering': ['name'], 'verbose_name': 'عيادة', 'verbose_name_plural': 'العيادات'},
        ),
        migrations.RemoveField(
            model_name='clinic',
            name='display_order',
        ),
        migrations.CreateModel(
            name='BookingWindowSettings',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('open_time', models.TimeField(default=time(18, 0), verbose_name='وقت فتح التسجيل')),
                ('close_time', models.TimeField(default=time(22, 0), verbose_name='وقت إغلاق التسجيل')),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={
                'verbose_name': 'نافذة التسجيل',
                'verbose_name_plural': 'نافذة التسجيل',
            },
        ),
        migrations.RunPython(create_default_window, migrations.RunPython.noop),
    ]

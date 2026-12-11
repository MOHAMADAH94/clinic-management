# Generated manually for optional ID photo uploads

import clinics.models
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('clinics', '0006_alter_clinic_slots'),
    ]

    operations = [
        migrations.AddField(
            model_name='booking',
            name='id_photo',
            field=models.ImageField(
                blank=True,
                null=True,
                upload_to=clinics.models.booking_id_photo_path,
                verbose_name='صورة الهوية',
            ),
        ),
    ]

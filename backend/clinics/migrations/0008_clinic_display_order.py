from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('clinics', '0007_booking_id_photo'),
    ]

    operations = [
        migrations.AlterModelOptions(
            name='clinic',
            options={'ordering': ['display_order', 'name'], 'verbose_name': 'عيادة', 'verbose_name_plural': 'العيادات'},
        ),
        migrations.AddField(
            model_name='clinic',
            name='display_order',
            field=models.PositiveIntegerField(default=0, verbose_name='ترتيب العرض'),
        ),
    ]

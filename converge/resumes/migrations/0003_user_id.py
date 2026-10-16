from django.db import migrations, models


class Migration(migrations.Migration):

	dependencies = [
		("resumes", "0002_resumejson"),
	]

	operations = [
		migrations.AddField(
			model_name="resumeembedding",
			name="user_id",
			field=models.BigIntegerField(blank=True, db_index=True, help_text="Account id in the Spring API", null=True),
		),
		migrations.AddField(
			model_name="resumejson",
			name="user_id",
			field=models.BigIntegerField(blank=True, db_index=True, help_text="Account id in the Spring API", null=True),
		),
		migrations.AlterField(
			model_name="resumeembedding",
			name="resume_id",
			field=models.IntegerField(db_index=True, help_text="Profile id in the Spring API", unique=True),
		),
		migrations.AlterField(
			model_name="resumejson",
			name="resume_id",
			field=models.IntegerField(db_index=True, help_text="Profile id in the Spring API", unique=True),
		),
	]

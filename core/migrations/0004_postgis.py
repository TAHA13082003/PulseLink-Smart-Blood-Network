from django.db import migrations

def forward(apps, schema_editor):
    if schema_editor.connection.vendor == "postgresql":
        schema_editor.execute("CREATE EXTENSION IF NOT EXISTS postgis")
        schema_editor.execute("CREATE INDEX core_donor_geo ON core_donor USING gist (geography(ST_MakePoint(longitude, latitude)))")

class Migration(migrations.Migration):
    dependencies = [("core", "0003_event")]
    operations = [migrations.RunPython(forward, migrations.RunPython.noop)]

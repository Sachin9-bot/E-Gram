"""Load permitted public Krishnagiri directory, schemes, and official notices into PostgreSQL."""
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.core.seeding.public_directory import import_reconciled_public_directory
from apps.core.seeding.schemes import import_public_schemes_and_notices


class Command(BaseCommand):
    help = (
        "Loads reconciled PUBLIC Krishnagiri District (LGD 531), 11 Development Blocks, "
        "333 Village Panchayats, 26 official schemes, and official portal notices with provenance."
    )

    def handle(self, *args, **options):
        now = timezone.now()
        dir_report = import_reconciled_public_directory(now=now)
        scheme_report = import_public_schemes_and_notices(now=now)

        self.stdout.write(
            self.style.SUCCESS(
                f"Loaded reconciled PUBLIC Krishnagiri data (District LGD {dir_report['district_lgd_code']}): "
                f"{dir_report['blocks_total']} blocks (created {dir_report['blocks_created']}, updated {dir_report['blocks_updated']}), "
                f"{dir_report['panchayats_total']} Village Panchayats (created {dir_report['panchayats_created']}, "
                f"updated {dir_report['panchayats_updated']}, reassigned to Anchetty {dir_report['reassigned_to_anchetty']}), "
                f"{scheme_report['schemes_imported']} schemes, and {scheme_report['public_notices_imported']} official notices."
            )
        )

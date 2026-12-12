"""Modular deterministic district-wide DEMO seeding & validation command."""
import os
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from apps.core.seeding.demo_civic import seed_district_demo_civic_data
from apps.core.seeding.demo_users import seed_demo_users_and_sample_panchayats
from apps.core.seeding.demo_workflows import seed_demo_workflows_and_audits
from apps.core.seeding.public_directory import import_reconciled_public_directory
from apps.core.seeding.schemes import import_public_schemes_and_notices
from apps.core.seeding.validation import (
    clear_generated_demo_data,
    validate_enriched_dataset,
)


class Command(BaseCommand):
    help = (
        "Deterministically populate district-wide synthetic DEMO records across all "
        "11 reconciled Krishnagiri blocks while strictly isolating PUBLIC vs DEMO data."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--seed",
            type=int,
            default=20261212,
            help="Deterministic PRNG seed (default: 20261212).",
        )
        parser.add_argument(
            "--clear-demo",
            action="store_true",
            help="Remove only generated DEMO records and exit (preserves all PUBLIC data).",
        )
        parser.add_argument(
            "--rebuild",
            action="store_true",
            help="Clear generated DEMO records before seeding fresh deterministic DEMO data.",
        )
        parser.add_argument(
            "--validate-only",
            action="store_true",
            help="Run data integrity and classification validation checks without writing.",
        )

    def _check_production_guard(self):
        if not settings.DEBUG and os.environ.get("ALLOW_DEMO_SEED", "").lower() != "true":
            raise CommandError(
                "Refusing to run DEMO data seeding or deletion when DEBUG=False. "
                "Set ALLOW_DEMO_SEED=true only in explicitly isolated staging/demo environments."
            )

    def handle(self, *args, **options):
        seed_value = options["seed"]
        now = timezone.now()

        if options["validate_only"]:
            summary = validate_enriched_dataset(strict_demo_targets=True)
            self.stdout.write(f"Validation summary: {summary}")
            if not summary["valid"]:
                raise CommandError(
                    "Dataset validation failed:\n- " + "\n- ".join(summary["errors"])
                )
            self.stdout.write(self.style.SUCCESS("All dataset validation checks passed."))
            return

        self._check_production_guard()

        if options["clear_demo"] and not options["rebuild"]:
            cleared = clear_generated_demo_data(remove_base_demo_accounts=False)
            self.stdout.write(self.style.WARNING(f"Cleared DEMO records: {cleared}"))
            return

        if options["rebuild"]:
            cleared = clear_generated_demo_data(remove_base_demo_accounts=False)
            self.stdout.write(self.style.WARNING(f"Cleared existing DEMO records: {cleared}"))

        # 1. Ensure authoritative reconciled PUBLIC directory & schemes exist
        dir_stats = import_reconciled_public_directory(now=now)
        sch_stats = import_public_schemes_and_notices(now=now)
        self.stdout.write(
            f"Public Directory: {dir_stats['blocks_total']} blocks, {dir_stats['panchayats_total']} VPs; "
            f"Schemes: {sch_stats['schemes_imported']} PUBLIC."
        )

        # 2. Seed synthetic admin accounts & 13 DEMO sample Panchayats
        demo_users = seed_demo_users_and_sample_panchayats(now=now)
        self.stdout.write(
            f"Demo Users: {demo_users['total_demo_users']} accounts, "
            f"{len(demo_users['sample_vps'])} DEMO sample Panchayats."
        )

        # 3. Seed district-wide DEMO facilities, development works & announcements
        civic_stats = seed_district_demo_civic_data(
            seed_value=seed_value,
            demo_users=demo_users,
            now=now,
        )
        self.stdout.write(f"Demo Civic Data: {civic_stats}")

        # 4. Seed workflow submissions, reviews across all statuses, and audit history
        wf_stats = seed_demo_workflows_and_audits(
            seed_value=seed_value,
            demo_users=demo_users,
            now=now,
        )
        self.stdout.write(f"Demo Workflows & Audits: {wf_stats}")

        # 5. Validate final enriched dataset
        summary = validate_enriched_dataset(strict_demo_targets=True)
        if not summary["valid"]:
            raise CommandError(
                "Post-seed validation failed:\n- " + "\n- ".join(summary["errors"])
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"District DEMO seeding complete and validated: "
                f"{summary['public_blocks']} PUBLIC blocks, {summary['public_panchayats']} PUBLIC VPs, "
                f"{summary['demo_panchayats']} DEMO sample VPs, {summary['public_schemes']} PUBLIC schemes, "
                f"{summary['demo_facilities']} DEMO facilities, {summary['demo_works']} DEMO works, "
                f"{summary['demo_announcements']} DEMO announcements, {summary['demo_users']} demo users, "
                f"{summary['review_requests']} review requests, {summary['audit_events']} audit events."
            )
        )

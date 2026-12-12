# E Gram — Krishnagiri Digital Panchayat: 10-Minute Collector Demonstration Guide

> **Reminder:** This is an independent demonstration prototype. Never imply official government endorsement, API integration, or live departmental data authority. Every sample record must remain clearly labelled `DEMO`.

## Pre-Demo Checklist
1. Confirm PostgreSQL 17, Django backend (`http://127.0.0.1:8000`), and Vite frontend (`http://127.0.0.1:5173`) are running.
2. Verify `seed_demo` has populated the Krishnagiri working block list and sample Panchayats.
3. Have both a desktop/laptop browser and a responsive mobile viewport (DevTools mobile view or phone on local network) ready.

---

## 10-Minute Live Walkthrough

| Time | Screen / Flow | Key Talking Points |
|---|---|---|
| **0:00 – 1:00** | **Problem & Objective** (`/`) | Explain the citizen discovery challenge across portals. Point out the explicit **Independent Prototype** disclaimer banner and footer. |
| **1:00 – 3:00** | **District → Block → Panchayat Navigation** (`/blocks`, `/panchayats`) | Show verified counts gating (*"Directory validation in progress"* when unverified), search by name/code, filter by block, and freshness badges. |
| **3:00 – 5:00** | **Panchayat Profile & Provenance** (`/panchayats/:id`) | Show LGD/provisional code, **"Awaiting verification"** / **"Not available"** fallbacks (zero fabricated data), and mandatory **Source Citation** (`DataSource` + retrieval date + last updated date). |
| **5:00 – 7:00** | **Civic Modules & Tamil Mobile Experience** (`/facilities`, `/works`, `/announcements`, `/schemes`) | Switch header toggle to **தமிழ்**, show Tamil Unicode rendering, filter Development Works (noting zero fabricated amounts), Grama Sabha notices, and mobile responsive PWA layout. |
| **7:00 – 9:00** | **Approval Workflow & District Completeness Dashboard** (`/admin/login` → `/admin/panchayat`, `/admin/block`, `/admin/district`) | Sign in as `demo_panchayat` → create/submit draft → sign in as `demo_block` → review & approve/request correction → view DB-computed completeness, stale records, and CSV export in `/admin/district` (and note `demo_superadmin` cannot approve government records). |
| **9:00 – 10:00** | **Pilot Scope & Next Steps** (`/about`) | Propose validating the block/Panchayat directory against official records and selecting 1 pilot block (10–20 Panchayats) for structured evaluation. |

## Specific Requests to Officials
- Permission to evaluate the concept with DRDA / Assistant Director (Panchayats) / selected BDOs.
- Guidance on identifying a suitable pilot block and verifying official Panchayat lists/codes.
- Direction on technical review (DIO / NIC / TNeGA) and applicable government procurement/funding rules.

## What to Avoid
- Do **not** imply the prototype is an official Krishnagiri District or TNRD portal.
- Do **not** present `DEMO` counts or sample profiles as actual district statistics.
- Do **not** request direct contract awards or claim unverified departmental integrations.

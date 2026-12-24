import re
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from ..auth import AuthenticatedStaff, verify_supabase_staff
from ..database import get_supabase
from ..schemas import BedCountPatch, ShelterCreate, ShelterOut, ShelterUpdate

router = APIRouter(prefix="/api/v1/shelters", tags=["Shelters"])


def _row_to_shelter(row: dict) -> ShelterOut:
    return ShelterOut(
        id=str(row["id"]),
        name=str(row["name"]),
        category=row.get("category") or "all",
        description=row.get("description") or "",
        address=row.get("address") or "",
        neighborhood=row.get("neighborhood") or "",
        location={
            "latitude": float(row["latitude"]),
            "longitude": float(row["longitude"]),
        },
        totalBeds=int(row["total_beds"]),
        availableBeds=int(row["available_beds"]),
        timings=row.get("timings") or "Open 24/7",
        checkInTime=row.get("check_in_time") or "",
        checkOutTime=row.get("check_out_time") or "",
        isOpen24Hours=bool(row.get("is_open_24_hours", False)),
        isActive=bool(row.get("is_active", True)),
        phone=row.get("phone") or "",
        backupPhone=row.get("backup_phone"),
        contactName=row.get("contact_name"),
        email=row.get("email"),
        website=row.get("website"),
        facilities=list(row.get("facilities") or []),
        rules=list(row.get("rules") or []),
        updatedAt=str(row.get("updated_at") or datetime.now(timezone.utc).isoformat()),
        updatedBy=row.get("updated_by"),
    )


def _shelter_to_row(payload: ShelterCreate | ShelterUpdate, shelter_id: str, updated_by: str) -> dict:
    return {
        "id": shelter_id,
        "name": payload.name.strip(),
        "category": payload.category,
        "description": payload.description.strip(),
        "address": payload.address.strip(),
        "neighborhood": payload.neighborhood.strip(),
        "latitude": payload.location.latitude,
        "longitude": payload.location.longitude,
        "total_beds": payload.totalBeds,
        "available_beds": payload.availableBeds,
        "timings": payload.timings.strip(),
        "check_in_time": payload.checkInTime.strip(),
        "check_out_time": payload.checkOutTime.strip(),
        "is_open_24_hours": payload.isOpen24Hours,
        "is_active": payload.isActive,
        "phone": payload.phone.strip(),
        "backup_phone": payload.backupPhone.strip() if payload.backupPhone else None,
        "contact_name": payload.contactName.strip() if payload.contactName else None,
        "email": payload.email.strip() if payload.email else None,
        "website": payload.website.strip() if payload.website else None,
        "facilities": payload.facilities,
        "rules": payload.rules,
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "updated_by": updated_by,
    }


def _slugify(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower().strip()).strip("-")[:36]
    suffix = datetime.now(timezone.utc).strftime("%H%M%S")
    return f"{slug or 'shelter'}-{suffix}"


@router.get("", response_model=list[ShelterOut])
def list_shelters(
    search: str | None = Query(default=None),
    category: str | None = Query(default=None),
    open_only: bool = Query(default=False),
    include_inactive: bool = Query(default=False),
):
    supabase = get_supabase()
    query = supabase.table("shelters").select("*").order("name")
    if not include_inactive:
        query = query.eq("is_active", True)
    if category and category != "all":
        query = query.in_("category", [category, "all"])
    if open_only:
        query = query.gt("available_beds", 0)

    res = query.execute()
    rows = res.data or []

    if search and search.strip():
        needle = search.strip().lower()
        rows = [
            row
            for row in rows
            if needle in " ".join([
                str(row.get("name", "")),
                str(row.get("address", "")),
                str(row.get("neighborhood", "")),
                str(row.get("description", "")),
                " ".join(row.get("facilities") or []),
            ]).lower()
        ]

    return [_row_to_shelter(row) for row in rows]


@router.get("/{shelter_id}", response_model=ShelterOut)
def get_shelter(shelter_id: str):
    supabase = get_supabase()
    res = supabase.table("shelters").select("*").eq("id", shelter_id).maybe_single().execute()
    if not res or not res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shelter not found")
    return _row_to_shelter(res.data)


@router.post("", response_model=ShelterOut, status_code=status.HTTP_201_CREATED)
def create_shelter(
    payload: ShelterCreate,
    staff: AuthenticatedStaff = Depends(verify_supabase_staff),
):
    supabase = get_supabase()
    shelter_id = payload.id.strip() if payload.id else _slugify(payload.name)
    row = _shelter_to_row(payload, shelter_id, staff.email)
    res = supabase.table("shelters").insert(row).execute()
    if not res.data:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unable to create shelter")
    return _row_to_shelter(res.data[0])


@router.put("/{shelter_id}", response_model=ShelterOut)
def update_shelter(
    shelter_id: str,
    payload: ShelterUpdate,
    staff: AuthenticatedStaff = Depends(verify_supabase_staff),
):
    supabase = get_supabase()
    row = _shelter_to_row(payload, shelter_id, staff.email)
    res = supabase.table("shelters").update(row).eq("id", shelter_id).execute()
    if not res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shelter not found")
    return _row_to_shelter(res.data[0])


@router.patch("/{shelter_id}/beds", response_model=ShelterOut)
def update_shelter_beds(
    shelter_id: str,
    payload: BedCountPatch,
    staff: AuthenticatedStaff = Depends(verify_supabase_staff),
):
    supabase = get_supabase()
    res = (
        supabase.table("shelters")
        .update({
            "available_beds": payload.availableBeds,
            "total_beds": payload.totalBeds,
            "updated_at": datetime.now(timezone.utc).isoformat(),
            "updated_by": staff.email,
        })
        .eq("id", shelter_id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shelter not found")
    return _row_to_shelter(res.data[0])


@router.delete("/{shelter_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_shelter(
    shelter_id: str,
    _staff: AuthenticatedStaff = Depends(verify_supabase_staff),
):
    supabase = get_supabase()
    res = supabase.table("shelters").delete().eq("id", shelter_id).execute()
    if not res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Shelter not found")


@router.post("/seed", response_model=list[ShelterOut])
def seed_sample_shelters(
    staff: AuthenticatedStaff = Depends(verify_supabase_staff),
):
    """Seeds sample Tamil Nadu & India shelter entries into Supabase PostgreSQL."""
    supabase = get_supabase()
    now = datetime.now(timezone.utc).isoformat()
    sample_rows = [
        {
            "id": "chennai-gcc-shelter-desk",
            "name": "Greater Chennai Corporation — Homeless Night Shelter Desk",
            "category": "all",
            "description": "Municipal night shelter referral and emergency rescue desk connecting homeless individuals across Chennai to the nearest open shelter ward.",
            "address": "Ripon Building, EVR Periyar Salai, Chennai, Tamil Nadu 600003",
            "neighborhood": "Central Chennai",
            "latitude": 13.0819,
            "longitude": 80.2719,
            "total_beds": 60,
            "available_beds": 18,
            "timings": "Open 24/7 (Helpline & Placement)",
            "check_in_time": "Anytime (24/7)",
            "check_out_time": "Flexible",
            "is_open_24_hours": True,
            "is_active": True,
            "phone": "1913",
            "contact_name": "GCC Duty Officer",
            "facilities": ["meals", "showers", "bedding", "water", "medical", "wheelchair"],
            "rules": ["No ID required for emergency rescue.", "Call 1913 for nearest open GCC night shelter."],
            "updated_at": now,
            "updated_by": staff.email,
        },
        {
            "id": "madurai-urban-shelter",
            "name": "Madurai Corporation — Urban Shelter Support Point",
            "category": "all",
            "description": "24/7 civic emergency shelter guidance point near Thallakulam supporting night stay referrals, drinking water, and ambulance links.",
            "address": "Arignar Anna Maligai, Thallakulam, Madurai, Tamil Nadu 625002",
            "neighborhood": "Thallakulam",
            "latitude": 9.9391,
            "longitude": 78.1217,
            "total_beds": 40,
            "available_beds": 12,
            "timings": "Open 24/7 Emergency Support",
            "check_in_time": "Anytime",
            "check_out_time": "8:00 AM",
            "is_open_24_hours": True,
            "is_active": True,
            "phone": "112",
            "contact_name": "Corporation Desk",
            "facilities": ["meals", "bedding", "water", "medical", "wheelchair"],
            "rules": ["Call 112 for urgent placement.", "Women helpline: 181. Childline: 1098."],
            "updated_at": now,
            "updated_by": staff.email,
        },
        {
            "id": "coimbatore-townhall-shelter",
            "name": "Coimbatore Corporation — Night Shelter Assistance Point",
            "category": "all",
            "description": "Accessible urban shelter referral point offering clean night bunks, drinking water, and emergency medical coordination.",
            "address": "Big Bazaar St, Town Hall, Coimbatore, Tamil Nadu 641001",
            "neighborhood": "Town Hall",
            "latitude": 10.9969,
            "longitude": 76.9616,
            "total_beds": 45,
            "available_beds": 16,
            "timings": "Open 24/7 Emergency Support",
            "check_in_time": "5:30 PM – 10:00 PM",
            "check_out_time": "8:00 AM",
            "is_open_24_hours": True,
            "is_active": True,
            "phone": "112",
            "contact_name": "Shift Coordinator",
            "facilities": ["meals", "showers", "bedding", "water", "charging", "storage"],
            "rules": ["No ID required for urgent overnight stays."],
            "updated_at": now,
            "updated_by": staff.email,
        },
    ]
    res = supabase.table("shelters").upsert(sample_rows, on_conflict="id").execute()
    return [_row_to_shelter(row) for row in (res.data or [])]

from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from ..auth import AuthenticatedStaff, verify_supabase_staff
from ..database import get_supabase
from ..schemas import BookingCreate, BookingOut, BookingStatusPatch

router = APIRouter(prefix="/api/v1/bookings", tags=["Bookings"])


def _row_to_booking(row: dict) -> BookingOut:
    return BookingOut(
        id=str(row["id"]),
        referenceCode=str(row["reference_code"]),
        shelterId=str(row["shelter_id"]),
        shelterName=str(row["shelter_name"]),
        shelterAddress=str(row.get("shelter_address") or ""),
        shelterPhone=str(row.get("shelter_phone") or ""),
        shelterTimings=str(row.get("shelter_timings") or ""),
        guestName=str(row["guest_name"]),
        age=int(row["age"]),
        nativePlace=str(row["native_place"]),
        gender=row["gender"],
        phone=row.get("phone"),
        status=row["status"],
        bedsAfterBooking=int(row["beds_after_booking"]),
        totalBedsAtBooking=int(row["total_beds_at_booking"]),
        createdAt=str(row.get("created_at") or datetime.now(timezone.utc).isoformat()),
    )


@router.get("", response_model=list[BookingOut])
def list_bookings(
    shelter_id: str | None = Query(default=None),
    reference_code: str | None = Query(default=None),
):
    supabase = get_supabase()
    query = supabase.table("bookings").select("*").order("created_at", desc=True)
    if shelter_id:
        query = query.eq("shelter_id", shelter_id)
    if reference_code:
        query = query.eq("reference_code", reference_code.strip().upper())
    res = query.execute()
    return [_row_to_booking(row) for row in (res.data or [])]


@router.post("", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def create_booking(payload: BookingCreate):
    """Atomically reserves 1 bed via PostgreSQL RPC and returns the booking pass + live beds left."""
    supabase = get_supabase()
    try:
        res = supabase.rpc(
            "book_shelter_bed",
            {
                "p_shelter_id": payload.shelterId,
                "p_guest_name": payload.guestName.strip(),
                "p_age": payload.age,
                "p_native_place": payload.nativePlace.strip(),
                "p_gender": payload.gender,
                "p_phone": payload.phone.strip() if payload.phone else None,
            },
        ).execute()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    row = res.data[0] if isinstance(res.data, list) and res.data else res.data
    if not row or not isinstance(row, dict):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not complete bed booking",
        )
    return _row_to_booking(row)


@router.post("/{booking_id}/cancel", response_model=BookingOut)
def cancel_booking(booking_id: str):
    """Atomically cancels a booking and restores +1 available bed to the shelter."""
    supabase = get_supabase()
    try:
        res = supabase.rpc("cancel_shelter_booking", {"p_booking_id": booking_id}).execute()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    row = res.data[0] if isinstance(res.data, list) and res.data else res.data
    if not row or not isinstance(row, dict):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    return _row_to_booking(row)


@router.patch("/{booking_id}/status", response_model=BookingOut)
def update_booking_status(
    booking_id: str,
    payload: BookingStatusPatch,
    _staff: AuthenticatedStaff = Depends(verify_supabase_staff),
):
    supabase = get_supabase()
    res = (
        supabase.table("bookings")
        .update({"status": payload.status})
        .eq("id", booking_id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    return _row_to_booking(res.data[0])

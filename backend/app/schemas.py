from typing import Literal
from pydantic import BaseModel, Field, model_validator

ShelterCategory = Literal["all", "men", "women", "family", "youth"]
GuestGender = Literal["Male", "Female", "Transgender / Other"]
BookingStatus = Literal["confirmed", "checked_in", "cancelled"]


class Coordinates(BaseModel):
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)


class ShelterBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=160)
    category: ShelterCategory = "all"
    description: str = ""
    address: str = Field(..., min_length=1)
    neighborhood: str = ""
    location: Coordinates
    totalBeds: int = Field(..., ge=0)
    availableBeds: int = Field(..., ge=0)
    timings: str = "Open 24/7"
    checkInTime: str = ""
    checkOutTime: str = ""
    isOpen24Hours: bool = False
    isActive: bool = True
    phone: str = Field(..., min_length=2)
    backupPhone: str | None = None
    contactName: str | None = None
    email: str | None = None
    website: str | None = None
    facilities: list[str] = Field(default_factory=list)
    rules: list[str] = Field(default_factory=list)

    @model_validator(mode="after")
    def validate_bed_bounds(self) -> "ShelterBase":
        if self.availableBeds > self.totalBeds:
            raise ValueError("availableBeds cannot exceed totalBeds")
        return self


class ShelterCreate(ShelterBase):
    id: str | None = None


class ShelterUpdate(ShelterBase):
    pass


class ShelterOut(ShelterBase):
    id: str
    updatedAt: str
    updatedBy: str | None = None


class BedCountPatch(BaseModel):
    availableBeds: int = Field(..., ge=0)
    totalBeds: int = Field(..., ge=0)

    @model_validator(mode="after")
    def validate_bed_bounds(self) -> "BedCountPatch":
        if self.availableBeds > self.totalBeds:
            raise ValueError("availableBeds cannot exceed totalBeds")
        return self


class BookingCreate(BaseModel):
    shelterId: str = Field(..., min_length=1)
    guestName: str = Field(..., min_length=1, max_length=120)
    age: int = Field(..., ge=1, le=120)
    nativePlace: str = Field(..., min_length=1, max_length=140)
    gender: GuestGender
    phone: str | None = None


class BookingStatusPatch(BaseModel):
    status: BookingStatus


class BookingOut(BaseModel):
    id: str
    referenceCode: str
    shelterId: str
    shelterName: str
    shelterAddress: str
    shelterPhone: str
    shelterTimings: str
    guestName: str
    age: int
    nativePlace: str
    gender: GuestGender
    phone: str | None = None
    status: BookingStatus
    bedsAfterBooking: int
    totalBedsAtBooking: int
    createdAt: str

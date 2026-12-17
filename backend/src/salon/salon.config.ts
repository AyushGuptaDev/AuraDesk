export const salonConfig = {
  name: 'Aura Salon',
  timezone: 'Asia/Kolkata',
  openingHours: {
    monday: { opensAt: '10:00', closesAt: '18:00' },
    tuesday: { opensAt: '10:00', closesAt: '18:00' },
    wednesday: { opensAt: '10:00', closesAt: '18:00' },
    thursday: { opensAt: '10:00', closesAt: '18:00' },
    friday: { opensAt: '10:00', closesAt: '18:00' },
    saturday: { opensAt: '10:00', closesAt: '18:00' },
    sunday: null,
  },
} as const;

// Asia/Kolkata uses UTC+05:30 for the dates we schedule.
export const salonUtcOffset = '+05:30';
export const slotIntervalMinutes = 15;

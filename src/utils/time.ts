/**
 * Formats an ISO timestamp into a short, friendly relative time string.
 */
export function formatUpdatedAgo(isoString: string): string {
  const timestamp = Date.parse(isoString);
  if (Number.isNaN(timestamp)) {
    return 'Recently updated';
  }

  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSeconds < 60) {
    return 'Updated just now';
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `Updated ${diffMinutes}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `Updated ${diffHours}h ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) {
    return 'Updated yesterday';
  }
  if (diffDays < 30) {
    return `Updated ${diffDays}d ago`;
  }
  return `Updated ${new Date(timestamp).toLocaleDateString()}`;
}

export function getBedStatus(availableBeds: number, totalBeds: number) {
  if (totalBeds <= 0 || availableBeds <= 0) {
    return {
      status: 'full' as const,
      label: 'Full',
      ratio: 0,
    };
  }
  const ratio = Math.min(1, Math.max(0, availableBeds / totalBeds));
  if (availableBeds <= 3 || ratio <= 0.15) {
    return {
      status: 'limited' as const,
      label: 'Low Beds',
      ratio,
    };
  }
  return {
    status: 'available' as const,
    label: 'Beds Open',
    ratio,
  };
}

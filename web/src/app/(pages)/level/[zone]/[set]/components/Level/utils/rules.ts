import { Restriction } from '@/app/(pages)/level/[zone]/[set]/components/Level/constants';
import { isDefined } from '@/common/utils/is';

export function formatRestriction({
  restriction,
  zoneNumber,
  onlyDiff = false,
}: {
  restriction: Restriction;
  zoneNumber: number;
  onlyDiff?: boolean;
}): string | null {
  if (!restriction) {
    return null;
  }

  if (onlyDiff) {
    return typeof restriction === 'object' ? (restriction[zoneNumber] ?? null) : null;
  }

  if (typeof restriction === 'string') {
    return restriction;
  }

  for (let zone = zoneNumber; zone >= 1; zone--) {
    const restrictionString = restriction[zone];

    if (restrictionString) {
      return restrictionString;
    }
  }

  return null;
}

export function formatRestrictions({
  restrictions,
  zoneNumber,
  onlyDiff,
}: {
  restrictions: Restriction[];
  zoneNumber: number;
  onlyDiff?: boolean;
}): string[] {
  return restrictions
    .map((restriction) =>
      formatRestriction({
        restriction,
        zoneNumber,
        onlyDiff,
      }),
    )
    .filter(isDefined);
}

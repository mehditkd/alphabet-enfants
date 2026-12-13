// Parent-only screens reached by a direct link (/charte, /programme): without an open parent
// area, send the visitor to the parental gate first (same rule as /parents/enfant/[id]).

import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { isParentAreaOpen } from './gate';

/** True when the screen may be shown; otherwise redirects to `/parents` (the gate). */
export function useParentGuard(): boolean {
  const [allowed, setAllowed] = useState(() => isParentAreaOpen());
  useFocusEffect(
    useCallback(() => {
      const open = isParentAreaOpen();
      setAllowed(open);
      if (!open) router.replace('/parents');
    }, []),
  );
  return allowed;
}

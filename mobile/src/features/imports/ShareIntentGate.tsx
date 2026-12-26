import { useRouter, useSegments } from 'expo-router';
import { useShareIntentContext, type ShareIntent } from 'expo-share-intent';
import { useEffect, useRef } from 'react';

import { useAuth } from '../../auth/AuthContext';
import { shareStep } from './shareStep';

/** Opens the import screen when another app shares something with Cookette. Renders nothing. */
export function ShareIntentGate() {
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext();
  const { status } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  const wasOnImport = useRef(false);
  const openedFor = useRef<ShareIntent | null>(null);

  useEffect(() => {
    // A session that expires on the import screen sends the user to Login: the share opens again after it.
    if (status === 'signedOut') openedFor.current = null;

    const step = shareStep({
      status,
      hasShareIntent,
      segments,
      wasOnImport: wasOnImport.current,
      alreadyOpened: openedFor.current === shareIntent,
    });
    wasOnImport.current = status === 'signedIn' && segments[0] === 'import';

    if (step === 'open') {
      openedFor.current = shareIntent;
      router.push('/import');
    } else if (step === 'discard') {
      resetShareIntent();
    }
  }, [status, hasShareIntent, shareIntent, segments, router, resetShareIntent]);

  return null;
}

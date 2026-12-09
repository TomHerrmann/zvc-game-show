'use client';

import { useEffect, useState } from 'react';

import { ScreenView } from '@/components/ScreenView';
import { connect, gameChannel } from '@/lib/game/realtime';
import type { PublicState } from '@/lib/game/types';

/** Projector window: shows whatever the host publishes. Press F for fullscreen. */
export function ScreenClient({ code }: { code: string }) {
  const [state, setState] = useState<PublicState | null>(null);
  const [joinUrl, setJoinUrl] = useState('');

  useEffect(() => {
    setJoinUrl(`${window.location.origin}/play/${code}`);
    const client = connect('screen', code);
    const ch = gameChannel(client, code);
    ch.subscribe('state', (msg) => {
      const next = msg.data as PublicState;
      setState((prev) => (prev && prev.seq > next.seq ? prev : next));
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'f' || e.key === 'F') {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      client.close();
    };
  }, [code]);

  return (
    <div className="stage-wrap">
      <ScreenView state={state} code={code} joinUrl={joinUrl} />
    </div>
  );
}

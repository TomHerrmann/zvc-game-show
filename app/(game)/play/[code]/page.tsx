import { notFound } from 'next/navigation';

import { isRoomCode } from '@/lib/game/roomCode';
import { PlayClient } from './PlayClient';

export default async function PlayPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const upper = code.toUpperCase();
  if (!isRoomCode(upper)) notFound();
  return <PlayClient code={upper} />;
}

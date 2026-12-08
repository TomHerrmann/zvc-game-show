import { notFound } from 'next/navigation';

import { isRoomCode } from '@/lib/game/roomCode';
import { ScreenClient } from './ScreenClient';

export default async function ScreenPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const upper = code.toUpperCase();
  if (!isRoomCode(upper)) notFound();
  return <ScreenClient code={upper} />;
}

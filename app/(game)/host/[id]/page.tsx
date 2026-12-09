import { notFound } from 'next/navigation';

import { requireAdmin } from '@/lib/auth';
import type { RunOrderEntry } from '@/lib/game/types';
import { resolveSteps } from '@/lib/sessions';
import { HostClient } from './HostClient';

export const dynamic = 'force-dynamic';

export default async function HostSession({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const payload = await requireAdmin(`/host/${id}`);
  const session = await payload.findByID({ collection: 'game-sessions', id, depth: 1 }).catch(() => null);
  if (!session) notFound();
  const steps = await resolveSteps(payload, (session.runOrder as RunOrderEntry[]) || []);
  const title = typeof session.show === 'object' && session.show ? session.show.title : 'Game show';
  return (
    <HostClient
      sessionId={session.id}
      code={session.roomCode}
      title={title}
      steps={steps}
      startStep={Math.min(session.currentStep ?? -1, steps.length - 1)}
      ended={session.status === 'ended'}
    />
  );
}

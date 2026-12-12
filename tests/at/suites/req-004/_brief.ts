import type { BriefSnapshot } from '../../../../supabase/functions/_shared/discovery-brief.ts';
import type { DiscoverySut, Session } from './_contract.ts';

export async function liveBrief(sut: DiscoverySut, session: Session, projectId: string): Promise<BriefSnapshot> {
  const read = await sut.readConversation(session, projectId);
  if (!read.ok || !read.value.brief) throw new Error('Discovery has no live brief.');
  return read.value.brief;
}

export async function agreeKeyTopics(sut: DiscoverySut, session: Session, organizationId: string, projectId: string): Promise<BriefSnapshot> {
  for (let round = 0; round < 6; round++) {
    const brief = await liveBrief(sut, session, projectId);
    const open = brief.topics.find((topic) => topic.key && (topic.state.kind !== 'agreed' || topic.needsReview === true));
    if (!open) return brief;
    const accepted = await sut.briefAction(session, { organizationId, projectId, action: 'accept', topicId: open.id, baseRevision: brief.revision });
    if (!accepted.ok) throw new Error(`the ${open.title} suggestion was refused: ${accepted.reason}`);
  }
  throw new Error('the key topics did not settle');
}

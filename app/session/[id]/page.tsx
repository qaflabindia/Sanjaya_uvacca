import SessionController from '@/components/SessionController';
import { getSessionStateAction } from '@/app/actions';

// Force dynamic because we use global store
export const dynamic = 'force-dynamic';

export default async function SessionPage({
    params,
}: {
    params: Promise<{ id: string }>
}) {
    const { id } = await params;
    const initialState = await getSessionStateAction(id);

    return <SessionController sessionId={id} initialState={initialState} />
}

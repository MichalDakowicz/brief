import { lazy } from 'react';
import { Capture } from '../features/capture/Capture';
import { useNavigation } from './Navigation';
const Shelf = lazy(() => import('../features/projects/Shelf').then((module) => ({ default: module.Shelf })));
const Project = lazy(() => import('../features/projects/Project').then((module) => ({ default: module.Project })));
const Inbox = lazy(() => import('../features/briefs/Inbox').then((module) => ({ default: module.Inbox })));
const BriefPage = lazy(() => import('../features/briefs/BriefPage').then((module) => ({ default: module.BriefPage })));
const Chats = lazy(() => import('../features/chats/Chats').then((module) => ({ default: module.Chats })));
const Desk = lazy(() => import('../features/desk/Desk').then((module) => ({ default: module.Desk })));
const Settings = lazy(() => import('../features/settings/Settings').then((module) => ({ default: module.Settings })));
const Search = lazy(() => import('../features/search/Search').then((module) => ({ default: module.Search })));
const Preview = lazy(() => import('../features/preview/Preview').then((module) => ({ default: module.Preview })));
export function RouteContent({ path }: { path: string }) {
  const nav = useNavigation();
  const url = new URL(path, location.origin),
    parts = url.pathname.split('/').filter(Boolean),
    params = url.searchParams;
  if (parts[0] === 'projects')
    return parts[1] ? <Project key={parts[1]} id={parts[1]} /> : <Shelf folderId={params.get('folder') ?? undefined} />;
  if (parts[0] === 'inbox') return <Inbox />;
  if (parts[0] === 'brief' && parts[1])
    return <BriefPage key={parts[1]} id={parts[1]} highlight={params.get('highlight') ?? ''} />;
  if (parts[0] === 'chats')
    return (
      <Chats
        id={parts[1] === 'new' ? undefined : parts[1]}
        newChat={parts[1] === 'new'}
        briefIds={(params.get('briefs') ?? '').split(',').filter(Boolean)}
      />
    );
  if (parts[0] === 'desk')
    return (
      <Desk
        key={params.get('pair') ?? 'desk'}
        screen={parts[1] === 'screen'}
        initialPair={params.get('pair') === '1'}
        commandName={params.get('command') ?? ''}
      />
    );
  if (parts[0] === 'settings') return <Settings section={parts[1]} />;
  if (parts[0] === 'search') return <Search params={params} />;
  if (parts[0] === 'preview') return <Preview key={params.get('url') ?? ''} url={params.get('url') ?? ''} />;
  if (parts[0] === 'capture')
    return (
      <Capture
        quick
        initial={[params.get('title'), params.get('text'), params.get('url')].filter(Boolean).join('\n')}
        onDone={() => nav.open('/dump', 'dump', { replace: true })}
      />
    );
  return <Capture />;
}

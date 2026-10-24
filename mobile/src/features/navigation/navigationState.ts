import type { Route } from '../../lib/model';

export type RootScreen = 'dump' | 'projects' | 'inbox' | 'chats' | 'desk';
export type NavigationState = { stack: Route[]; scrollRequest: number };
export type NavigationAction = { type: 'go'; route: Route } | { type: 'root'; route: Route } | { type: 'back' } | { type: 'tab'; screen: RootScreen } | { type: 'restore'; stack: Route[] };

export function navigationRoot(stack: Route[]): RootScreen {
  for (let index = stack.length - 1; index >= 0; index--) {
    const screen = stack[index]!.screen;
    if (screen === 'project') return 'projects';
    if (screen === 'dump' || screen === 'projects' || screen === 'inbox' || screen === 'chats' || screen === 'desk') return screen;
  }
  return stack.some(route => route.screen === 'brief') ? 'projects' : 'dump';
}

export function navigationState(state: NavigationState, action: NavigationAction): NavigationState {
  if (action.type === 'restore') return action.stack.length ? { ...state, stack: action.stack } : state;
  if (action.type === 'back') return state.stack.length > 1 ? { ...state, stack: state.stack.slice(0, -1) } : state;
  if (action.type === 'go') return { ...state, stack: [...state.stack, action.route] };
  if (action.type === 'root') return { ...state, stack: [action.route] };
  const current = state.stack.at(-1)!;
  if (current.screen === action.screen && !(current.screen === 'desk' && current.pair)) {
    return { ...state, scrollRequest: state.scrollRequest + 1 };
  }
  return { ...state, stack: [{ screen: action.screen }] };
}

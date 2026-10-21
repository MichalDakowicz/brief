import { Archive, ArrowDownToLine, ArrowDownWideNarrow, ArrowLeft, ArrowRight, ArrowUp, Bell, Bug, Check, ChevronDown, ChevronRight, CircleHelp, Clipboard, Code, Copy, CornerDownRight, FileText, Folder, Image, Lightbulb, List, Menu, MessageCircle, Mic, Monitor, MoreHorizontal, Palette, Pin, Plus, Search, Send, Settings, Shield, SlidersHorizontal, Square, Terminal, Trash2, Type, Undo2, X, Mail, Camera, Eye, EyeOff, LogOut, Play, SquarePen, Link, Clock, WifiOff } from 'lucide-react-native';
import { colors } from '../design/tokens';

const icons = { archive: Archive, dump: ArrowDownToLine, sort: ArrowDownWideNarrow, back: ArrowLeft, right: ArrowRight, up: ArrowUp, bell: Bell, glitch: Bug, check: Check, down: ChevronDown, next: ChevronRight, question: CircleHelp, clipboard: Clipboard, code: Code, copy: Copy, note: CornerDownRight, doc: FileText, projects: Folder, picture: Image, idea: Lightbulb, list: List, menu: Menu, chats: MessageCircle, mic: Mic, desk: Monitor, more: MoreHorizontal, design: Palette, pin: Pin, plus: Plus, research: Search, search: Search, send: Send, settings: Settings, shield: Shield, filter: SlidersHorizontal, removal: Square, terminal: Terminal, drop: Trash2, text: Type, undo: Undo2, close: X, github: Code, email: Mail, camera: Camera, eye: Eye, eyeOff: EyeOff, signout: LogOut, play: Play, edit: SquarePen, link: Link, clock: Clock, offline: WifiOff };
export type IconName = keyof typeof icons;
export function Icon({ name, size = 20, color = colors.secondary }: { name: IconName; size?: number; color?: string }) {
  const Glyph = icons[name];
  return <Glyph size={size} color={color} strokeWidth={1.8} aria-hidden />;
}

import type { ReactNode } from 'react';
export type MenuItem = {
  label: string;
  detail?: string;
  icon?: string;
  danger?: boolean;
  disabled?: boolean;
  checked?: boolean;
  separatorBefore?: boolean;
  action?: () => void | Promise<void>;
  items?: MenuItem[];
};
export type Toast = { id: string; text: string; undo?: () => void; error?: boolean };
export type Dialog = { title: string; body: ReactNode; wide?: boolean; dirty?: boolean; variant?: 'filing' | 'answer' };
export type Menu = { title: string; detail?: string; variant?: 'shelf'; items: MenuItem[]; x: number; y: number };
export type MenuPoint = { x?: number; y?: number; detail?: string; variant?: 'shelf' };
export type UIValue = {
  toast: (text: string, undo?: () => void, error?: boolean) => void;
  dialog: (value: Dialog | null) => void;
  menu: (title: string, items: MenuItem[], point?: MenuPoint) => void;
  confirm: (title: string, body: string, action?: string) => Promise<boolean>;
  close: () => void;
  report: (error: unknown) => void;
};

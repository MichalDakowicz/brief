import type { ReactNode } from 'react';
export type MenuItem = {
  label: string;
  detail?: string;
  icon?: string;
  danger?: boolean;
  disabled?: boolean;
  action?: () => void | Promise<void>;
  items?: MenuItem[];
};
export type Toast = { id: string; text: string; undo?: () => void; error?: boolean };
export type Dialog = { title: string; body: ReactNode; wide?: boolean; dirty?: boolean };
export type Menu = { title: string; items: MenuItem[]; x: number; y: number };
export type UIValue = {
  toast: (text: string, undo?: () => void, error?: boolean) => void;
  dialog: (value: Dialog | null) => void;
  menu: (title: string, items: MenuItem[], point?: { x: number; y: number }) => void;
  confirm: (title: string, body: string, action?: string) => Promise<boolean>;
  close: () => void;
  report: (error: unknown) => void;
};

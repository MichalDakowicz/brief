import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';
export function Button({
  children,
  icon,
  tone = 'normal',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children?: ReactNode;
  icon?: IconName;
  tone?: 'normal' | 'live' | 'ghost' | 'danger';
  className?: string;
}) {
  return (
    <button type="button" className={'button ' + tone + ' ' + className} {...props}>
      {icon && <Icon name={icon} size={16} />} {children}
    </button>
  );
}
export { IconButton } from './IconButton';

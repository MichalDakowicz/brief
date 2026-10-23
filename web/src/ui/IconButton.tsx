import type { ButtonHTMLAttributes } from 'react';
import { Icon, type IconName } from './Icon';
export function IconButton({
  name,
  label,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { name: IconName; label: string }) {
  return (
    <button type="button" className={'icon-button ' + className} aria-label={label} title={label} {...props}>
      <Icon name={name} />
    </button>
  );
}

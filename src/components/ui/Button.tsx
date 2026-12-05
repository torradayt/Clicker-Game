import React, { forwardRef } from 'react';

type Variant = 'plain' | 'ghost' | 'outline' | 'ink' | 'coral' | 'danger';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'sm' | 'md' | 'lg';
  block?: boolean;
  tip?: string;
  tipSide?: 'right' | 'down' | 'up' | 'left';
  icon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'plain', size = 'md', block, tip, tipSide = 'down', icon, children, className = '', ...rest },
  ref,
) {
  const classes = ['btn', variant !== 'plain' ? variant : '', size !== 'md' ? size : '', block ? 'block' : '', tip ? `tip ${tipSide}` : '', className]
    .filter(Boolean).join(' ');
  return (
    <button ref={ref} className={classes} data-tip={tip} {...rest}>
      {icon}
      {children}
    </button>
  );
});

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tip?: string;
  tipSide?: 'right' | 'down' | 'up' | 'left';
  active?: boolean;
  size?: 'sm' | 'md';
  children: React.ReactNode;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { tip, tipSide = 'down', active, size = 'md', className = '', children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      className={`icon-btn ${active ? 'active' : ''} ${size === 'sm' ? 'sm' : ''} ${tip ? `tip ${tipSide}` : ''} ${className}`}
      data-tip={tip}
      {...rest}
    >
      {children}
    </button>
  );
});

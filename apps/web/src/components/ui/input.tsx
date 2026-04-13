'use client';

import { InputHTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-slate-300 mb-1.5"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={cn(
            'w-full px-3.5 py-2.5 min-h-[44px]',
            'bg-surface border rounded-lg',
            'text-sm text-slate-100',
            'placeholder:text-slate-500',
            'transition-colors duration-200',
            'focus:outline-none focus:ring-2',
            'disabled:bg-surface-200/50 disabled:text-slate-500 disabled:cursor-not-allowed',
            error
              ? 'border-danger focus:ring-danger/50 focus:border-danger'
              : 'border-surface-200 focus:ring-primary/50 focus:border-primary',
            className,
          )}
          {...props}
        />
        {error && (
          <p
            id={`${inputId}-error`}
            className="mt-1.5 text-xs text-danger-400"
            role="alert"
          >
            {error}
          </p>
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';

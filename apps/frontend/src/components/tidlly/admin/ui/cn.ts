import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// shadcn/ui's class helper: later classes win over earlier ones.
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

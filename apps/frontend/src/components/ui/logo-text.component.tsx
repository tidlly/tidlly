import React from 'react';
import { LogoHorizontal } from '@gitroom/frontend/components/new-layout/logo';

// tidlly lockup: the brand guide's horizontal logo (icon + Bodoni Moda wordmark).
export const LogoTextComponent = () => {
  return (
    <span className="inline-flex items-center">
      <LogoHorizontal />
    </span>
  );
};

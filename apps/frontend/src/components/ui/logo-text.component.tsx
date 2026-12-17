import React from 'react';
import { LogoHorizontal } from '@gitroom/frontend/components/new-layout/logo';

// tidlly wordmark on its own (the brand rule keeps the t icon out of word lockups).
export const LogoTextComponent = () => {
  return (
    <span className="inline-flex items-center">
      <LogoHorizontal />
    </span>
  );
};

import React from 'react';
import { LogoHorizontal } from '@gitroom/frontend/components/new-layout/logo';

// Tidlly wordmark on its own (the brand rule keeps the t icon out of word lockups).
export const LogoTextComponent = () => {
  return (
    <span className="inline-flex items-center">
      <LogoHorizontal />
    </span>
  );
};

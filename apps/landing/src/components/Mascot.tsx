'use client';

import { useEffect, useRef, useState } from 'react';
import { Twinkle } from './twinkle/Twinkle';

// Tidlly's mascot, Twinkle (components/twinkle, from movin.design). Its fur is drawn by a
// WebGL shader every frame, so the character is mounted only while it is on screen (and never
// where CSS hides it). Its eyes follow the pointer, the fur parts where it's stroked, and a
// press makes it hop. With reduced motion the runtime draws one still frame; where WebGL2 is
// missing the space stays empty.
export function Mascot() {
  const box = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { rootMargin: '120px' });
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} className="pz-mascot" aria-hidden="true">
      {onScreen ? <Twinkle decorative hop /> : null}
    </div>
  );
}

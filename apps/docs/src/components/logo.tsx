import { BASE_PATH } from '@/lib/config';

// A network's or an AI client's logo: public/networks and public/clients, the same files
// as the landing site. Decorative, the name is always written next to it.
export function Logo({ src, size = 20 }: { src: string; size?: number }) {
  return (
    <img
      src={`${BASE_PATH}/${src}`}
      alt=""
      width={size}
      height={size}
      style={{ width: size, height: size }}
      // the SVG marks have no background of their own, white keeps dark ones visible
      className={`not-prose inline-block shrink-0 rounded-[22%] object-contain align-middle ${src.endsWith('.svg') ? 'bg-white p-[2px]' : ''}`}
    />
  );
}

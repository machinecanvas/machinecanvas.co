/** Stands in for Next's links and router in the preview, which is one page and keeps the screen in the #. */
import { useSyncExternalStore, type ComponentProps } from "react";

const here = () => `/${location.hash.slice(1)}`;
const go = (path: string) => {
  location.hash = path.slice(1);
  scrollTo(0, 0);
};
const onMove = (tell: () => void) => {
  addEventListener("hashchange", tell);
  return () => removeEventListener("hashchange", tell);
};

export const usePathname = () => useSyncExternalStore(onMove, here);

const router = { push: go, replace: go };
export const useRouter = () => router;

export default function Link({ href, onClick, ...rest }: ComponentProps<"a"> & { href: string }) {
  return <a {...rest} href={`#${href.slice(1)}`} onClick={(e) => { onClick?.(e); if (!e.defaultPrevented) { e.preventDefault(); go(href); } }} />;
}

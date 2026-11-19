import { useWindowDimensions } from 'react-native';


export const BREAKPOINT_DESKTOP = 900;
export const BREAKPOINT_WIDE = 1200;
export const CONTENT_MAX_WIDTH = 1180;
export const FORM_MAX_WIDTH = 520;

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= BREAKPOINT_DESKTOP;
  const isWide = width >= BREAKPOINT_WIDE;

  const columns = width >= BREAKPOINT_WIDE ? 3 : width >= 760 ? 2 : 1;
  return { width, height, isDesktop, isWide, columns };
}

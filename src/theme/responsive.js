import { useWindowDimensions } from 'react-native';

// Breakpoints de la app. Mobile-first: debajo de 900 se comporta como celular.
export const BREAKPOINT_DESKTOP = 900;
export const BREAKPOINT_WIDE = 1200;
export const CONTENT_MAX_WIDTH = 1180;
export const FORM_MAX_WIDTH = 520;

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= BREAKPOINT_DESKTOP;
  const isWide = width >= BREAKPOINT_WIDE;
  // Grilla del catálogo: 1 columna en celular, 2 en tablet, 3 en desktop.
  const columns = width >= BREAKPOINT_WIDE ? 3 : width >= 760 ? 2 : 1;
  return { width, height, isDesktop, isWide, columns };
}

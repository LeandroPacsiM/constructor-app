import { StyleSheet, View } from 'react-native';
import { CONTENT_MAX_WIDTH } from '../theme/responsive';

// Contenedor centrado con ancho máximo para que las pantallas no se estiren
// en el navegador. En celular ocupa todo el ancho.
export default function PageContainer({ children, style, maxWidth = CONTENT_MAX_WIDTH }) {
  return (
    <View style={[styles.outer, style]}>
      <View style={[styles.inner, { maxWidth }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, width: '100%' },
  inner: { flex: 1, width: '100%', alignSelf: 'center' },
});

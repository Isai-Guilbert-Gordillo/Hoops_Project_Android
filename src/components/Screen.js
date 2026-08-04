import React from 'react';
import { ScrollView, RefreshControl } from 'react-native';
import { colors } from '../theme/colors';
import { globalStyles } from '../theme/styles';
import ScreenBg from './ScreenBg';
import { useBottomInset } from './Fab';

// Contenedor estandar: fondo synthwave + scroll con pull-to-refresh.
// `fab` flota sobre el scroll (accion principal de la pantalla).
export default function Screen({ children, onRefresh, refreshing = false, contentStyle, fab }) {
  const bottomInset = useBottomInset();
  return (
    <ScreenBg>
      <ScrollView
        contentContainerStyle={[
          globalStyles.scrollContent,
          // el ultimo elemento no debe quedar bajo el FAB (56dp + margen + inset)
          fab && { paddingBottom: 96 + bottomInset },
          contentStyle,
        ]}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.orange}
              colors={[colors.orange, colors.pink]}
              progressBackgroundColor={colors.cardBg}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
      {fab}
    </ScreenBg>
  );
}

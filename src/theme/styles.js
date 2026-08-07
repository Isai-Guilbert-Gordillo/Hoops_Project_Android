import { StyleSheet } from 'react-native';
import { colors, fonts, RADIUS } from './colors';

export const globalStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgDark,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },

  // Titulos: siempre fuente pixel y MAYUSCULAS, igual que .page-title en la web.
  pageTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: 25,
    lineHeight: 35,
    color: colors.textMain,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  pageSubtitle: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.textMuted,
    marginBottom: 20,
    lineHeight: 22,
  },
  // Etiqueta superior tipo "— TEMPORADA 2026"
  eyebrow: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: colors.cyan,
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 10,
  },
  // Encabezado de lista nativo (mismo vocabulario que <SectionHeader />).
  sectionTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.orange,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 12,
    marginTop: 26, // proximidad: mas aire arriba del encabezado que debajo
  },

  text: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.textMain,
  },
  textMuted: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.textMuted,
  },
  textSmall: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.textMuted,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginVertical: 14,
  },

  // Tablas estilo .kp-table
  tableWrap: {
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: RADIUS,
    overflow: 'hidden',
    backgroundColor: colors.cardBg,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 106, 0, 0.08)',
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  tableHeaderText: {
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    color: colors.orange,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
  },
  tableCell: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.textMain,
  },

  errorText: {
    fontFamily: fonts.body,
    color: colors.danger,
    fontSize: 13,
    marginBottom: 12,
  },
});

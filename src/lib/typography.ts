/**
 * Typography System for FCI SELLER Admin Panel
 * Font family: Inter (--font-sans)
 */

export const typography = {
  fonts: {
    sans: 'var(--font-sans)',
    heading: 'var(--font-sans)',
  } as const,

  weights: {
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  } as const,

  scale: {
    display: 'var(--font-size-display)',
    heroTitle: 'var(--font-size-hero-title)',
    pageTitle: 'var(--font-size-page-title)',
    sectionTitle: 'var(--font-size-section-title)',
    cardTitle: 'var(--font-size-card-title)',
    productName: 'var(--font-size-product-name)',
    body: 'var(--font-size-body)',
    secondaryText: 'var(--font-size-secondary-text)',
    caption: 'var(--font-size-caption)',
    buttonText: 'var(--font-size-button-text)',
    sidebar: 'var(--font-size-sidebar)',
    tableHeader: 'var(--font-size-table-header)',
    tableContent: 'var(--font-size-table-content)',
    inputText: 'var(--font-size-input-text)',
    badge: 'var(--font-size-badge)',
  } as const,

  usage: {
    pageHeadings: '600-700',
    sectionHeadings: '600',
    productNames: '500-600',
    bodyText: '400',
    buttons: '500-600',
    prices: '600-700',
    tables: 'Inter 400-500',
  } as const,
} as const;

export type TypographyScale = keyof typeof typography.scale;
export type TypographyWeight = keyof typeof typography.weights;

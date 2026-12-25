export const TYPOGRAPHY = Object.freeze({
  display: 64,
  h1: 36,
  h2: 26,
  body: 20,
  caption: 16,
  fontDisplay: "Cinzel, Georgia, serif",
  fontBody: "Nunito, Arial, Helvetica, sans-serif",
  buttonLetterSpacing: 0.2,
  lineHeight: 1.4
});

export function installTypographyTokens(doc = document) {
  const style = doc.documentElement.style;
  style.setProperty('--font-display', TYPOGRAPHY.fontDisplay);
  style.setProperty('--font-body', TYPOGRAPHY.fontBody);
  style.setProperty('--type-display', `${TYPOGRAPHY.display}px`);
  style.setProperty('--type-h1', `${TYPOGRAPHY.h1}px`);
  style.setProperty('--type-h2', `${TYPOGRAPHY.h2}px`);
  style.setProperty('--type-body', `${TYPOGRAPHY.body}px`);
  style.setProperty('--type-caption', `${TYPOGRAPHY.caption}px`);
}

export async function loadTypographyFonts() {
  if (!document.fonts) return;
  await Promise.all([
    document.fonts.load('700 64px "Cinzel"'),
    document.fonts.load('400 20px "Nunito"'),
    document.fonts.load('600 20px "Nunito"'),
    document.fonts.load('700 20px "Nunito"')
  ]);
  await document.fonts.ready;
}

export function stageTextResolution(scene) {
  const canvas = scene?.game?.canvas;
  const cssWidth = Number.parseFloat(canvas?.style?.width) || canvas?.clientWidth || canvas?.getBoundingClientRect?.().width || scene?.scale?.displaySize?.width || 1280;
  const stageScale = Math.max(0.01, cssWidth / 1280);
  return Math.min(3, Math.max(2, (window.devicePixelRatio || 1) * stageScale));
}

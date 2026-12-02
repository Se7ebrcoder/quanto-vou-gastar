/** Vibração curta de confirmação (quando o aparelho suporta). Ignorada silenciosamente nos demais. */
export function hapticTap(durationMs = 12) {
  try {
    navigator.vibrate?.(durationMs);
  } catch {
    // Alguns navegadores bloqueiam a vibração sem interação do usuário.
  }
}

/** A day name inside a sentence: Spanish writes it in lowercase ("comida del
 *  lunes"), English keeps the capital ("Monday lunch"). */
export function dayInSentence(dayName: string, locale: string): string {
  return locale === 'en' ? dayName : dayName.toLocaleLowerCase(locale)
}

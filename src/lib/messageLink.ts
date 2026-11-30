/** Open the device's messaging app without sending anything automatically. */
export function messageLink(phone: string | null | undefined): string | null {
  if (!phone?.trim() || !/^[+\d\s().-]+$/.test(phone.trim())) return null;
  let number = phone.trim().replace(/[\s().-]/g, "");
  if (number.startsWith("00")) number = `+${number.slice(2)}`;
  if (/^0\d{9}$/.test(number)) number = `+353${number.slice(1)}`;
  if (/^353\d{9}$/.test(number)) number = `+${number}`;
  return /^\+?\d{7,15}$/.test(number) ? `sms:${number}` : null;
}
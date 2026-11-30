// Normalize supplier phone numbers for WhatsApp. Kenyan local numbers are converted to +254;
// international numbers are accepted only in E.164-like form. Placeholder values are rejected.
export function waNumber(phone) {
  const text = String(phone || "").trim();
  if (!text || /not given/i.test(text)) return "";

  let digits = text.replace(/\D/g, "");
  if (/^0[17]\d{8}$/.test(digits)) digits = "254" + digits.slice(1);
  else if (/^[17]\d{8}$/.test(digits)) digits = "254" + digits;

  // Kenya numbers are common in this app; allow other international numbers only when
  // the user explicitly supplied a country-code number.
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  if (text.startsWith("+") && digits.length >= 8 && digits.length <= 15 && !digits.startsWith("0")) return digits;
  return "";
}

export const waLink = (phone, text = "") => {
  const number = waNumber(phone);
  return number ? "https://wa.me/" + number + (text ? "?text=" + encodeURIComponent(text) : "") : "";
};

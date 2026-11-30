// Turns a saved phone number into the digits WhatsApp needs (2547XXXXXXXX), or "" when there is no real number.
// The backend asked for a phone on every supplier, so suppliers added without one hold a "not given ..." placeholder.
export function waNumber(phone) {
  const text = String(phone || "");
  if (!text || /not given/i.test(text)) return "";
  let d = text.replace(/\D/g, "");
  if (d.startsWith("0")) d = "254" + d.slice(1);
  else if (/^[17]\d{8}$/.test(d)) d = "254" + d;
  return d.length >= 11 && d.length <= 15 ? d : "";
}

export const waLink = (phone, text = "") => {
  const n = waNumber(phone);
  return n ? "https://wa.me/" + n + (text ? "?text=" + encodeURIComponent(text) : "") : "";
};

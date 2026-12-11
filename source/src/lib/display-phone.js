import { waNumber } from "./order-message.js";

// The number a customer can read and dial, in the local 01… shape.
// shop phone as customers dial it (the WhatsApp number without the 20 country code)
export function displayPhone() {
  return "0" + waNumber().replace(/^20/, "");
}

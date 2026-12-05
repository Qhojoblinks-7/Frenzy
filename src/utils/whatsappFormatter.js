import { WHATSAPP_NUMBER, DELIVERY_ZONES, PAYMENT_METHODS } from '../data/config';
import { formatCurrency } from './formatCurrency';

function isMobile() {
  if (typeof window === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

function buildDeepLink(message) {
  return `whatsapp://send?phone=${WHATSAPP_NUMBER}&text=${encodeURIComponent(message)}`;
}

function buildWebLink(message) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

function formatPlacedTime() {
  const d = new Date();
  const opts = {
    timeZone: 'Africa/Accra',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  };
  const [datePart, timePart] = d.toLocaleString('en-GH', opts).split(', ');
  return `${datePart} at ${timePart}`;
}

const ITEM_EMOJIS = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];

function itemEmoji(index) {
  return ITEM_EMOJIS[index] || `${index + 1}.`;
}

export function buildOrderMessage({
  items,
  itemsSubtotal,
  deliveryFee,
  grandTotal,
  fulfillmentType,
  zoneId,
  payment,
  customerName,
  customerPhone,
  customerAddress,
  notes,
  orderCode,
}) {
  const zone = DELIVERY_ZONES.find((z) => z.id === zoneId);
  const zoneLabel = zone ? zone.label : '—';
  const paymentMethod = PAYMENT_METHODS.find((m) => m.id === payment);
  const paymentLabel = paymentMethod ? paymentMethod.label : payment;
  const paymentShort = payment === 'momo' ? 'MoMo' : payment === 'cod' ? 'Cash' : paymentLabel;

  const lines = [];
  lines.push(`🚨 *NEW ORDER — #${orderCode}* 🚨`);
  lines.push(
    fulfillmentType === 'pickup'
      ? '🏷️ *Type:* 🏪 Pickup'
      : `🏷️ *Type:* 🛵 Delivery (${zoneLabel})`,
  );
  lines.push(`⏰ *Placed:* ${formatPlacedTime()}`);
  lines.push('');

  lines.push('*ITEMS ORDERED:*');
  items.forEach((item, index) => {
    const addOnTotal = item.addOns.reduce((a, addOn) => a + addOn.price, 0);
    const unitPrice = item.price + addOnTotal;
    const lineTotal = unitPrice * item.qty;
    lines.push(
      `${itemEmoji(index)} *${item.qty}x ${item.name}${item.size ? ` (${item.size.label})` : ''}* — ${formatCurrency(lineTotal)}`,
    );
    item.addOns.forEach((addOn) => {
      lines.push(`   + ${addOn.name} (+${formatCurrency(addOn.price)})`);
    });
    const note = notes[item.cartItemId];
    if (note) lines.push(`   📝 _Prep Note: ${note}_`);
  });

  lines.push('');
  lines.push('*BILLING:*');
  lines.push(`• Items: ${formatCurrency(itemsSubtotal)}`);
  lines.push(`• Delivery: ${deliveryFee > 0 ? formatCurrency(deliveryFee) : 'Negotiated with restaurant'}`);
  lines.push(`• *GRAND TOTAL: ${formatCurrency(grandTotal)}* (${paymentShort})`);

  lines.push('');
  if (customerName || customerPhone || customerAddress) {
    lines.push('*DELIVERY DETAILS:*');
    lines.push(`👤 ${customerName || '—'} | ☎️ ${customerPhone || '—'}`);
    if (customerAddress) {
      lines.push(`📍 ${customerAddress}${zoneLabel && zoneLabel !== '—' ? `, ${zoneLabel}` : ''}`);
      if (/https?:\/\//.test(customerAddress)) {
        lines.push(`🗺️ Maps Pin: ${customerAddress}`);
      } else {
        lines.push('🗺️ Maps Pin: [Share your Google Maps link]');
      }
    }
  }

  const message = lines.join('\n');
  const url = isMobile() ? buildDeepLink(message) : buildWebLink(message);
  return { message, url };
}

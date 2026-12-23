const BUYER_PHONE_PATTERN = /^\+?[\d\s()-]{7,20}$/;

export function parsePurchaseRequest(body) {
  const input = body && typeof body === 'object' ? body : {};
  const listingId = typeof input.listingId === 'string' ? input.listingId.trim() : '';
  const buyerName = typeof input.buyerName === 'string' ? input.buyerName.trim() : '';
  const buyerPhone = typeof input.buyerPhone === 'string' ? input.buyerPhone.trim() : '';
  const buyerNote = typeof input.buyerNote === 'string' ? input.buyerNote.trim() : '';
  const quantity = Number(input.quantity);

  if (!listingId || !buyerName || buyerName.length > 100 || !BUYER_PHONE_PATTERN.test(buyerPhone) || buyerNote.length > 1000 || !Number.isFinite(quantity) || quantity <= 0) {
    return { valid: false, error: 'Enter your name, a valid phone number, and a positive quantity.' };
  }

  return {
    valid: true,
    data: { listingId, buyerName, buyerPhone, buyerNote, quantity },
  };
}

export function canTransitionOrderStatus(currentStatus, nextStatus) {
  return (currentStatus === 'PENDING' && ['ACCEPTED', 'REJECTED'].includes(nextStatus)) ||
    (currentStatus === 'ACCEPTED' && nextStatus === 'COMPLETED');
}

export function calculateOrderTotal(quantity, unitPrice) {
  const parsedQuantity = Number(quantity);
  const parsedUnitPrice = Number(unitPrice);
  if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0 || !Number.isFinite(parsedUnitPrice) || parsedUnitPrice < 0) {
    throw new RangeError('Quantity must be positive and unit price must be non-negative.');
  }
  const total = parsedQuantity * parsedUnitPrice;
  if (!Number.isFinite(total)) throw new RangeError('Order total is outside the supported range.');
  return total;
}

export function toApiObject(document) {
  if (!document) return null;

  const value = typeof document.toObject === 'function' ? document.toObject() : { ...document };
  value.id = String(value._id ?? value.id);
  delete value._id;
  delete value.__v;
  return value;
}

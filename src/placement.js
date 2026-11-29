export const slotCount = 40;
export const initialSlot = 20;
export const storageKey = 'fixture-studio.loading-bar-placement.v1';

export function slotOffset(slot) {
  // Schematic spacing in the preview scene only.
  return 0.18 + (slot - 1) * 0.032;
}

export function decodePlacement(record) {
  try {
    const slot = JSON.parse(record)?.slot;
    return Number.isInteger(slot) && slot >= 1 && slot <= slotCount ? slot : null;
  } catch {
    return null;
  }
}

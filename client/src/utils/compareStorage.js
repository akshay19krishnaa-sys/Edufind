const STORAGE_KEY = "edufind_compare_ids";
export const MAX_COMPARE = 3;

export function getCompareList() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_COMPARE) : [];
  } catch {
    return [];
  }
}

export function isInCompare(id) {
  if (!id) return false;
  return getCompareList().includes(String(id));
}

export function addToCompare(id) {
  if (!id) return { success: false, message: "Invalid institute ID" };
  const current = getCompareList();
  const strId = String(id);
  if (current.includes(strId)) {
    return { success: false, message: "Institute is already in your comparison list" };
  }
  if (current.length >= MAX_COMPARE) {
    return {
      success: false,
      message: `You can compare up to ${MAX_COMPARE} institutes at a time. Please remove one first.`,
    };
  }
  const updated = [...current, strId];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event("edufind:compare-updated"));
  return { success: true, count: updated.length };
}

export function removeFromCompare(id) {
  if (!id) return [];
  const current = getCompareList();
  const updated = current.filter((item) => item !== String(id));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event("edufind:compare-updated"));
  return updated;
}

export function clearCompare() {
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event("edufind:compare-updated"));
}


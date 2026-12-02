/** Çocuk profili silindikten sonra veli panelinin ve cihazdaki seçimin yeni durumu (saf, birim testli). */
type ChildLike = { id: string };

export function afterChildDeleted<T extends ChildLike>(children: T[], deletedId: string, activeId: string | null) {
  const remaining = children.filter((c) => c.id !== deletedId);
  return {
    remaining,
    showId: remaining[0]?.id ?? null, // panel kalan ilk çocuğu gösterir
    clearActive: activeId === deletedId, // silinen çocuk bu cihazda seçiliyse seçim kalkar
    noneLeft: remaining.length === 0, // çocuk kalmadı → "Kim çalışıyor?" ekranına (yeni profil ekleme)
  };
}

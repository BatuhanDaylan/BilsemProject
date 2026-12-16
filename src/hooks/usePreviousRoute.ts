import { useNavigation } from 'expo-router';

/**
 * Yığında bu ekranın hemen altındaki ekranın adı (yoksa null). "Geri", yalnızca altta beklenen adım varsa
 * router.back() yapsın diye: denemeler/geçişler boyunca yığında başka ekranlar birikebiliyor ve körlemesine
 * back() ilgisiz bir ekrana (ör. eski bir kayıt ekranına) dönüp döngü oluşturuyordu.
 */
export function usePreviousRoute(): () => string | null {
  const navigation = useNavigation();
  return () => {
    const state = navigation.getState();
    if (!state || state.index <= 0) return null;
    return state.routes[state.index - 1]?.name ?? null;
  };
}

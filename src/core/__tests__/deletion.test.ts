import { afterChildDeleted } from '../deletion';

const kids = [
  { id: 'a', name: 'Ada', grade: 1 },
  { id: 'b', name: 'Can', grade: 2 },
];

describe('afterChildDeleted: çocuk profili silinince', () => {
  test('silinen, cihazda seçili çocuksa seçim kalkar; panel kalan çocuğa geçer', () => {
    expect(afterChildDeleted(kids, 'a', 'a')).toEqual({ remaining: [kids[1]], showId: 'b', clearActive: true, noneLeft: false });
  });
  test('başka çocuk seçiliyse seçim korunur', () => {
    expect(afterChildDeleted(kids, 'b', 'a')).toEqual({ remaining: [kids[0]], showId: 'a', clearActive: false, noneLeft: false });
  });
  test('son çocuk silinince çocuk ekleme ekranına dönülür', () => {
    expect(afterChildDeleted([kids[0]], 'a', null)).toEqual({ remaining: [], showId: null, clearActive: false, noneLeft: true });
  });
});

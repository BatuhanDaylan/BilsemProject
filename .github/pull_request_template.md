## Ne değişti, neden?
<!-- 1-3 cümle. İlgili issue varsa: Closes #12 -->

## Nasıl test edildi?
<!-- Hangi ekranda ne denendi; tablet/telefon; web/Android -->

## Kontrol listesi
- [ ] `npm run typecheck`, `npx expo lint`, `npm test` geçiyor (CI de çalıştırır)
- [ ] Yeni/değişen soru üreteci varsa: çözücü testine kuralı eklendi (tek doğru cevap)
- [ ] Migration varsa: yeni dosya (uygulanmış migration düzenlenmedi), `npm run check:backend` geçiyor
- [ ] Yeni tablo varsa: RLS açık + `grant ... to authenticated`
- [ ] Sır yok (`.env`, `supabase/.env`, anahtar, DB adresi diff'te değil)
- [ ] Mimari karar varsa `DECISIONS.md`'ye yazıldı

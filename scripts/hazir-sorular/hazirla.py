"""Hazır görselli soru paketlerini uygulamanın biçimine çevirir, etiketler ve denetler.

Kullanım: python -I scripts/hazir-sorular/hazirla.py <paketlerin-acildigi-klasor> <cikti-klasoru>
Çıktı: <cikti>/manifest.json (sorular) + <cikti>/img/*.webp (sıkıştırılmış görseller) + <cikti>/rapor.txt.
Kaynak paketler güvenilmez veri sayılır: yalnızca JSON okunur ve görseller Pillow ile yeniden kodlanır.
"""
import glob
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
from collections import Counter, defaultdict

from PIL import Image, ImageDraw, ImageFont

sys.stdout.reconfigure(encoding='utf-8')
SRC, OUT = sys.argv[1], sys.argv[2]
IMG = os.path.join(OUT, 'img')
os.makedirs(IMG, exist_ok=True)

DIFF = {'kolay': 2, 'orta': 3, 'zor': 4, 'cok_zor': 5}

# Paketteki alt başlık → uygulamadaki beceri (src/core/types.ts SKILLS).
SKILL = {
    'sekil_oruntusu': 'pattern', 'matris_tamamlama': 'matrix', 'gorsel_benzesim': 'analogy',
    'farkli_olani_bul': 'odd', 'iliskilendirme': 'relation', 'figursel_esitlik': 'balance',
    'gorsel_bellek': 'memory', 'sifreleme': 'cipher', 'konum_hafizasi': 'span', 'yon_takibi': 'path',
    'kareyi_tamamla': 'complete', 'parcalari_birlestir': 'assemble', 'gorsel_tamamlama': 'closure',
    'yapboz': 'puzzle', 'golge_eslestirme': 'shadow', 'desen_tarama': 'subgrid', 'gizli_sifre': 'hidden',
    'sekil_sayma': 'count', 'fark_bulma': 'difference', 'bicim_sabitligi': 'constancy',
    'negatif_sekil': 'negative', 'zihinsel_dondurme': 'rotation', 'ayna_simetrisi': 'mirror',
    'kup_sayma': 'cubes', 'kagit_katlama': 'fold', 'kusbakisi': 'topview', 'kup_acinimi': 'cubenet',
    'sekil_cevirme': 'rotation',
}

# Paketteki kalıp → uygulamadaki tip etiketi (src/core/variants.ts). Üreteçteki bir tiple aynı kural ise o
# kimlik kullanılır (zayıf tip pekiştirmesi iki kaynağı birlikte sayar); değilse yeni kimlik (VARIANTS'a eklenir).
VARIANT = {
    'pattern': {'tekrar': 'cycle', 'sekil_dolu': 'cycle', 'renk_sayisi': 'cycle', 'yon': 'rotate',
                'sayma': 'count-step'},
    'matrix': {'matris_0': 'row-col', 'matris_1': 'row-col', 'matris_2': 'rotate-step',
               'matris_3': 'count-step', 'matris_4': 'latin'},
    'analogy': {'benzesim_0': 'color', 'benzesim_1': 'shape', 'benzesim_2': 'rotate',
                'benzesim_3': 'count', 'benzesim_4': 'fill'},
    'odd': {'ortak_ozellik_0': 'color', 'ortak_ozellik_1': 'shape', 'ortak_ozellik_2': 'dots',
            'ortak_ozellik_3': 'direction', 'ortak_ozellik_4': 'fill',
            **{f'iliskisi_farkli_{i}': 'pair-rule' for i in range(5)}},
    'relation': {f'iliski_{i}': 'figure-pair' for i in range(5)},
    'balance': {'birim_esitligi': 'equation'},
    'memory': {'gorsel_karti_hatirla': 'grid-recall', 'sirali_gorsel_bellek': 'sequence-recall',
               'eksik_gorsel': 'missing-item', 'esli_gorsel_bellek': 'pair-recall', 'gorseli_tani': 'recognize'},
    'cipher': {'kod_cozme': 'forward', 'eksik_sifre': 'forward', 'nokta_sifresi': 'forward',
               'ters_sifreleme': 'reverse', 'tablo_sifresi': 'table'},
    'span': {'sayili_konum': 'order-recall', 'isaretli_konumlar': 'marked-cells',
             'renkli_konum_esleme': 'shape-places', 'tek_konum_hatirla': 'single-place', 'kayip_konum': 'lost-place'},
    'path': {'oklarla_konum': 'arrows', 'hedefe_ulas': 'route-arrows', 'yolun_oklari': 'route-arrows',
             'ters_yol': 'reverse-route', 'yon_degistirme': 'turns'},
    'complete': {'kareli_parca': 'missing-piece', 'kesik_kare': 'jigsaw-square', 'desenli_kare': 'patterned',
                 'iki_parca_kare': 'two-pieces'},
    'assemble': {'parcadan_sekle': 'fixed', 'blok_birlestir': 'rotated', 'karisik_resim': 'scrambled-picture',
                 'sekilden_parcaya': 'which-pieces'},
    'closure': {'eksik_cizim': 'masked-figure', 'eksik_bolum': 'missing-part', 'duvar_kagidi': 'wallpaper'},
    'puzzle': {'duz_yapboz': 'jigsaw', 'resimli_yapboz': 'picture-jigsaw', 'yapboz_yeri': 'piece-place'},
    'shadow': {'golgesi': 'direct', 'golge_kimin': 'whose-shadow', 'grup_golgesi': 'group',
               'sekil_golgesi': 'stacked'},
    'subgrid': {'parcayi_bul': 'color-only', 'deseni_say': 'count-sequence', 'ayni_dizi': 'same-sequence'},
    'hidden': {'gizli_isaret': 'paint-letter', 'harf_ele': 'letter-filter', 'resimli_sifre': 'picture-key',
               'ok_sifresi': 'arrow-walk'},
    'count': {'cizgide_sekil': 'triangle', 'resimde_sekil': 'picture-shapes', 'sekil_say': 'objects',
              'nesne_say': 'objects'},
    'difference': {'fark_say': 'count-diff', 'aynisi': 'identical', 'fark_nerede': 'where-changed',
                   'farkli_susleme': 'odd-ornament'},
    'constancy': {'ayni_bicim': 'scale-rotate', 'gizli_sekil': 'embedded'},
    'negative': {'renkler_ters': 'invert-grid', 'negatif_kareler': 'invert-grid', 'delikten_cikan': 'cutout',
                 'parcanin_deligi': 'cutout', 'negatif_yarim': 'invert-half'},
    'rotation': {'blok_dondurme': 'grid-rotate', 'cevrilmis_hali': 'grid-rotate', 'ok_yonunde_cevir': 'grid-rotate',
                 'nesne_dondurme': 'object', 'farkli_nesne': 'object', 'farkli_olan': 'odd-mirror',
                 'elde_edilemez': 'odd-mirror', 'ters_harf': 'mirror-letter', 'tepsi': 'tray',
                 'donme_dolap': 'wheel', 'ibre': 'wheel', 'kup_blok': 'cube-block', 'farkli_kup_blok': 'cube-block',
                 'ayni_sekilde_cevir': 'same-turn'},
    'mirror': {'resmi_tamamla': 'grid', 'sekli_tamamla': 'grid', 'capraz_ayna': 'diagonal', 'cift_ayna': 'double',
               'saat_ayna': 'clock', 'aynadaki_saat': 'clock', 'nesne_ayna': 'object', 'yazi_ayna': 'text',
               'aynadaki_sayi': 'text', 'yazi_su': 'water', 'suda_yansima': 'water', 'simetrik_olan': 'symmetric',
               'simetrik_kolye': 'symmetric', 'simetri_cizgisi': 'symmetric', 'simetriyi_bozan': 'symmetric'},
    'cubes': {'kac_kup': 'stack-count', 'kat_sayma': 'stack-count', 'renkli_kup': 'color-count',
              'gizli_kup': 'hidden-cubes', 'kac_kupluk': 'compare', 'iki_yapi': 'compare', 'en_cok': 'compare',
              'kutuyu_doldur': 'fill-box', 'komsu_kup': 'neighbors'},
    'fold': {'delik': 'holes', 'delik_sayisi': 'holes', 'hangi_delik': 'holes', 'kenar_kesme': 'edge-cut',
             'kose_kesme': 'edge-cut', 'saydam_kagit': 'transparent'},
    'topview': {'renkli_kup_tepeden': 'top', 'cisimler_tepeden': 'objects-top', 'ust_uste': 'objects-top',
                'hangisinin_tepesi': 'objects-top', 'harita': 'map', 'plandan_yapi': 'plan-to-model',
                'yukseklik_haritasi': 'height-map', 'tepeden_kac_kare': 'height-map'},
    'cubenet': {'gecerli_acinim': 'valid-net', 'kapaksiz_kutu': 'valid-net', 'olmayan_acinim': 'valid-net',
                'eksik_kare': 'valid-net', 'karsi_yuz': 'opposite', 'zar': 'opposite', 'iki_gorunus': 'opposite',
                'kutu_tabani': 'opposite', 'acinimdan_kupe': 'net-to-cube', 'olusamaz': 'net-to-cube',
                'kupten_acinima': 'net-to-cube', 'yuvarlanan_kup': 'rolling'},
}

seen_hash = {}
problems = []


CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
TMP = tempfile.mkdtemp(prefix='hazir-')
GLYPH = r'<g fill="([^"]+)" transform="translate\(([-\d.]+),([-\d.]+)\) scale\(([\d.]+),-[\d.]+\)">.*?</g>'


def remove_glyphs(svg, keep):
    """Çizgiye çevrilmiş yazı gruplarından keep(fill, x, y, scale) False olanları siler."""
    def repl(m):
        return m.group(0) if keep(m.group(1), float(m.group(2)), float(m.group(3)), float(m.group(4))) else ''
    return re.sub(GLYPH, repl, svg, flags=re.S)


# Resimdeki yönerge yazıları (kullanıcı kararı: yönerge resimde değil uygulamada yazılır ve okunur). Soru cümlesi bu
# bilgiyi zaten taşıyor; bulmacanın parçası olan harf/sayı/işaretler resimde kalır.
YONERGE = {
    'deseni_say': lambda f, x, y, sc: not (abs(y - 141.52) < 0.5 and abs(sc - 0.036) < 1e-4),  # "Ara"
    'gizli_isaret': lambda f, x, y, sc: False,  # "Boya" (tek yazı)
    'harf_ele': lambda f, x, y, sc: f.upper() == '#2F333D',  # "Oku:" (harflerden farklı renkte)
    'ibre': lambda f, x, y, sc: False,  # "2 dilim"
    'donme_dolap': lambda f, x, y, sc: False,  # "3 adım", "1 adım"
}


def render_svg(svg_text, png_like, crop_h=None, scale=None):
    """SVG'yi Chrome ile çizer: özgün PNG varsa onun piksel boyutunda (yazısı silinenler), yoksa verilen ölçekte."""
    m = re.search(r'<svg[^>]*\bwidth="([\d.]+)"[^>]*\bheight="([\d.]+)"', svg_text)
    sw, sh = float(m.group(1)), float(m.group(2))
    if crop_h:
        svg_text = re.sub(r'(<svg[^>]*\bheight=")[\d.]+(")', rf'\g<1>{crop_h}\2', svg_text, count=1)
        svg_text = re.sub(r'(<svg[^>]*viewBox="0 0 [\d.]+ )[\d.]+(")', rf'\g<1>{crop_h}\2', svg_text, count=1)
        sh = crop_h
    if png_like:
        scale = Image.open(png_like).width / sw
    src = os.path.join(TMP, 'r.svg')
    out = os.path.join(TMP, 'r.png')
    open(src, 'w', encoding='utf-8').write(svg_text)
    if os.path.exists(out):
        os.remove(out)
    subprocess.run([CHROME, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000',
                    f'--force-device-scale-factor={scale}', f'--window-size={int(round(sw))},{int(round(sh))}',
                    f'--screenshot={out}', 'file:///' + src.replace('\\', '/')], capture_output=True, timeout=60)
    im = Image.open(out)
    im.load()
    return im


def webp(src, name):
    """Görseli beyaz zemine oturtup kayıpsız WebP'ye çevirir (boyut değişmez); dosya adı, boyut ve piksel özeti döner."""
    im = src if isinstance(src, Image.Image) else Image.open(src)
    im.load()
    if im.mode != 'RGBA':
        im = im.convert('RGBA')
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    im = bg.convert('RGB')
    im.save(os.path.join(IMG, name + '.webp'), 'WEBP', lossless=True, method=6)
    return {'file': name + '.webp', 'w': im.width, 'h': im.height}, hashlib.sha1(im.tobytes()).hexdigest()


def image_rec(src_png, name, _max_side=None):
    if not os.path.isfile(src_png):
        raise FileNotFoundError(src_png)
    return webp(src_png, name)


def turn_arrow(clockwise, size=512):
    """Çeyrek tur oku (yazısız): üst yarım yay + sağ uçta aşağı bakan ok başı = saat yönü (sağa); aynası = sola."""
    w = int(size * 0.55)
    t = Image.new('RGBA', (w, size), (255, 255, 255, 0))
    d = ImageDraw.Draw(t)
    cx, cy, r, lw = w / 2, size / 2, w * 0.32, 18
    d.arc([cx - r, cy - r, cx + r, cy + r], 180, 360, fill='#2F333D', width=lw)
    x = cx + r - lw / 2  # yayın sağ ucu (çizgi ortası)
    d.polygon([(x - 34, cy - 4), (x + 34, cy - 4), (x, cy + 46)], fill='#2F333D')
    return t if clockwise else t.transpose(Image.FLIP_LEFT_RIGHT)


def box(size, question=False):
    t = Image.new('RGBA', (size, size), (255, 255, 255, 0))
    d = ImageDraw.Draw(t)
    d.rounded_rectangle([10, 10, size - 10, size - 10], radius=24, outline='#8E7CC3', width=6)
    if question:
        f = ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', int(size * 0.5))
        w = d.textlength('?', font=f)
        d.text(((size - w) / 2, size * 0.2), '?', fill='#8E7CC3', font=f)
    return t


def compose_row(parts, name):
    """Uyaran görsellerini, okları ve kutuları tek satırda birleştirir (Şekil Çevirme; paket bunları uygulamaya bırakır)."""
    tiles = []
    for p in parts:
        if isinstance(p, Image.Image):
            tiles.append(p)
        else:
            tiles.append(Image.open(p).convert('RGBA'))
    H = max(t.height for t in tiles)
    W = sum(t.width for t in tiles) + 20 * (len(tiles) - 1)
    out = Image.new('RGBA', (W, H), (255, 255, 255, 0))
    x = 0
    for t in tiles:
        out.alpha_composite(t.convert('RGBA'), (x, (H - t.height) // 2))
        x += t.width + 20
    return webp(out, name)[0]


def right_arrow(size=200):
    t = Image.new('RGBA', (size // 2, size), (255, 255, 255, 0))
    d = ImageDraw.Draw(t)
    m = size / 2
    d.line([(8, m), (size / 2 - 30, m)], fill='#2F333D', width=12)
    d.polygon([(size / 2 - 8, m), (size / 2 - 38, m - 22), (size / 2 - 38, m + 22)], fill='#2F333D')
    return t


def separator(size=200):
    t = Image.new('RGBA', (40, size), (255, 255, 255, 0))
    ImageDraw.Draw(t).line([(20, 10), (20, size - 10)], fill='#C9CED6', width=4)
    return t


def slug(s):
    return s.lower().replace('_', '-')


def variant_of(skill, tip, qid):
    v = VARIANT.get(skill, {}).get(tip)
    if v is None:
        problems.append(f'{qid}: kalıp eşlenmedi ({skill}/{tip})')
    return v


def finish(rec, option_hashes):
    # "Farklı olanı bul" sorularında yanlış şıklar birbirinin aynısı olabilir; hata yalnızca doğru şıkkın eşi varsa.
    if option_hashes and len(option_hashes) == len(rec['options']) and option_hashes.count(option_hashes[rec['answer']]) > 1:
        problems.append(f"{rec['id']}: doğru şıkla aynı görünen başka şık var")
    texts = [o['text'] for o in rec['options'] if 'text' in o]
    if len(set(texts)) != len(texts):
        problems.append(f"{rec['id']}: iki şık metni aynı")
    if not 0 <= rec['answer'] < len(rec['options']):
        problems.append(f"{rec['id']}: doğru cevap şıklarda yok")
    return rec


questions = []

# 1) Mantık + Bellek paketleri (aynı şema: questions[], options[].image.png, correctOptionId).
for folder, jfile, prefix in [('BILSEM_Mantik_360_Mobil', 'bilsem_mantik_360.json', 'ma'),
                              ('BILSEM_Bellek_ve_Kodlama_400_Mobil', 'bilsem_bellek_400.json', 'bk')]:
    base = os.path.join(SRC, folder)
    for q in json.load(open(os.path.join(base, jfile), encoding='utf-8'))['questions']:
        qid = slug(q['id'])
        skill = SKILL[q['topicId']]
        hashes = []
        opts = []
        for o in q['options']:
            if o.get('image'):
                f, h = image_rec(os.path.join(base, o['image']['png']), f'{qid}-{o["id"].lower()}')
                opts.append({'image': f})
                hashes.append(h)
            else:
                opts.append({'text': str(o.get('text') or o.get('label'))})
        ids = [o['id'] for o in q['options']]
        image, note = None, None
        if q.get('questionImage') and q['questionType'] == 'yon_degistirme':
            # Dönüş kartları ("Sağa dön" ...) ve "Başlangıç" yazısı resimden çıkar, sırayla yönerge satırına geçer.
            svg = open(os.path.join(base, q['questionImage']['svg']), encoding='utf-8').read()
            cards = re.findall(r'<text x="([\d.]+)" y="181"[^>]*>([^<]+)</text>', svg)
            turns = [w.lower() for _, w in sorted(cards, key=lambda c: float(c[0]))]
            note = 'Dönüşler sırayla: ' + ', '.join(f'{t} dön' for t in turns) + '.'
            svg = re.sub(r'<text[^>]*>[^<]*</text>', '', svg)
            svg = re.sub(r'<rect x="[\d.]+" y="158"[^>]*/>', '', svg)
            r = render_svg(svg, os.path.join(base, q['questionImage']['png']), crop_h=122)
            r = Image.alpha_composite(Image.new('RGBA', r.size, 'white'), r.convert('RGBA')).convert('RGB')
            bb = r.convert('L').point(lambda v: 255 if v < 245 else 0).getbbox()  # kartlar silinince boşluğu kırp
            r = r.crop((max(bb[0] - 30, 0), max(bb[1] - 30, 0), min(bb[2] + 30, r.width), min(bb[3] + 30, r.height)))
            image = webp(r, f'{qid}-q')[0]
        elif q.get('questionImage'):
            image = image_rec(os.path.join(base, q['questionImage']['png']), f'{qid}-q')[0]
        rec = {
            'id': qid, 'source': folder, 'skill': skill, 'variant': variant_of(skill, q['questionType'], qid),
            'difficulty': DIFF[q['difficulty']], 'prompt': q['prompt'], 'note': note, 'explanation': q['explanation'],
            'image': image, 'study': None, 'options': opts, 'answer': ids.index(q['correctOptionId']),
        }
        if q.get('interactionMode') == 'timed_memory' and q.get('studyImage'):
            rec['study'] = {
                'image': image_rec(os.path.join(base, q['studyImage']['png']), f'{qid}-s')[0],
                'prompt': q.get('studyPrompt') or 'Dikkatlice incele.',
                'seconds': max(5, int(q.get('studyDurationSeconds') or 8)),
            }
        questions.append(finish(rec, hashes))

# 2) Görsel Algı + Uzamsal Düşünme (aynı şema: sorular[], yollar uzantısız, png/ altında).
for folder, prefix in [('Gorsel_Algi_Mobil/Gorsel_Algi_Mobil', 'ga'), ('Uzamsal_Dusunme_Mobil/Uzamsal_Dusunme_Mobil', 'uz')]:
    base = os.path.join(SRC, folder)
    for q in json.load(open(os.path.join(base, 'sorular.json'), encoding='utf-8'))['sorular']:
        qid = f'{prefix}-{slug(q["id"])}'
        skill = SKILL[q['alt_kategori']]
        hashes, opts = [], []
        for o in q['secenekler']:
            if o['tur'] == 'gorsel':
                f, h = image_rec(os.path.join(base, 'png', o['gorsel'] + '.png'), f'{qid}-{o["id"].lower()}')
                opts.append({'image': f})
                hashes.append(h)
            else:
                opts.append({'text': str(o['metin'])})
        ids = [o['id'] for o in q['secenekler']]
        image = None
        if q.get('gorsel'):
            png = os.path.join(base, 'png', q['gorsel']['yol'] + '.png')
            if q['tip'] in YONERGE:
                svg = open(os.path.join(base, 'svg', q['gorsel']['yol'] + '.svg'), encoding='utf-8').read()
                image = webp(render_svg(remove_glyphs(svg, YONERGE[q['tip']]), png), f'{qid}-q')[0]
            else:
                image = image_rec(png, f'{qid}-q')[0]
        rec = {
            'id': qid, 'source': folder.split('/')[0], 'skill': skill,
            'variant': variant_of(skill, q['tip'], qid), 'difficulty': DIFF[q['seviye']],
            'prompt': q['soru'], 'note': None, 'explanation': q['aciklama'], 'image': image,
            'study': None, 'options': opts, 'answer': ids.index(q['dogru']),
        }
        questions.append(finish(rec, hashes))

# 3) Şekil Çevirme (birden çok uyaran görseli + ok yönleri tek görselde birleştirilir).
base = os.path.join(SRC, 'Sekil_Cevirme_Mobil/Sekil_Cevirme_Mobil')
for q in json.load(open(os.path.join(base, 'sorular.json'), encoding='utf-8'))['sorular']:
    qid = f'sc-{slug(q["id"])}'
    g = {k: os.path.join(base, 'png', v + '.png') for k, v in q['gorseller'].items()}
    image = None
    if q['tip'] == 'ayni_sekilde_cevir':
        image = compose_row([g['ornek_once'], right_arrow(), g['ornek_sonra'], separator(512), g['sekil'],
                             right_arrow(), box(512, True)], f'{qid}-q')
    elif q['tip'] == 'ok_yonunde_cevir':
        # Paket açıklaması: şekil, her ok için bir ok ve boş kutu; son kutuda soru işareti.
        parts = [g['sekil']]
        for i, o in enumerate(q['oklar']):
            parts += [turn_arrow(o == 'saga'), box(512, i == len(q['oklar']) - 1)]
        image = compose_row(parts, f'{qid}-q')
    elif 'sekil' in g:
        image = image_rec(g['sekil'], f'{qid}-q')[0]
    hashes, opts = [], []
    for o in q['secenekler']:
        f, h = image_rec(os.path.join(base, 'png', o['gorsel'] + '.png'), f'{qid}-{o["id"].lower()}')
        opts.append({'image': f})
        hashes.append(h)
    ids = [o['id'] for o in q['secenekler']]
    rec = {
        'id': qid, 'source': 'Sekil_Cevirme_Mobil', 'skill': 'rotation',
        'variant': variant_of('rotation', q['tip'], qid), 'difficulty': DIFF[q['seviye']],
        'prompt': q['soru'], 'note': None, 'explanation': q['aciklama'], 'image': image, 'study': None,
        'options': opts, 'answer': ids.index(q['dogru']),
    }
    questions.append(finish(rec, hashes))

# 4) 3B paketleri (SVG'ler JSON içinde; PNG yok → 2 kat ölçekle çizilir). Rar'daki sorular-20.json, 20'lik paketin
#    aynısı (içerik özeti eşleşiyor) olduğu için alınmaz; rar'daki sorular.json 6 yeni soru.
for jfile, tag in [('bilsem-3b-100-soru/sorular-100.json', 'yuz'), ('bilsem-3b-20-soru/sorular-20.json', 'yirmi'),
                   ('bilsem-3b-kolay-25-soru/bilsem-3b-kolay/sorular-kolay.json', 'kolay'), ('bilsem-3b-rar/sorular.json', 'ek')]:
    data = json.load(open(os.path.join(SRC, jfile), encoding='utf-8'))
    for q in data['questions'] if isinstance(data, dict) else data:
        qid = f'b3-{tag}-{slug(q["id"])}'
        if q['topic'] == '3B Zihinsel Döndürme':
            skill, variant = 'rotation', 'cube-block'
        elif 'üstten' in q['question']:
            skill, variant = 'topview', 'top'
        else:
            skill, variant = 'topview', 'side'
        image = webp(render_svg(q['matrixSvg'], None, scale=2), f'{qid}-q')[0]
        hashes, opts = [], []
        for o in q['options']:
            f, h = webp(render_svg(o['svg'], None, scale=2), f'{qid}-{o["id"].lower()}')
            opts.append({'image': f})
            hashes.append(h)
        ids = [o['id'] for o in q['options']]
        rec = {
            'id': qid, 'source': jfile.split('/')[0], 'skill': skill, 'variant': variant,
            'difficulty': DIFF[q['difficulty']], 'prompt': q['question'], 'note': None,
            'explanation': q.get('explanation'), 'image': image, 'study': None,
            'options': opts, 'answer': ids.index(q['correctOptionId']),
        }
        questions.append(finish(rec, hashes))

# 5) Şekil Çevirme 90 (her soru tek SVG kart: soru cümlesi, "Başlangıç", şık harfleri resmin içinde). Yazılar ve harf
#    daireleri silinip kart yeniden çizilir; soru alanı ve şıklar SVG koordinatlarına göre kesilir. Şıklar aynı boyutta
#    kesilir (ortak kutu) ki uygulamada aynı ölçekte görünsün. Dizideki "?" bulmacanın parçası: kalır.
SC90_VARIANT = {'exact': 'grid-rotate', 'match': 'grid-rotate', 'two': 'grid-rotate', 'mirror': 'grid-rotate',
                'odd': 'odd-mirror', 'sequence': 'rotate-sequence'}


def content_box(im, pad):
    """Beyaz olmayan piksellerin kutusu (+pay); boşsa None."""
    gray = im.convert('L').point(lambda v: 255 if v < 245 else 0)
    b = gray.getbbox()
    if not b:
        return None
    return (max(b[0] - pad, 0), max(b[1] - pad, 0), min(b[2] + pad, im.width), min(b[3] + pad, im.height))


base = os.path.join(SRC, 'BILSEM_Sekil_Cevirme_90_Soru')
key90 = {l.split('|')[0].strip(): [x.strip() for x in l.split('|')]
         for l in open(glob.glob(os.path.join(base, '*.txt'))[0], encoding='utf-8') if '|' in l}
for svg_path in sorted(glob.glob(os.path.join(base, 'Gorseller', 'Soru_*.svg'))):
    name = os.path.basename(svg_path)[:-4]  # Soru_01_kolay
    num, level = name.split('_')[1], name.split('_')[2]
    qid = f'sc90-{num}'
    svg = open(svg_path, encoding='utf-8').read()
    texts = re.findall(r'<text[^>]*>([^<]*)</text>', svg)
    prompt = texts[1]
    circles = [(float(x), float(y)) for x, y in re.findall(r'<circle cx="([\d.]+)" cy="([\d.]+)" r="10" fill="#ffffff" stroke="#087f83"[^>]*/>', svg)]
    hline = re.search(r'<line x1="20" y1="([\d.]+)" x2="500"', svg)
    vline = re.search(r'<line x1="([\d.]+)" y1="48" x2="\1"', svg)
    clean = re.sub(r'<text[^>]*>(?!\?<)[^<]*</text>', '', svg)  # "?" dışındaki yazılar
    clean = re.sub(r'<circle cx="[\d.]+" cy="[\d.]+" r="10" fill="#ffffff" stroke="#087f83"[^>]*/>', '', clean)
    clean = re.sub(r'<rect x="12" y="12" width="36" height="24"[^>]*/>', '', clean)  # soru numarası rozeti
    clean = re.sub(r'<rect x="0.5" y="0.5"[^>]*/>', '', clean)  # kart çerçevesi
    png = os.path.join(base, 'Gorseller', name + '.png')
    card = render_svg(clean, png).convert('RGBA')
    bg = Image.new('RGBA', card.size, (255, 255, 255, 255))
    bg.alpha_composite(card)
    card = bg.convert('RGB')
    k = card.width / 520
    top = (float(hline.group(1)) + 2) if hline else 40
    step = circles[1][0] - circles[0][0]
    cols = [card.crop((int((cx - step / 2) * k), int(top * k), int((cx + step / 2) * k), int((cy - 11) * k))) for cx, cy in circles]
    boxes = [content_box(c, int(4 * k)) for c in cols]
    ub = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    hashes, opts = [], []
    for i, c in enumerate(cols):
        f, h = webp(c.crop(ub), f'{qid}-{"abcdef"[i]}')
        opts.append({'image': f})
        hashes.append(h)
    if vline:  # başlangıç şekli soldaki bölmede
        stem = card.crop((int(4 * k), int(40 * k), int((float(vline.group(1)) - 2) * k), int(215 * k)))
    elif hline:  # dönme dizisi üst satırda
        stem = card.crop((int(4 * k), int(40 * k), int(516 * k), int((float(hline.group(1)) - 2) * k)))
    else:
        stem = None
    image = webp(stem.crop(content_box(stem, int(4 * k))), f'{qid}-q')[0] if stem else None
    row = key90[num]
    rec = {
        'id': qid, 'source': 'BILSEM_Sekil_Cevirme_90_Soru', 'skill': 'rotation', 'variant': SC90_VARIANT[row[2]],
        'difficulty': DIFF[level], 'prompt': prompt, 'note': None, 'explanation': None, 'image': image, 'study': None,
        'options': opts, 'answer': 'ABCDEF'.index(row[3]),
    }
    questions.append(finish(rec, hashes))

# 6) Şekil Çevirme 1. Sınıf (yalnız sayfa PNG'si; yazılar resimde). Soru türleri ve ok yönleri sayfalardan elle
#    okundu (aşağıdaki tablolar); cevaplar 4_Cevap_Anahtari.pdf'ten. Şıklar renkli zemin kartlarından kesilir;
#    soru şekli kartların sağından ya da üstünden. Okların altındaki "sağa/sola" yazıları silinir, uygulamada okunur.
S1_PROMPT = {
    'odd': 'Hangisi diğerlerinden farklıdır?',
    'turn': 'Bu şeklin çevrilmiş hâli hangisidir?',  # özgünü "Sağdaki şeklin…": uygulamada şekil şıkların üstünde
    'notturn': 'Bu şekil çevrilince hangisi elde edilemez?',
    'seq': 'Soru işareti yerine hangisi gelmelidir?',
    'same': 'İlk şekil nasıl çevrildiyse ikincisi de öyle çevrilirse hangisi olur?',
}
S1_VARIANT = {'odd': 'odd-mirror', 'turn': 'grid-rotate', 'notturn': 'grid-rotate', 'seq': 'grid-rotate',
              'same': 'same-turn'}
_K = {i: ['odd', 'turn', 'seq'][(i - 1) % 3] for i in range(1, 21)}
_O = dict(enumerate('odd turn seq notturn odd turn seq odd turn seq notturn odd turn seq odd turn notturn seq odd turn'.split(), 1))
_Z = dict(enumerate('odd turn seq same notturn odd turn seq odd same turn notturn seq odd turn same seq odd notturn turn'.split(), 1))
S1_TYPES = {'Kolay': _K, 'Orta': _O, 'Zor': _Z}
S1_ARROWS = {  # "soru işareti yerine" sorularında okların altındaki yazılar, soldan sağa
    ('Kolay', 3): 'R', ('Kolay', 6): 'R', ('Kolay', 9): 'L', ('Kolay', 12): 'R', ('Kolay', 15): 'L', ('Kolay', 18): 'L',
    ('Orta', 3): 'RR', ('Orta', 7): 'LL', ('Orta', 10): 'RR', ('Orta', 14): 'LL', ('Orta', 18): 'RR',
    ('Zor', 3): 'RRL', ('Zor', 8): 'RRR', ('Zor', 13): 'LLL', ('Zor', 17): 'LRL',
}
S1_KEY = {  # 4_Cevap_Anahtari.pdf
    'Kolay': 'DAADCCBBCACDBADBADBC', 'Orta': 'BBACEADDBCDABBFCDDBA', 'Zor': 'DBCCDCAAFBDDAAACBADB',
}


def panels(im):
    """Şık kartları: en sık görülen açık renkli (beyaz olmayan) zeminin bağlı bölgeleri (4 kat küçültülmüş ızgarada)."""
    small = im.convert('RGB').resize((im.width // 4, im.height // 4), Image.NEAREST)
    px = small.load()
    cnt = Counter(px[x, y] for x in range(small.width) for y in range(small.height)
                  if min(px[x, y]) > 200 and px[x, y] != (255, 255, 255))
    tint = cnt.most_common(1)[0][0]
    near = lambda c: sum(abs(c[i] - tint[i]) for i in range(3)) < 12
    seen, out = set(), []
    for y in range(small.height):
        for x in range(small.width):
            if (x, y) in seen or not near(px[x, y]):
                continue
            stack, pts = [(x, y)], []
            seen.add((x, y))
            while stack:
                cx, cy = stack.pop()
                pts.append((cx, cy))
                for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
                    if 0 <= nx < small.width and 0 <= ny < small.height and (nx, ny) not in seen and near(px[nx, ny]):
                        seen.add((nx, ny))
                        stack.append((nx, ny))
            if len(pts) > 300:
                xs, ys = [p[0] for p in pts], [p[1] for p in pts]
                out.append((min(xs) * 4, min(ys) * 4, (max(xs) + 1) * 4, (max(ys) + 1) * 4))
    # Okuma sırası: satır satır (y yakınsa aynı satır), soldan sağa.
    out.sort(key=lambda b: (round(b[1] / 60), b[0]))
    return out


def drop_arrow_words(stem):
    """Dizi satırında okların altındaki küçük yazıları beyazlatır: dar sütun bloklarında alttaki kısa parça."""
    g = stem.convert('L')
    w, h = g.size
    px = g.load()
    ink_col = [any(px[x, y] < 200 for y in range(h)) for x in range(w)]
    blocks, x = [], 0
    while x < w:
        if ink_col[x]:
            x0 = x
            while x < w and ink_col[x]:
                x += 1
            if blocks and x0 - blocks[-1][1] < 15:  # kesik çizginin boşlukları bloğu bölmesin
                blocks[-1] = (blocks[-1][0], x)
            else:
                blocks.append((x0, x))
        x += 1
    out = stem.copy()
    removed = 0
    for x0, x1 in blocks:
        if x1 - x0 > 130:
            continue
        rows = [any(px[x, y] < 200 for x in range(x0, x1)) for y in range(h)]
        runs, y = [], 0
        while y < h:
            if rows[y]:
                y0 = y
                while y < h and rows[y]:
                    y += 1
                runs.append((y0, y))
            y += 1
        # ok (üstte, yüksek) + yazı (altta, kısa); kutu kenarı gibi ince üst parçalar ok sayılmaz
        # ("ğ"nin şapkası ayrı parça olabilir: okun altındaki her şey tek yazı)
        if len(runs) >= 2 and runs[0][1] - runs[0][0] >= 25 and runs[-1][1] - runs[1][0] < 35:
            ImageDraw.Draw(out).rectangle((x0, runs[1][0] - 1, x1, runs[-1][1] + 1), fill='white')
            removed += 1
    return out, removed


for level in ('Kolay', 'Orta', 'Zor'):
    for n in range(1, 21):
        typ = S1_TYPES[level][n]
        qid = f's1-{level.lower()}-{n:02d}'
        page = Image.open(glob.glob(os.path.join(SRC, 'Sekil_Cevirme_Bilsem_1_Sinif', '**', f'{level}-{n:02d}.png'),
                                    recursive=True)[0]).convert('RGB')
        boxes = panels(page)
        expect = 6 if typ == 'odd' and level != 'Kolay' else 4
        if len(boxes) != expect:
            problems.append(f'{qid}: {len(boxes)} kart bulundu, {expect} bekleniyordu')
            continue
        hashes, opts = [], []
        for i, b in enumerate(boxes):
            f, h = webp(page.crop(b), f'{qid}-{"abcdef"[i]}')
            opts.append({'image': f})
            hashes.append(h)
        header = 135
        note = None
        if typ in ('turn', 'notturn'):
            stem = page.crop((max(b[2] for b in boxes) + 10, header, page.width, page.height))
        elif typ in ('seq', 'same'):
            stem = page.crop((0, header, page.width, min(b[1] for b in boxes) - 45))
        else:
            stem = None
        if typ == 'seq':
            arrows = S1_ARROWS[(level, n)]
            stem, removed = drop_arrow_words(stem)
            if removed != len(arrows):
                problems.append(f'{qid}: {removed} ok yazısı silindi, {len(arrows)} bekleniyordu')
            words = ', '.join('sağa' if a == 'R' else 'sola' for a in arrows)
            note = f'Her ok, şekli bir çeyrek tur çevirir. Oklar sırayla: {words}.'
        image = None
        if stem is not None:
            cb = content_box(stem, 12)
            image = webp(stem.crop(cb), f'{qid}-q')[0] if cb else None
            if not image:
                problems.append(f'{qid}: soru şekli bulunamadı')
        rec = {
            'id': qid, 'source': 'Sekil_Cevirme_Bilsem_1_Sinif', 'skill': 'rotation', 'variant': S1_VARIANT[typ],
            'difficulty': DIFF[level.lower()], 'prompt': S1_PROMPT[typ], 'note': note, 'explanation': None,
            'image': image, 'study': None, 'options': opts, 'answer': 'ABCDEF'.index(S1_KEY[level][n - 1]),
        }
        questions.append(finish(rec, hashes))

# 7) Sözel/Sayısal paketi (52 sayfa resim): kullanıcı kararıyla metne çevrildi → sozel-sayisal.json (elle yazıldı,
#    cevaplar cevap_anahtari_1_50.txt; iki çalışma sayfasının 8 sorusunun anahtarı yok: çözüldü). Sayısal olanlar
#    burada görselsiz hazır soru olur (içerik "note"), sözel olanlar yukle.mjs ile sözel bankaya onaylı girer.
for q in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sozel-sayisal.json'), encoding='utf-8')):
    if q['kind'] != 'ready':
        continue
    rec = {
        'id': q['id'], 'source': 'BILSEM_Sorular_Parca', 'skill': q['skill'], 'variant': q['variant'],
        'difficulty': q['difficulty'], 'prompt': q['prompt'], 'note': q['note'], 'explanation': q['explanation'],
        'image': None, 'study': None, 'options': [{'text': o} for o in q['options']], 'answer': q['answer'],
    }
    questions.append(finish(rec, []))

# Aynı soru iki kez gelmesin (soru görseli + şıkların özeti).
ids = Counter(q['id'] for q in questions)
for k, n in ids.items():
    if n > 1:
        problems.append(f'{k}: kimlik {n} kez')

json.dump(questions, open(os.path.join(OUT, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False)
size = sum(os.path.getsize(os.path.join(IMG, f)) for f in os.listdir(IMG))
by = defaultdict(Counter)
for q in questions:
    by[q['skill']][q['variant']] += 1
with open(os.path.join(OUT, 'rapor.txt'), 'w', encoding='utf-8') as r:
    r.write(f'{len(questions)} soru, {len(os.listdir(IMG))} görsel, {size / 1e6:.1f} MB\n')
    for s in sorted(by):
        r.write(f'{s}: {dict(by[s])}\n')
    r.write(f'\n{len(problems)} sorun\n' + '\n'.join(problems))
print(open(os.path.join(OUT, 'rapor.txt'), encoding='utf-8').read()[:6000])

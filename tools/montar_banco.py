# Monta public/data/alimentos.json a partir da TACO 4ª ed. (NEPA/Unicamp, via raulfdm/taco-api) + USDA FoodData Central (SR Legacy).
# Nada é inventado: valores numéricos vêm das tabelas; benefícios e cuidados são regras explícitas sobre esses números (documentadas abaixo e no app).
import math, csv, json, os, re, unicodedata
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = R + '/data-src/taco/'
def num(x):
  try: return float(x)
  except: return None
def norm(s): return ''.join(c for c in unicodedata.normalize('NFKD', s.lower()) if not unicodedata.combining(c))

# VD (Valores Diários de referência) — Anvisa IN 75/2020, Anexo II (adultos)
VD = dict(protein=50, dietaryFiber=25, rae=800, vitaminC=100, calcium=1000, iron=14, potassium=3500, magnesium=420, zinc=11, saturated=20, sodium=2000, folateDFE=400, vitaminK=120, b12=2.4)
BOM = ['protein','dietaryFiber','rae','vitaminC','calcium','iron','potassium','magnesium']

foods = {r['id']: r for r in csv.DictReader(open(T+'food.csv'))}
nut = {r['foodId']: r for r in csv.DictReader(open(T+'nutrients.csv'))}
fat = {r['foodId']: r for r in csv.DictReader(open(T+'fatty-acids.csv'))}

# ---------- NOVA (Guia Alimentar para a População Brasileira, 2014; Monteiro et al., 2016/2019) ----------
# Estimada pela descrição do alimento. conf=1 quando a classificação é inequívoca (usada nos jogos).
N4 = r'biscoito|mistura para|bolo, pronto|cereal matinal|cereais, (milho, flocos|mingau|mistura)|farinha, lactea|instantaneo|creme de (arroz|milho), po|mingau tradicional|pao, (aveia|gluten|milho|soja), forma|pao, trigo, forma|chips|molho industrializado|xarope de guarana|suco concentrado|margarina|caldo de (carne|galinha), tablete|apresuntado|mortadela|salame|presunto|linguica|hamburguer|bebida lactea|iogurte, sabor|petit suisse|achocolatado|leite fermentado|requeijao|queijo, pasteurizado|refrigerante|isotonica|aguardente|chocolate|maria mole|capuccino|gelatina, sabores|tempero a base de sal|chantilly|maionese|empada|nugget|salsicha|frankfurter|salgadinho|pizza congelada|sorvete|ketchup|rosquinha|energetico|pamonha, barra|polenta, pre|coxinha|croquete|pao, de queijo|batata frita de lanchonete|bacon|homus'
N3 = r'pao, trigo, frances|pao, trigo, sovado|torrada|enlatad|conserva|extrato|pure|em calda|doce em barra|doce em pasta|doce, cascao|doce, de|cocada|marmelada|quindim|leite, condensado|creme de leite|queijo|charque|carne, bovina, seca|bacalhau|salgad|shoyu|cerveja|tofu|extrato soluvel|farofa|pacoca|pe-de-moleque|leite, de coco|massa|lasanha|macarrao|farinha, de rosca|seleta|palmito|azeitona|porco, (orelha|rabo)|pastel|tapioca, com manteiga|toucinho, frito|geleia|atum, conserva|atum light|nhoque|frito|frita|milanesa|tempeh|iogurte grego|kefir|pasta de amendoim'
N2 = r'^acucar|oleo|azeite|manteiga|sal, |^sal |glicose de milho|^mel|melado|rapadura|fermento|amido|fecula|polvilho|banha'
PREP = r'^(acaraje|arroz carreteiro|baiao|barreado|bife a cavalo|bolinho|camarao a baiana|charuto|cuscuz|cuxa|dobradinha|estrogonofe|feijao tropeiro|feijoada|frango, com acafrao|macarrao, molho|manicoba|quibebe|salada|salpicao|sarapatel|tabule|tacaca|tucupi|vaca atolada|vatapa|virado|yakisoba|omelete|quibe|canjica, com leite|curau, milho verde$)'
CLARO4 = r'biscoito, doce, recheado|wafer|instantaneo|refrigerante|margarina|mortadela|salame|apresuntado|salsicha|frankfurter|salgadinho|achocolatado|cereal matinal, milho, acucar|caldo de .*tablete|bebida lactea|iogurte, sabor|isotonica|energetico|ketchup|pizza congelada|chantilly|gelatina|chips|linguica'
def nova(nm, cat):
  n = norm(nm)
  if re.search(r'oleo de fritura', n): return 2, 1
  if re.search(N4, n): return 4, 1 if re.search(CLARO4, n) else 0
  if cat == 13 or re.search(PREP, n): return 1, 0  # preparação culinária caseira à base de in natura (Guia: "preparações culinárias")
  if re.search(N2, n): return 2, 1 if re.search(r'^acucar|oleo|azeite|^sal|manteiga', n) else 0
  if re.search(N3, n): return 3, 1 if re.search(r'conserva|em calda|queijo|charque|bacalhau|enlatad|pao, trigo, frances|extrato', n) else 0
  conf = 1 if cat in (2, 3, 5, 9, 14, 15) and re.search(r'cru|crua|cozid|fresc|in natura|semente|grao', n) and not re.search(r'frit|polpa|suco', n) else 0
  return 1, conf

# ---------- monta registros ----------
out = []
CAT_TACO = {int(k): v for k, v in (l.strip().split(',', 1) for l in list(open(T+'categories.csv'))[1:])}
def reg(id_, nome, cat, n, fonte, extra=None):
  return dict(id=id_, n=nome, c=cat, f=fonte, v=n, **(extra or {}))
for fid, f in foods.items():
  r = nut.get(fid, {}); fa = fat.get(fid, {})
  v = {}
  for k in ['moisture','kcal','protein','lipids','cholesterol','carbohydrates','dietaryFiber','calcium','magnesium','phosphorus','iron','sodium','potassium','zinc','rae','vitaminC']:
    x = num(r.get(k)); 
    if x is not None: v[k] = x
  for k, kk in [('saturated','saturated'),('monounsaturated','mono'),('polyunsaturated','poly'),('20:5','epa'),('22:6','dha'),('18:3n3','ala'),('18:1t','trans1'),('18:2t','trans2')]:
    x = num(fa.get(k))
    if x is not None: v[kk] = x
  out.append(reg('t'+fid, f['name'].strip().replace('  ', ' '), int(f['categoryId']), v, 'TACO'))
U = json.load(open(R+'/data-src/usda.json'))
MAPU = {'lipids':'lipids'}
for q, u in U.items():
  v = {k: x for k, x in u['n'].items() if x is not None}
  if 'folateDFE' not in v and 'folate' in v: v['folateDFE'] = v['folate']
  out.append(reg('u'+str(u['fdcId']), u['pt'], u['cat'], v, 'USDA', {'en': u['desc'], 'fdc': u['fdcId']}))

LIQ = lambda a: a['c'] == 8 or re.search(r'suco|leite, de vaca|leite, de cabra|bebida|agua de|extrato soluvel, natural|leite de amendoas|kefir', norm(a['n']))
def score(a):
  v = a['v']; kcal = v.get('kcal') or 0
  base = max(kcal, 20)  # por 100 kcal; mínimo 20 kcal evita que hortaliças muito aguadas explodam
  # cada nutriente: p = % do VD em 100 kcal; nota com retorno decrescente d = 100·(1 − e^(−p/15))
  ds = [100 * (1 - math.exp(-(100 * (v[k] * 100 / base) / VD[k]) / 15)) for k in BOM if k in v]
  Q = sum(ds) / len(ds) if ds else 0
  lim = [min(100, 100 * (v[k] * 100 / base) / VD[k]) for k in ('saturated', 'sodium') if k in v]
  L = sum(lim) / len(lim) if lim else 0
  N = {1: 100, 2: 45, 3: 40, 4: 0}[a['nova']]
  G = 0
  if v.get('lipids', 0) >= 5 and all(k in v for k in ('saturated', 'mono', 'poly')):
    t = v['saturated'] + v['mono'] + v['poly']
    if t > 0: G = 12 * ((v['mono'] + v['poly']) / t)
  if v.get('epa', 0) + v.get('dha', 0) >= 0.25: G += 6
  s = 0.50 * Q + 0.50 * N - 0.25 * L + G
  if re.search(r'hidrogenad', norm(a['n'])): s -= 15
  return max(0, min(100, round(s))), dict(Q=round(Q), N=N, L=round(L), G=round(G))

def niveis(a):
  v = a['v']; liq = bool(LIQ(a)); f1, f2 = (7.5, 15) if liq else (15, 30); b = []
  for k in ['dietaryFiber','protein','potassium','calcium','iron','magnesium','vitaminC','rae','zinc','folateDFE','vitaminK','b12']:
    if k in v and VD.get(k):
      p = 100 * v[k] / VD[k]
      if p >= f2: b.append(k + ':2')
      elif p >= f1: b.append(k + ':1')
  if v.get('epa', 0) + v.get('dha', 0) >= 0.25: b.append('omega3:2')
  elif v.get('ala', 0) >= 0.6: b.append('ala:1')
  if v.get('lipids', 0) >= 5 and all(k in v for k in ('saturated','mono','poly')) and (v['mono'] + v['poly']) >= 2 * v['saturated'] and a['nova'] != 4: b.append('gordboa:1')
  return b

VK = r'couve|espinafre|brocolis|alface|rucula|agriao|repolho|salsa|cebolinha|mostarda|acelga|almeirao|chicoria|catalonha|caruru|serralha|taioba|kale|bruxelas|coentro|alfavaca|manjericao|bok choy|couve-chinesa'
def cuidados(a):
  v = a['v']; n = norm(a['n']); c = []
  if v.get('potassium', 0) >= 300: c.append('rim_k')
  if v.get('phosphorus', 0) >= 300: c.append('rim_p')
  if re.search(VK, n) or v.get('vitaminK', 0) >= 100: c.append('varf')
  liq = LIQ(a); na = v.get('sodium', 0)
  if (liq and na >= 300) or (not liq and na >= 600): c.append('na_alto')
  elif na >= 400: c.append('na')
  carb = v.get('carbohydrates', 0); fib = v.get('dietaryFiber', 0)
  if carb >= 15 and fib < 0.1 * carb and not re.search(r'cru$|crua$|cru,|crua,', n) and a['c'] not in (14, 15): c.append('glic')
  if re.search(r'acucar|refrigerante|melado|mel,|rapadura|glicose|xarope|calda|^doce|doce em|doce, cascao|doce de|biscoito, doce|achocolatado|suco concentrado|energetico|chocolate|cocada|marmelada|quindim|maria mole|leite, condensado|sorvete|rosquinha|ketchup|gelatina', n) or v.get('sugars', 0) >= 15: c.append('acucar')
  if re.search(r'figado', n): c.append('gest_fig')
  if re.search(r'suco', n): c.append('suco')
  if re.search(r'cru|crua', n) and a['c'] in (5, 6, 9): c.append('cru_animal')
  if re.search(r'aguardente|cerveja', n): c.append('alcool')
  if re.search(r'cafe|cha, mate|cha, preto|energetico|capuccino|guarana|cacau em po|chocolate amargo', n) or v.get('caffeine', 0) >= 20: c.append('cafeina')
  if re.search(r', cru$|, crua$|, cru,|, crua,', n) and re.search(r'feijao|soja, farinha|grao-de-bico|lentilha|guandu|mandioca, crua|ervilha', n): c.append('cozinhar')
  if re.search(r'hidrogenad', n) or (a['nova'] == 4 and v.get('trans1', 0) + v.get('trans2', 0) >= 0.5): c.append('trans')
  if re.search(r'amendoim|castanha|noz|amendoa|pistache|leite|queijo|iogurte|ovo|camarao|caranguejo|soja|trigo|pao|biscoito|macarrao', n): c.append('alergia')
  return c

GRUPOS = ['diabetes', 'pressao', 'avc', 'jovem', 'rim', 'gestante']
def grupos(a, sc):
  v = a['v']; cs = a['k']; g = {}
  bom = sc >= 62 and a['nova'] == 1
  g['diabetes'] = 1 if (bom and not {'glic','acucar','suco'} & set(cs)) else (-1 if {'glic','acucar','suco'} & set(cs) or a['nova'] == 4 else 0)
  g['pressao'] = 1 if (bom and v.get('sodium', 0) < 140 and v.get('potassium', 0) >= 200) else (-1 if 'na' in cs or 'na_alto' in cs else 0)
  g['avc'] = 1 if (bom and v.get('sodium', 0) < 140) or 'omega3:2' in a['b'] else (-1 if 'na_alto' in cs or 'trans' in cs or a['nova'] == 4 else 0)
  g['jovem'] = 1 if bom else (-1 if a['nova'] == 4 or 'alcool' in cs or 'cafeina' in cs and 'energetico' in norm(a['n']) else 0)
  g['rim'] = -1 if ('rim_k' in cs or 'rim_p' in cs or 'na_alto' in cs) else (1 if bom else 0)
  g['gestante'] = -1 if ('gest_fig' in cs or 'cru_animal' in cs or 'alcool' in cs) else (1 if bom and any(x.startswith(('iron', 'folateDFE', 'calcium')) for x in a['b']) else 0)
  return ''.join({1: '+', 0: '·', -1: '−'}[g[k]] for k in GRUPOS)

# Itens educativos do Sol Vital sem composição nas tabelas (sem números)
EXTRA = [
  dict(id='x-agua', n='Água', c=8, f='OMS', v={}, nova=1, nc=1, s=96, sx='fora', b=[], k=[], g='++++++', nota='agua'),
  dict(id='x-oleo-reuso', n='Óleo de fritura reutilizado', c=4, f='Sol Vital', v={}, nova=2, nc=0, s=13, sx='fora', b=[], k=['oleo_reuso'], g='−−−−−−', nota='oleo_reuso'),
]
for a in out:
  a['nova'], a['nc'] = nova(a['n'], a['c'])
  a['s'], comp = score(a); a['sx'] = comp
  a['b'] = niveis(a); a['k'] = cuidados(a); a['g'] = grupos(a, a['s'])
  a['v'] = {k: (round(x, 2) if isinstance(x, float) else x) for k, x in a['v'].items()}
out += EXTRA
# Itens do dia a dia (jogos e vitrines) + papel no prato 2:1:1 (h = hortaliça, p = proteína, g = grão/tubérculo, f = fruta, x = outros)
COMUNS = {
 'h': ['Brócolis, cozido','Couve, manteiga, refogada','Alface, crespa, crua','Tomate, com semente, cru','Cenoura, crua','Abobrinha, italiana, refogada','Espinafre, Nova Zelândia, refogado','Beterraba, cozida','Repolho, roxo, cru','Pepino, cru','Chuchu, cozido','Abóbora, cabotian, cozida','Quiabo, cru','Vagem, crua','Couve-flor, cozida','Rúcula, crua','Agrião, cru','Berinjela, cozida','Jiló, cru','Pimentão, vermelho, cru','Maxixe, cru','Cebola, crua'],
 'p': ['Feijão, carioca, cozido','Feijão, preto, cozido','Lentilha, cozida','Grão-de-bico, cozido','Ovo, de galinha, inteiro, cozido/10minutos','Frango, peito, sem pele, grelhado','Sardinha, assada','Salmão, sem pele, fresco, grelhado','Tilápia, crua','Carne, bovina, patinho, sem gordura, grelhado','Soja, queijo (tofu)','Feijão, fradinho, cozido','Pescada, filé, cru','Ervilha seca, cozida','Carne, bovina, músculo, sem gordura, cozido'],
 'g': ['Arroz, integral, cozido','Arroz, tipo 1, cozido','Mandioca, cozida','Batata, doce, cozida','Batata, inglesa, cozida','Inhame, cru','Milho, verde, cru','Quinoa, cozida','Aveia, flocos, crua','Cuscuz, de milho, cozido com sal','Macarrão, trigo, cru','Cará, cozido','Pão, trigo, francês','Pão, trigo, forma, integral'],
 'f': ['Banana, prata, crua','Maçã, Fuji, com casca, crua','Laranja, pêra, crua','Mamão, Papaia, cru','Manga, Palmer, crua','Abacate, cru','Goiaba, vermelha, com casca, crua','Acerola, crua','Melancia, crua','Morango, cru','Abacaxi, cru','Uva, Itália, crua','Kiwi, cru','Tangerina, Poncã, crua','Açaí, polpa, congelada'],
 'x': ['Castanha-do-Brasil, crua','Amendoim, grão, cru','Linhaça, semente','Azeite, de oliva, extra virgem','Iogurte, natural','Leite, de vaca, integral','Queijo, minas, frescal','Café, infusão 10%','Coco, água de','Chia, semente','Água',
       'Refrigerante, tipo cola','Refrigerante, tipo guaraná','Biscoito, doce, recheado com chocolate','Biscoito, salgado, cream cracker','Macarrão, instantâneo','Salgadinho de milho extrusado, sabor queijo','Salsicha bovina','Mortadela','Presunto, sem capa de gordura','Margarina, com óleo hidrogenado, com sal (65% de lipídeos)','Achocolatado, pó','Cereal matinal, milho, açúcar','Iogurte, sabor morango','Bebida láctea, pêssego','Energético, com açúcar','Pizza congelada de queijo, assada','Sorvete de creme','Ketchup','Caldo de galinha, tablete','Batata, frita, tipo chips, industrializada','Bebida isotônica, sabores variados','Uva, suco concentrado, envasado','Açúcar, refinado','Maionese, tradicional com ovos','Bolo, pronto, chocolate','Chocolate, ao leite','Lingüiça, porco, frita','Hambúrguer, bovino, frito','Queijo, requeijão, cremoso','Pão, de queijo, assado','Coxinha de frango, frita','Bacon, frito','Rosquinha (donut) frita']}
idx = {a['n']: a for a in out}
falta = []
for papel, nomes in COMUNS.items():
  for nm in nomes:
    a = idx.get(nm)
    if not a: falta.append(nm); continue
    a['cm'] = 1; a['pr'] = papel
if falta: print('FALTAM', falta)
# Trocas: ultraprocessado -> alternativas de verdade (ids do próprio banco)
TROCA = [
 (r'refrigerante|isotonica|energetico|suco concentrado', ['Água', 'Coco, água de', 'Laranja, pêra, crua', 'Limão, tahiti, cru']),
 (r'biscoito|bolo, pronto|rosquinha|wafer|maria mole|chocolate, ao leite', ['Banana, prata, crua', 'Castanha-do-Brasil, crua', 'Maçã, Fuji, com casca, crua', 'Aveia, flocos, crua']),
 (r'salgadinho|chips', ['Pipoca, com óleo de soja, sem sal', 'Amendoim, grão, cru', 'Cenoura, crua']),
 (r'instantaneo', ['Macarrão, trigo, cru', 'Arroz, integral, cozido', 'Brócolis, cozido', 'Ovo, de galinha, inteiro, cozido/10minutos']),
 (r'salsicha|mortadela|presunto|apresuntado|salame|linguica|bacon|hamburguer|nugget', ['Frango, peito, sem pele, grelhado', 'Ovo, de galinha, inteiro, cozido/10minutos', 'Sardinha, assada', 'Feijão, carioca, cozido']),
 (r'margarina', ['Azeite, de oliva, extra virgem', 'Abacate, cru']),
 (r'achocolatado|capuccino', ['Cacau em pó, sem açúcar', 'Leite, de vaca, integral', 'Banana, prata, crua']),
 (r'iogurte, sabor|bebida lactea|petit suisse|leite fermentado', ['Iogurte, natural', 'Morango, cru', 'Mamão, Papaia, cru']),
 (r'cereal matinal|cereais, milho|farinha, lactea|mingau', ['Aveia, flocos, crua', 'Banana, prata, crua', 'Cuscuz, de milho, cozido com sal']),
 (r'caldo de .*tablete|tempero a base de sal', ['Alho, cru', 'Cebola, crua', 'Salsa, crua', 'Cebolinha, crua']),
 (r'molho industrializado|ketchup', ['Tomate, com semente, cru', 'Tomate, purê']),
 (r'requeijao|queijo, pasteurizado', ['Queijo, ricota', 'Queijo, minas, frescal']),
 (r'sorvete', ['Banana, prata, crua', 'Manga, Palmer, crua', 'Açaí, polpa, congelada']),
 (r'pizza congelada|pao, de queijo|coxinha|empada|croquete', ['Mandioca, cozida', 'Ovo, de galinha, inteiro, cozido/10minutos', 'Tomate, com semente, cru']),
 (r'pao, (aveia|gluten|milho|soja), forma|pao, trigo, forma', ['Pão, trigo, francês', 'Mandioca, cozida', 'Batata, doce, cozida']),
 (r'maionese', ['Azeite, de oliva, extra virgem', 'Iogurte, natural', 'Limão, tahiti, cru']),
]
for a in out:
  if a['nova'] != 4: continue
  n = norm(a['n'])
  for rx, alts in TROCA:
    if re.search(rx, n):
      a['tr'] = [idx[x]['id'] for x in alts if x in idx]; break
json.dump(out, open(R+'/public/data/alimentos.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('comuns', sum(1 for a in out if a.get('cm')), 'com trocas', sum(1 for a in out if a.get('tr')), 'nova4', sum(1 for a in out if a['nova']==4))
out.sort(key=lambda a: norm(a['n']))
print(len(out), 'alimentos', os.path.getsize(R+'/public/data/alimentos.json')//1024, 'KB')
if __name__ == '__main__':
  import sys
  if '-v' in sys.argv:
    s = sorted(out, key=lambda a: -a['s'])
    for a in s[:45]: print(a['s'], a['nova'], a['n'], a['sx'])
    print('...')
    for a in s[-30:]: print(a['s'], a['nova'], a['n'], a['sx'])
    for nm in ['Brócolis, cozido','Lentilha, cozida','Espinafre, Nova Zelândia, refogado','Feijão, carioca, cozido','Azeite, de oliva, extra virgem','Ovo, de galinha, inteiro, cozido/10minutos','Banana, prata, crua','Arroz, integral, cozido','Arroz, tipo 1, cozido','Refrigerante, tipo cola','Biscoito, doce, recheado com chocolate','Energético, com açúcar','Salmão, sem pele, fresco, grelhado','Castanha-do-Brasil, crua','Pão, trigo, francês','Leite, de vaca, integral','Margarina, com óleo hidrogenado, com sal (65% de lipídeos)','Macarrão, instantâneo','Mortadela','Sardinha, assada','Aveia, flocos, crua','Mandioca, cozida','Batata, doce, cozida','Açúcar, refinado','Mel, de abelha','Frango, peito, sem pele, grelhado','Tomate, com semente, cru','Laranja, pêra, crua','Laranja, pêra, suco','Abacate, cru','Queijo, minas, frescal','Iogurte, natural','Café, infusão 10%']:
      a = next((x for x in out if x['n'] == nm), None)
      print(a and (a['s'], a['nova'], a['nc'], a['n'], a['sx'], a['b'], a['k'], a['g']))

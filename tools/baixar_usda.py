# Baixa ~50 alimentos que faltam na TACO, da USDA FoodData Central (SR Legacy / Foundation). Cache em data-src/usda.json
import json, os, time, urllib.request, urllib.parse
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
L = [
 ("Quinoa, cozida","Quinoa, cooked",1),("Chia, semente","Seeds, chia seeds, dried",15),("Mirtilo (blueberry), cru","Blueberries, raw",3),
 ("Couve-crespa (kale), crua","Kale, raw",2),("Cogumelo champignon, cru","Mushrooms, white, raw",2),("Cogumelo shiitake, cozido","Mushrooms, shiitake, cooked, without salt",2),
 ("Aspargo, cru","Asparagus, raw",2),("Grão-de-bico, cozido","Chickpeas (garbanzo beans, bengal gram), mature seeds, cooked, boiled, without salt",14),
 ("Edamame (soja verde), cozido","Edamame, frozen, prepared",14),("Amêndoa, crua","Nuts, almonds",15),("Pistache, cru","Nuts, pistachio nuts, raw",15),
 ("Semente de abóbora, seca","Seeds, pumpkin and squash seed kernels, dried",15),("Semente de girassol, seca","Seeds, sunflower seed kernels, dried",15),
 ("Framboesa, crua","Raspberries, raw",3),("Amora, crua","Blackberries, raw",3),("Cereja, crua","Cherries, sweet, raw",3),("Toranja (grapefruit), crua","Grapefruit, raw, pink and red, all areas",3),
 ("Cavala, crua","Fish, mackerel, Atlantic, raw",5),("Truta arco-íris, crua","Fish, trout, rainbow, farmed, raw",5),("Tilápia, crua","Fish, tilapia, raw",5),
 ("Iogurte grego natural, integral","Yogurt, Greek, plain, whole milk",7),("Kefir, natural","Kefir, lowfat, plain",7),
 ("Cevada, cozida","Barley, pearled, cooked",1),("Trigo-sarraceno, cozido","Buckwheat groats, roasted, cooked",1),
 ("Gengibre, cru","Ginger root, raw",2),("Cúrcuma, pó","Spices, turmeric, ground",11),("Canela, pó","Spices, cinnamon, ground",11),
 ("Couve-de-bruxelas, crua","Brussels sprouts, raw",2),("Alcachofra, crua","Artichokes, (globe or french), raw",2),
 ("Ervilha seca, cozida","Peas, split, mature seeds, cooked, boiled, without salt",14),("Feijão-branco, cozido","Beans, white, mature seeds, cooked, boiled, without salt",14),
 ("Tempeh","Tempeh",14),("Chocolate amargo 70–85% cacau","Chocolate, dark, 70-85% cacao solids",10),("Cacau em pó, sem açúcar","Cocoa, dry powder, unsweetened",10),
 ("Energético, com açúcar","Beverages, Energy drink, RED BULL",8),("Salgadinho de milho extrusado, sabor queijo","Snacks, corn-based, extruded, puffs or twists, cheese-flavor",12),
 ("Salsicha bovina","Frankfurter, beef, unheated",6),("Pizza congelada de queijo, assada","Pizza, cheese topping, regular crust, frozen, cooked",12),
 ("Sorvete de creme","Ice creams, vanilla",7),("Batata frita de lanchonete","Fast foods, potato, french fried in vegetable oil",12),
 ("Bacon, frito","Pork, cured, bacon, cooked, pan-fried",6),("Ketchup","Catsup",12),("Rosquinha (donut) frita","Doughnuts, cake-type, plain (includes unsugared, old-fashioned)",1),
 ("Nuggets de frango, congelados, assados","Chicken, broilers or fryers, breast, nuggets, frozen, baked",6),("Cebola roxa? Alho negro? — Couve-chinesa (bok choy), crua","Cabbage, chinese (pak-choi), raw",2),
 ("Abacate hass, cru","Avocados, raw, California",3),("Tâmara, seca","Dates, medjool",3),("Damasco seco","Apricots, dried, sulfured, uncooked",3),("Uva-passa","Raisins, seedless",3),
 ("Sardinha em lata? Arenque? — Atum light em água","Fish, tuna, light, canned in water, drained solids",5),("Ovo cozido? — Leite de amêndoas sem açúcar","Beverages, almond milk, unsweetened, shelf stable",8),
 ("Pasta de amendoim integral","Peanut butter, smooth style, without salt",14),("Homus (pasta de grão-de-bico)","Hummus, commercial",14),
]
N = {'Energy':'kcal','Protein':'protein','Total lipid (fat)':'lipids','Carbohydrate, by difference':'carbohydrates','Fiber, total dietary':'dietaryFiber',
 'Calcium, Ca':'calcium','Magnesium, Mg':'magnesium','Iron, Fe':'iron','Sodium, Na':'sodium','Potassium, K':'potassium','Phosphorus, P':'phosphorus','Zinc, Zn':'zinc',
 'Vitamin C, total ascorbic acid':'vitaminC','Vitamin A, RAE':'rae','Fatty acids, total saturated':'saturated','Sugars, total including NLEA':'sugars','Sugars, Total':'sugars',
 'Vitamin K (phylloquinone)':'vitaminK','Folate, total':'folate','Folate, DFE':'folateDFE','Cholesterol':'cholesterol','Water':'moisture','Vitamin B-12':'b12','Caffeine':'caffeine'}
out = json.load(open(R+'/data-src/usda.json')) if os.path.exists(R+'/data-src/usda.json') else {}
for pt, q, cat in L:
  if q in out: continue
  u = "https://api.nal.usda.gov/fdc/v1/foods/search?" + urllib.parse.urlencode({'api_key': os.environ.get('FDC_KEY','DEMO_KEY'), 'query': q, 'dataType': 'SR Legacy', 'pageSize': 5})
  try: d = json.load(urllib.request.urlopen(u, timeout=30)); fs = d.get('foods', [])
  except Exception as e: print('ERRO', q, e); time.sleep(2); continue
  f = next((x for x in fs if x['description'].lower() == q.lower()), fs[0] if fs else None)
  if not f: print('NADA', q); continue
  nut = {}
  for n in f['foodNutrients']:
    k = N.get(n['nutrientName'])
    if not k: continue
    if k == 'kcal' and n.get('unitName') != 'KCAL': continue
    if k not in nut: nut[k] = n['value']
  out[q] = {'pt': pt.split('— ')[-1], 'cat': cat, 'fdcId': f['fdcId'], 'desc': f['description'], 'dataType': f['dataType'], 'n': nut}
  print(f['fdcId'], f['description'], '|', pt, nut.get('kcal'))
  time.sleep(0.4); json.dump(out, open(R+'/data-src/usda.json','w'), ensure_ascii=False, indent=0)
json.dump(out, open(R+'/data-src/usda.json','w'), ensure_ascii=False, indent=0)
print(len(out))

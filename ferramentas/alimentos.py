"""Gera public/alimentos.js.

Uso: python3 ferramentas/alimentos.py TACO.json tempolife-foods.json mapa-usda.txt
- TACO 4a ed. (NEPA/UNICAMP, 2011): valores por 100 g, reprodução permitida com citação da fonte.
- USDA FoodData Central, SR Legacy (domínio público): completa o que falta na TACO.
"""
import json, re, sys
taco, usda, mapa = sys.argv[1:4]
num = lambda v: float(v) if isinstance(v, (int, float)) else 0.0
FORA = {450, 457, 458, 516, 517, 591}  # sem valores publicados
NOME = {3:'Arroz branco cozido',4:'Arroz branco cru',5:'Arroz branco tipo 2 cozido',6:'Arroz branco tipo 2 cru',7:'Aveia em flocos',25:'Cereal matinal de milho',26:'Cereal matinal de milho com açúcar',39:'Macarrão instantâneo',40:'Macarrão cru',41:'Macarrão com ovos cru',42:'Amido de milho (maisena)',43:'Fubá',44:'Milho verde cru',45:'Milho verde em conserva',53:'Pão francês',52:'Pão de forma integral',63:'Torrada de pão francês',86:'Batata-baroa (mandioquinha) cozida',87:'Batata-baroa (mandioquinha) crua',88:'Batata-doce cozida',89:'Batata-doce crua',90:'Batata chips',99:'Biscoito de polvilho doce',125:'Broto de feijão cru',131:'Farofa de mandioca temperada',136:'Nhoque de batata cozido',146:'Polvilho doce',154:'Seleta de legumes em conserva',158:'Extrato de tomate',159:'Molho de tomate industrializado',160:'Purê de tomate',161:'Tomate salada',157:'Tomate com semente',167:'Açaí com xarope de guaraná',168:'Polpa de açaí congelada',176:'Bananada (doce de banana em barra)',198:'Goiabada em pasta',199:'Goiabada cascão',220:'Limão tahiti',260:'Azeite de oliva extra virgem',326:'Carne moída (acém) cozida',327:'Carne moída (acém) crua',340:'Bife à milanesa (contrafilé)',402:'Frango inteiro com pele cru',446:'Bebida láctea sabor pêssego',455:'Leite achocolatado',456:'Leite em pó desnatado',459:'Leite em pó integral',460:'Leite fermentado',454:'Leite de cabra',463:'Queijo muçarela',465:'Queijo processado',466:'Queijo petit suisse de morango',470:'Bebida isotônica',471:'Café sem açúcar',472:'Cachaça',473:'Caldo de cana',474:'Cerveja pilsen',475:'Chá de erva-doce',476:'Chá-mate',477:'Chá preto',478:'Água de coco',479:'Água tônica',480:'Refrigerante de cola',481:'Refrigerante de guaraná',482:'Refrigerante de laranja',483:'Refrigerante de limão',485:'Ovo de codorna cru',486:'Clara de ovo cozida',487:'Gema de ovo cozida',488:'Ovo cozido',489:'Ovo cru',490:'Ovo frito',491:'Achocolatado em pó',502:'Geleia de mocotó',511:'Café em pó',512:'Cappuccino em pó',515:'Gelatina em pó',523:'Leite de coco',524:'Maionese',535:'Molho cuxá',540:'Feijoada',541:'Frango com açafrão',542:'Macarrão à bolonhesa',558:'Amendoim torrado salgado',557:'Amendoim cru',581:'Farinha de soja',582:'Bebida de soja natural',583:'Extrato de soja em pó',584:'Tofu',593:'Gergelim',594:'Linhaça',597:'Nozes',579:'Paçoca de amendoim',580:'Pé de moleque',14:'Mistura para bolo',15:'Bolo de aipim',16:'Bolo de chocolate',17:'Bolo de coco',18:'Bolo de milho',21:'Flocos de milho com sal',22:'Flocos de milho sem sal',23:'Mingau de milho infantil',24:'Mistura de cereais para vitamina',27:'Creme de arroz em pó',28:'Creme de milho em pó',29:'Curau de milho verde',30:'Mistura para curau',46:'Mingau tradicional em pó',47:'Pamonha',48:'Pão de forma de aveia',50:'Pão de forma com glúten',51:'Pão de forma de milho',54:'Pão sovado',59:'Massa de pastel crua',60:'Massa de pastel frita',61:'Pipoca com óleo de soja',119:'Espinafre cru',120:'Espinafre refogado',135:'Mostarda (folha) crua',171:'Ameixa em calda enlatada',173:'Ameixa em calda drenada',174:'Atemoia',277:'Atum em conserva de óleo',319:'Sardinha em conserva de óleo',338:'Charque cozido',339:'Charque cru',384:'Carne-seca cozida',385:'Carne-seca crua',378:'Peito bovino sem gordura cozido',379:'Peito bovino sem gordura cru',347:'Costela bovina assada',348:'Costela bovina crua',355:'Fígado bovino cru',356:'Fígado bovino grelhado',447:'Creme de leite',469:'Ricota',520:'Azeitona preta',521:'Azeitona verde',527:'Baião de dois',551:'Tapioca com manteiga'}
FEMINO = r'(asa|coxa|sobrecoxa)'
def nome(i, d, c):
    if i in NOME: return NOME[i]
    d = re.sub(r'\s+', ' ', d).strip().replace('üi', 'ui').replace('mingnon', 'mignon').replace('Geléia', 'Geleia').replace('contra-filé', 'contrafilé').replace('contra filé', 'contrafilé').replace('65%de', '65% de').replace('/10minutos', '').replace('mozarela', 'muçarela')
    d = re.sub(r',(?=\S)', ', ', d)
    fim = ''
    if m := re.match(r'Carne, bovina, (.+)$', d): d, fim = m[1], ' (carne bovina)'
    elif m := re.match(r'(Frango|Porco), (peito|coxa|sobrecoxa|asa|coração|fígado|filé|bisteca|costela|lombo|orelha|pernil|rabo), (.+)$', d): d = f'{m[2]} de {m[1].lower()}, {m[3]}'
    elif m := re.match(r'Lingüiça|Linguiça, (frango|porco), (.+)$', d):
        if m[1]: d = f'Linguiça de {m[1]}, {m[2]}'
    if c.startswith('Frutas'):
        d = re.sub(r', (cru|crua)$', '', d).replace(', polpa, congelada', ' (polpa congelada)').replace(', suco concentrado, envasado', ' (suco concentrado)')
        if d.endswith(', suco'): d = 'Suco de ' + d[0].lower() + d[1:-6]
    d = d.replace(', ', ' ')
    return d[0].upper() + d[1:] + fim
A, vistos = [], set()
def poe(n, v, f, cru=0):
    k = n.lower()
    if k in vistos: return
    vistos.add(k); A.append([n, *[round(x, 1) if j else round(x) for j, x in enumerate(v)], f, cru])
for x in json.load(open(taco)):
    if x['id'] in FORA: continue
    v = [num(x[k]) for k in ('energy_kcal', 'protein_g', 'carbohydrate_g', 'lipid_g')]
    cat = x['category']
    cru = int(bool(re.search(r'\b(cru|crua|cruas)\b', x['description'])) and cat.split()[0] in ('Carnes', 'Pescados', 'Cereais', 'Leguminosas', 'Ovos'))
    poe(nome(x['id'], x['description'], cat), [max(0, a) for a in v], 0, cru)
nt = len(A)
U = [x for x in json.load(open(usda)) if x['source'] == 'usda_sr_legacy']
for l in open(mapa):
    n, _, q = l.rstrip('\n').partition('|')
    if not q: continue
    m = [x for x in U if (re.search(q[1:], x['name']) if q[0] == '~' else x['name'] == q)]
    if not m: print('NÃO ACHEI', n, q); continue
    if q[0] == '~' : print('  ', n, '<-', m[0]['name'], len(m))
    x = m[0]; poe(n, [x['kcal_per_100g'], x['protein_g'], x['carbs_g'], x['fat_g']], 1, int(n.split()[-1] in ('cru', 'crua') and 'ilápia' in n))
A.sort(key=lambda a: a[0].lower())
for a in A:
    e = 4 * a[2] + 4 * a[3] + 9 * a[4]
    if abs(e - a[1]) > max(30, a[1] * .22): print('  conferir energia', a)
open('public/alimentos.js', 'w').write('// Gerado por ferramentas/alimentos.py. Não edite à mão.\n// [nome, kcal, proteína, carboidrato, gordura (por 100 g), fonte (0 TACO, 1 USDA), 1 se vendido cru]\nconst ALIM=[\n' + ',\n'.join(json.dumps(a, ensure_ascii=False, separators=(',', ':')) for a in A) + '\n];\n')
print(len(A), 'alimentos;', nt, 'da TACO')

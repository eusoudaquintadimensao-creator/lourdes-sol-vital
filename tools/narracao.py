# Textos da Aurora (voz XTTS). Gera jobs para gravar_cartas.py e public/data/narracao.json (legendas no app).
import json, os, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C = {
 'pt': {
  'intro': "Olá, eu sou a Aurora, a voz da Lourdes Sol Vital. Aqui a mesa é feita de comida de verdade. Metade do prato com hortaliças, um quarto com proteína e um quarto com grão integral. Eu vou te ajudar a conhecer quase seiscentos alimentos da tabela brasileira, jogar, ler rótulos e conversar sobre o que você come. É educação, não é consulta. Vamos começar?",
  'jogo-prato': "Monte o prato áureo. Toque em cada alimento e coloque no setor certo: metade hortaliças, um quarto proteína e um quarto grão ou tubérculo. Quanto mais perto da proporção dois, um, um, mais estrelas você ganha.",
  'jogo-mito': "Verdade ou mito? Eu leio uma frase sobre comida e você decide. Depois de cada resposta, eu mostro a explicação e a fonte.",
  'jogo-nova': "Natural ou ultraprocessado? Separe cada alimento no grupo certo da classificação NOVA, a mesma usada no Guia Alimentar para a População Brasileira. Descasque mais, desembale menos.",
  'jogo-mais': "Quem tem mais? Eu mostro dois ou três alimentos e um nutriente, como fibra, potássio ou ferro. Escolha o mais rico. Os números vêm da Tabela TACO, da Unicamp.",
  'jogo-rotulo': "Detetive de rótulo. Leia a tabela nutricional e descubra se o produto precisa da lupa preta de alto em açúcar, gordura saturada ou sódio, pelas regras da Anvisa.",
  'jogo-feira': "Carrinho da feira. Você tem dez vagas no carrinho. Escolha alimentos para a semana e veja a nota da sua compra. Comida de verdade sobe a nota, ultraprocessado derruba.",
  'acerto-1': "Muito bem! Acertou.",
  'acerto-2': "Isso mesmo, você está ficando craque.",
  'erro-1': "Quase! Veja a explicação e tente a próxima.",
  'erro-2': "Não foi dessa vez, mas aprender é isso.",
  'nivel': "Parabéns! Você subiu de nível. A sua mesa agradece.",
  'dica-acucar': "Uma lata de refrigerante tem perto de trinta e sete gramas de açúcar. A Organização Mundial da Saúde sugere, de preferência, ficar abaixo de vinte e cinco gramas de açúcar livre no dia inteiro.",
  'dica-sal': "O teto de sal é de cinco gramas por dia, mais ou menos uma colher de chá, contando o que já vem no pão, no caldo pronto e no embutido.",
  'dica-feijao': "Arroz com feijão é uma dupla de ouro: as proteínas dos dois se completam, e o feijão traz fibra e ferro. Feijão quase todo dia é um hábito de quem vive muito.",
  'dica-agua': "Água é a melhor bebida. Suco de caixinha, refrigerante e energético entram como açúcar líquido, que não enche e soma calorias.",
  'dica-fruta': "Prefira a fruta inteira ao suco. A fibra fica, a fome diminui e o açúcar entra mais devagar.",
  'dica-regra': "A regra de ouro do Guia Alimentar é simples: prefira sempre alimentos in natura ou minimamente processados e preparações culinárias a alimentos ultraprocessados.",
  'dica-rotulo': "Na frente da embalagem, a lupa preta avisa alto em açúcar adicionado, gordura saturada ou sódio. E na lista de ingredientes, o primeiro item é o que tem mais.",
  'dica-cozinhar': "Cozinhar é um ato de saúde. Quem cozinha escolhe o sal, o óleo e o açúcar. Comece com receitas simples e chame alguém para cozinhar junto.",
  'dica-companhia': "Coma com atenção, em horários regulares e, sempre que puder, em companhia. Comer na frente da tela faz a gente comer mais sem perceber.",
  'dica-cor': "Quanto mais cores no prato, mais variedade de nutrientes. Verde escuro, laranja, roxo e vermelho: cada cor traz compostos diferentes.",
  'faq-ultra': "Ultraprocessados são formulações industriais feitas principalmente de substâncias extraídas de alimentos ou criadas em laboratório, com aditivos como corantes, aromatizantes e emulsificantes. Exemplos: refrigerante, biscoito recheado, salgadinho de pacote, macarrão instantâneo e embutidos. O Guia Alimentar recomenda evitar.",
  'faq-acucar': "A Organização Mundial da Saúde recomenda manter os açúcares livres abaixo de dez por cento das calorias do dia e, de preferência, abaixo de cinco por cento. Numa dieta de duas mil calorias, isso dá cerca de vinte e cinco gramas, umas seis colheres de chá.",
  'faq-sal': "A recomendação da Organização Mundial da Saúde é menos de cinco gramas de sal por dia. A maior parte do sal vem de alimentos prontos e embutidos, não do saleiro. Ervas, alho, cebola e limão dão sabor sem sal.",
  'faq-prato': "Divida o prato em quatro partes. Duas partes de hortaliças, como salada e legumes. Uma parte de proteína, como feijão, ovo, peixe ou frango. E uma parte de arroz integral, mandioca, batata ou outro grão. Fruta de sobremesa e água para beber.",
  'faq-fruta-diabetes': "Quem tem diabetes pode comer fruta, sim. Prefira a fruta inteira, em porções, e de preferência junto com uma refeição ou com uma fonte de fibra ou proteína. O suco, mesmo natural, sobe a glicose mais rápido. Converse com sua equipe de saúde sobre as quantidades.",
  'faq-adocante': "Em dois mil e vinte e três, a Organização Mundial da Saúde recomendou não usar adoçantes para controlar o peso. O melhor caminho é ir reduzindo o gosto doce aos poucos. Quem tem diabetes deve seguir a orientação da sua equipe de saúde.",
  'faq-ovo': "O ovo é um alimento in natura, com proteína de ótima qualidade, vitaminas e minerais. Para a maioria das pessoas saudáveis, um ovo por dia cabe numa alimentação equilibrada. Prefira cozido ou mexido com pouco óleo.",
  'aviso': "Lembre: este aplicativo é educativo e não substitui consulta. Gravidez, doença nos rins, uso de varfarina e insulina mudam as regras. Em emergência, ligue um nove dois. Se precisar conversar, o CVV atende no um oito oito.",
 },
 'en': {
  'intro': "Hello, I am Aurora, the voice of Lourdes Sol Vital. Here the table is made of real food. Half the plate vegetables, a quarter protein and a quarter whole grains. I will help you explore almost six hundred foods from the Brazilian food composition table, play games, read labels and talk about what you eat. This is education, not medical advice. Shall we begin?",
 },
 'es': {
  'intro': "Hola, soy Aurora, la voz de Lourdes Sol Vital. Aquí la mesa está hecha de comida de verdad. La mitad del plato con verduras, un cuarto con proteína y un cuarto con cereal integral. Te voy a ayudar a conocer casi seiscientos alimentos de la tabla brasileña, jugar, leer etiquetas y conversar sobre lo que comes. Es educación, no es una consulta. ¿Empezamos?",
 },
}
def frases(t):
  return [s.strip() for s in re.split(r'(?<=[.!?])\s+', t) if s.strip()]
os.makedirs(R+'/audio-roteiros', exist_ok=True); os.makedirs(R+'/public/data', exist_ok=True)
jobs=[]
for l, d in C.items():
  for k, t in d.items():
    out = f"{R}/public/voz/{l}/{k}.mp3"
    j = {"lang": l, "saida": out, "frases": [{"id": f"{k}-{i+1:02d}", "t": f} for i, f in enumerate(frases(t))]}
    p = f"{R}/audio-roteiros/{l}-{k}.json"; json.dump(j, open(p, 'w'), ensure_ascii=False, indent=1); jobs.append(p)
json.dump(C, open(R+'/public/data/narracao.json', 'w'), ensure_ascii=False)
order = sorted(jobs, key=lambda p: (0 if 'intro' in p else 1 if '/pt-jogo' in p or 'acerto' in p or 'erro' in p else 2, p))
open(R+'/audio-roteiros/fila.txt','w').write('\n'.join(order))
print(len(jobs), 'jobs')

# Lourdes Sol Vital — a mesa que chega aos 100

**No ar:** https://lourdes-sol-vital.mestresolar.workers.dev

PWA de educação alimentar. É a evolução do **Sol Vital** e leva a marca da **Lourdes**: a mensageira de confiança agora cuida da mesa. Usa a proporção áurea (φ = 1,618), o prato clínico 2 : 1 : 1, a nota de 0 a 100 de cada alimento e a Aurora, uma IA que conversa com base no banco.

> Conteúdo educativo. Não é consulta, não troca remédio e não promete chegar aos 100.

## O que tem
- **Sol (início):** orbe em filotaxia (ângulo áureo), dica do dia com voz, sequência de 7 dias, os 4 sinais do prato, "Meu grupo" (diabetes, pressão, pós-AVC, jovem, rim, gestação) e os limites da OMS (25 g de açúcar e 5 g de sal por dia).
- **Banco:** 651 alimentos (597 da TACO, 52 do USDA e 2 extras). Tem busca com sinônimos, filtros por NOVA, grupo e categoria, ficha com %VD, para que serve, cuidados por grupo, trocas inteligentes, comparador e link direto (`#banco/<id>`).
- **Lousa:** 6 jogos (Prato áureo, Verdade ou mito, Natural ou ultra, Quem tem mais?, Detetive de rótulo, Carrinho da feira). Pontos, níveis na escala φ e estrelas ficam salvos só no aparelho.
- **Aurora:** chat com Workers AI (Llama 3.3 70B → Mistral Small 3.1 → Llama 3.1 8B). Usa RAG com fatos do banco, triagem de risco (CVV 188, SAMU 192, CAPS), limite de uso por IP e checagem de origem. Sem rede, responde pelo banco no próprio aparelho.
- **Rótulo:** calcula as lupas da Anvisa (RDC 429/2020), mostra o açúcar em colheres de chá, o sal equivalente e o % dos limites da OMS, e faz um raio-X dos ingredientes (aditivos, açúcares escondidos, gordura hidrogenada).
- **Guia:** fórmula da nota, 19 fontes, mitos e perguntas frequentes.
- Idiomas PT, EN e ES; botão A+ para texto grande; funciona offline e pode ser instalado; CSP estrita, sem script nem estilo inline.

## A voz da Aurora
Frases fixas foram **gravadas** com XTTS v2 a partir da voz de referência do podcast: introdução (PT/EN/ES), entrada dos jogos, acerto, erro, nível, 10 dicas, 7 respostas frequentes e o aviso. São 32 MP3 com legenda por frase em `public/voz/`. Respostas novas da IA são lidas pela voz do aparelho (Web Speech), e a tela avisa isso. Para regravar: `python tools/narracao.py && bash tools/gravar_tudo.sh`.

## Nota Sol Vital (0–100)
- **D (densidade):** média de 100·(1−e^(−p/15)), em que p é o %VD (IN 75/2020) por 100 kcal. Entram proteína, fibra, vitamina A, vitamina C, cálcio, ferro, potássio e magnésio.
- **N (NOVA):** 1 = 100, 2 = 45, 3 = 40, 4 = 0.
- **L (limitantes):** média do %VD de gordura saturada e de sódio por 100 kcal.
- **G (gordura boa):** até 12 pela fração insaturada, mais 6 com EPA+DHA ≥ 0,25 g.
- **Nota** = 0,5·D + 0,5·N − 0,25·L + G. Gordura hidrogenada tira 15 pontos. O resultado fica sempre entre 0 e 100.

## Fontes
TACO 4ª ed. (NEPA/Unicamp), USDA FoodData Central SR Legacy, Guia Alimentar para a População Brasileira (2014), classificação NOVA (Monteiro et al.), OMS (açúcares 2015, sódio 2012), Anvisa RDC 429/2020 e IN 75/2020. A lista completa está em `public/data/conteudo.json` e na aba Guia.

## Rodar localmente
```bash
npm install
npm run dados    # gera public/data/*.json a partir de data-src/
npm run build    # gera public/sw.js
npx wrangler dev -c wrangler.local.jsonc --local --port 8799 --ip 127.0.0.1
npm test         # 15 testes de unidade + 47 testes e2e (o e2e precisa do servidor em 8799)
```

## Publicar
O app já está no ar em https://lourdes-sol-vital.mestresolar.workers.dev (conta Cloudflare *Mestresolar.portal@gmail.com's Account*, subdomínio `mestresolar.workers.dev`). Não usar a conta conhecimento-solar.

Para republicar, na pasta do projeto, com um token da conta nova (Edit Cloudflare Workers) e o account id:

```bash
CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… npm run deploy
```

O Workers AI já vem ativo no plano gratuito. Domínio próprio (opcional): adicione `routes` no `wrangler.jsonc`.

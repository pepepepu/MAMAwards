# MAMAwards 2026

Votação da premiação: abertura, e-mail, uma tela por categoria, revisão e confirmação.

## Rodar

```bash
npm install
npm run dev
```

Sem `VITE_VOTES_ENDPOINT`, o ambiente local aceita os votos sem mandar e-mail e avisa isso na tela. Para votar de novo no mesmo navegador, apague a chave `mamawards-2026` do `localStorage`.

## Horários

| Fase | Quando (horário de Brasília) | O que o site mostra |
| --- | --- | --- |
| Votação | até 31 de dezembro de 2026, às 13h50 | e-mail, categorias, revisão e envio |
| Encerrada | das 13h50 às 13h55 | aviso de votação encerrada |
| Resultados | a partir das 13h55 | palavra-passe, arquivo de votos e apresentação |

Os horários ficam em `src/core/schedule.ts` e valem para o site e para as funções.

## Apresentar os resultados

1. Defina `RESULTS_PASSPHRASE` na Vercel e publique de novo.
2. Monte `votos.json` a partir de `votos.modelo.json`, com uma entrada em `votos` para cada pessoa. Nas categorias abertas (10 a 13), use a mesma grafia para respostas iguais, porque a contagem compara os textos.
3. A partir das 13h55, abra o site, informe a palavra-passe e escolha o arquivo.
4. Avance pelos botões ou pelas setas do teclado.

O arquivo é lido no navegador e não é enviado a nenhum servidor. O Git ignora `votos.json`.

Para ensaiar antes da hora, com qualquer palavra-passe:

```bash
VITE_PHASE=results npm run dev
```

`VITE_PHASE` aceita `voting`, `closed` e `results`, e só funciona no ambiente local.

## Receber os votos por e-mail

| Variável | Uso |
| --- | --- |
| `RESEND_API_KEY` | chave da conta no Resend |
| `SUGGESTIONS_TO_EMAIL` | endereço que recebe os votos |
| `SUGGESTIONS_FROM_EMAIL` | remetente opcional, de um domínio verificado no Resend |
| `RESULTS_PASSPHRASE` | palavra-passe que abre os resultados |
| `VITE_VOTES_ENDPOINT` | endpoint opcional; o padrão é `/api/vote` |

O remetente padrão, `onboarding@resend.dev`, só entrega para o e-mail da própria conta do Resend.

Para testar o envio real no computador, preencha `.env.local`, defina `VITE_VOTES_ENDPOINT=/api/vote` e rode `vercel dev`.

## Estrutura

- `api/vote.ts`: função que confere os votos e envia o e-mail
- `api/unlock.ts`: função que confere o horário e a palavra-passe
- `src/core/schedule.ts`: horários de cada fase
- `src/core/results.ts`: leitura do arquivo e contagem
- `src/core/ballot.ts`: categorias e opções
- `src/core/route.ts`: rotas e regras de acesso
- `src/services/votes.ts`: votos guardados no navegador e envio
- `src/core/paperFilm.ts`: papel, fibras, tinta e película
- `src/screens`: as telas

## Verificar

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Tipografia: Libre Caslon Condensed, sob a licença em `public/fonts/OFL.txt`.

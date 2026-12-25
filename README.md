# MAMAwards 2026

Convite em 3 telas: abertura, sugestão de categorias e contagem regressiva até sábado, 26 de dezembro, às 19h.

## Rodar

```bash
npm install
npm run dev
```

Sem `VITE_SUGGESTIONS_ENDPOINT`, o ambiente local aceita as sugestões sem mandar e-mail e avisa isso na tela.

## Receber as sugestões por e-mail

| Variável | Uso |
| --- | --- |
| `RESEND_API_KEY` | chave da conta no Resend |
| `SUGGESTIONS_TO_EMAIL` | endereço que recebe as sugestões |
| `SUGGESTIONS_FROM_EMAIL` | remetente opcional, de um domínio verificado no Resend |
| `VITE_SUGGESTIONS_ENDPOINT` | endpoint opcional; o padrão é `/api/suggest` |

O remetente padrão, `onboarding@resend.dev`, só entrega para o e-mail da própria conta do Resend.

Para testar o envio real no computador, preencha `.env.local`, defina `VITE_SUGGESTIONS_ENDPOINT=/api/suggest` e rode `vercel dev`.

## Estrutura

- `api/suggest.ts`: função que envia o e-mail
- `src/core/event.ts`: data do evento e cálculo da contagem
- `src/core/paperFilm.ts`: papel, fibras, tinta e película
- `src/screens`: as 3 telas

## Verificar

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Tipografia: Libre Caslon Condensed, sob a licença em `public/fonts/OFL.txt`.

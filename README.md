# Lig 4 (Connect Four) multiplayer

Jogo Lig 4 para 2 pessoas, cada uma no seu dispositivo, com placar de vitórias.
Feito em TypeScript com Node.js, Express e Socket.IO.

## Como rodar

```bash
npm install
npm run dev      # compila e sobe o servidor em http://localhost:3000
npm test         # roda os testes
```

A porta pode ser trocada com a variável `PORT`.

## Como jogar em dois dispositivos

1. Suba o servidor numa máquina. Os dois dispositivos precisam alcançá-la
   (mesma rede Wi-Fi usando o IP da máquina, ex.: `http://192.168.0.10:3000`,
   ou um deploy em Render, Railway etc.).
2. Jogador 1: digite o nome e clique em **Criar sala**. Aparece um código de 5 letras.
3. Jogador 2: abre o link copiado (botão **Copiar link**) ou digita o código e clica em **Entrar**.
4. Cada um clica na coluna onde quer soltar a ficha na sua vez.
5. Ao final, o jogo mostra o vencedor (ou empate) e atualiza o placar.
   **Jogar de novo** começa outra partida quando os dois aceitam; quem começa alterna.

Se alguém recarregar a página ou a conexão cair, volta para a mesma vaga na sala.

## Estrutura

| Arquivo | Conteúdo |
| --- | --- |
| `src/shared/types.ts` | Tipos e eventos compartilhados entre cliente e servidor |
| `src/server/game.ts` | Regras: soltar ficha, detectar 4 em linha, tabuleiro cheio |
| `src/server/room.ts` | Sala: jogadores, turnos, fim de partida, placar, revanche |
| `src/server/index.ts` | Servidor Express + Socket.IO |
| `src/client/main.ts` | Interface no navegador |
| `public/` | HTML e CSS (o JS do cliente é compilado para `public/js/`) |

O estado das salas fica na memória do servidor: o placar vale enquanto o servidor
estiver no ar. Salas sem ninguém conectado são apagadas após 10 minutos.

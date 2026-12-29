# DHOOR Full Multiplayer (V2)

## Included
- 2–4 player private rooms with five-character codes.
- Host can fill empty seats with computer opponents.
- Random first player.
- Server-authoritative dice rolls and turn order.
- Four tokens per player, six needed to leave the yard, exact roll to finish, safe squares, captures, extra turn on six/capture/finishing.
- Live room state over Socket.IO.

## Run on a computer
1. Install Node.js LTS.
2. Extract this ZIP.
3. Open Terminal/Command Prompt in the extracted folder.
4. Run `npm install`
5. Run `npm start`
6. Visit `http://localhost:3000`

## Two phones on the same Wi-Fi
Find the computer's local network IP and open `http://COMPUTER-IP:3000` on both phones. The computer must keep the server running.

## Internet play
This project still needs deployment to a public Node.js host that supports WebSockets. Once deployed, both players open the same HTTPS address. No public server is included in this ZIP.

## Honest test status / limitations
The project files were checked for basic syntax and consistency. The game engine supports the listed rules, but this is not yet a commercial-grade Ludo clone. Reconnect-to-seat recovery, tournament/leaderboard features, robust bot strategy, polished token travel animation, and extensive automated rule tests are not included. The board is a clean playable grid-style board, not final premium artwork.

## Deployment preparation
The repository includes a `Dockerfile` and `render.yaml` as deployment configuration examples. Deployment still requires an adult/authorized account on a hosting provider and the project to be uploaded there. I have not created a hosting account or published a public server.

## Quick smoke check
Run `node scripts/smoke-test.js` to check for expected game-logic hooks. This is a static smoke check, not a complete automated gameplay test.

## Phone-only use
The front-end is responsive and includes a basic installable PWA shell. After the server is deployed to an HTTPS host, open its URL in Chrome on Android. Use Chrome's menu -> Add to Home screen / Install app if offered. Multiplayer still requires the deployed Node server; the offline shell does not provide online rooms by itself.

// Lightweight server/game-logic smoke test (no external packages required).
const fs=require("fs");
const src=fs.readFileSync(require("path").join(__dirname,"..","server.js"),"utf8");
const checks=[
 ["room code generator exists",/function roomCode\(\)/.test(src)],
 ["random first turn",/turn:Math\.floor\(Math\.random\(\)\*players\.length\)/.test(src)],
 ["four token arrays",/tokens:\[-1,-1,-1,-1\]/.test(src)],
 ["six required to leave yard",/if\(v===-1\)\{if\(roll===6\)moves\.push\(i\)/.test(src)],
 ["exact finish rule",/v\+roll<=57/.test(src)],
 ["safe squares",/const SAFE=new Set/.test(src)],
 ["capture logic",/captured=true/.test(src)],
 ["socket room sync",/io\.to\(r\.code\)\.emit\("sync"/.test(src)]
];
let failed=0;
for(const [label,ok] of checks){console.log((ok?"PASS ":"FAIL ")+label);if(!ok)failed++;}
if(failed)process.exit(1);
console.log("All static smoke checks passed.");

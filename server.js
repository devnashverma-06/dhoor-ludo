const express=require("express");
const http=require("http");
const {Server}=require("socket.io");
const app=express(), server=http.createServer(app), io=new Server(server,{cors:{origin:"*"}});
app.use(express.static("public"));
const rooms=new Map();
const COLORS=["red","green","yellow","blue"];
const START=[0,13,26,39];
const SAFE=new Set([0,8,13,21,26,34,39,47]);
const TRACK=[
[6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],
[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],
[7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],
[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],
[7,0],[6,0]
];
// 52 perimeter cells, home lanes advance toward center.
const LANES={
 red:[[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
 green:[[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
 yellow:[[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]],
 blue:[[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]]
};
function roomCode(){let s="";const chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";for(let i=0;i<5;i++)s+=chars[Math.floor(Math.random()*chars.length)];return s;}
function freshGame(players){return {players,turn:Math.floor(Math.random()*players.length),dice:null,rolled:false,finished:[],log:"First turn chosen randomly."};}
function pub(r){return {code:r.code,players:r.players.map(p=>({name:p.name,color:p.color,bot:p.bot,connected:!!p.id})),game:r.game,started:r.started};}
function send(r){io.to(r.code).emit("sync",pub(r));}
function current(r){return r.game.players[r.game.turn];}
function globalPos(player,progress){return (START[player]+progress)%52;}
function legalMoves(r,pi,roll){
 const p=r.game.players[pi], moves=[];
 p.tokens.forEach((v,i)=>{
  if(v===57)return;
  if(v===-1){if(roll===6)moves.push(i);return;}
  if(v+roll<=57)moves.push(i);
 });
 return moves;
}
function moveToken(r,pi,ti){
 const g=r.game,p=g.players[pi],roll=g.dice,old=p.tokens[ti];
 if(old===-1){p.tokens[ti]=0;}else p.tokens[ti]=old+roll;
 const now=p.tokens[ti];
 let captured=false;
 if(now>=0&&now<=50){
  const cell=globalPos(pi,now);
  if(!SAFE.has(cell)){
   g.players.forEach((op,oi)=>{if(oi===pi)return;op.tokens.forEach((ov,ot)=>{
    if(ov>=0&&ov<=50&&globalPos(oi,ov)===cell){op.tokens[ot]=-1;captured=true;}
   });});
  }
 }
 if(p.tokens.every(v=>v===57)){if(!g.finished.includes(pi))g.finished.push(pi);}
 const extra=(roll===6||captured||now===57);
 g.dice=null;
 if(!extra)g.turn=(g.turn+1)%g.players.length;
 g.log=captured?"A token was captured!":now===57?"A token reached home!":roll===6?"Six! Roll again.":"Token moved.";
 if(g.finished.length===g.players.length-1)g.log=p.name+" wins the game!";
}
function botTurn(r){
 if(!r.started||!current(r)?.bot)return;
 const g=r.game,pi=g.turn;
 setTimeout(()=>{
  if(!r.started||g.turn!==pi||!current(r)?.bot)return;
  if(g.dice===null){g.dice=1+Math.floor(Math.random()*6);send(r);
   setTimeout(()=>botTurnMove(r,pi),700);}
 },650);
}
function botTurnMove(r,pi){
 const g=r.game;if(!r.started||g.turn!==pi||g.dice===null)return;
 const ms=legalMoves(r,pi,g.dice);
 if(ms.length){let choice=ms.find(i=>g.players[pi].tokens[i]===-1)??ms[0];moveToken(r,pi,choice);}
 else {const six=g.dice===6;g.dice=null;if(!six)g.turn=(g.turn+1)%g.players.length;g.log="No legal move.";}
 send(r);botTurn(r);
}
io.on("connection",s=>{
 s.on("create",({name},ack)=>{
  let c;do{c=roomCode()}while(rooms.has(c));
  const r={code:c,players:[{id:s.id,name:(name||"Player 1").slice(0,18),color:"red",bot:false}],started:false,game:null};
  rooms.set(c,r);s.join(c);s.data.room=c;s.data.pi=0;ack?.({ok:true,room:pub(r),playerIndex:0});send(r);
 });
 s.on("join",({code,name},ack)=>{
  const r=rooms.get((code||"").toUpperCase());
  if(!r)return ack?.({ok:false,error:"Room not found."});
  if(r.started)return ack?.({ok:false,error:"This game has already started."});
  if(r.players.length>=4)return ack?.({ok:false,error:"Room is full."});
  const pi=r.players.length;r.players.push({id:s.id,name:(name||"Player "+(pi+1)).slice(0,18),color:COLORS[pi],bot:false});
  s.join(r.code);s.data.room=r.code;s.data.pi=pi;ack?.({ok:true,room:pub(r),playerIndex:pi});send(r);
 });
 s.on("add-bots",ack=>{
  const r=rooms.get(s.data.room);if(!r||r.started||s.data.pi!==0)return ack?.({ok:false,error:"Host only."});
  while(r.players.length<4){const pi=r.players.length;r.players.push({id:null,name:["","Computer Green","Computer Yellow","Computer Blue"][pi],color:COLORS[pi],bot:true});}
  send(r);ack?.({ok:true});
 });
 s.on("start",ack=>{
  const r=rooms.get(s.data.room);if(!r||s.data.pi!==0)return ack?.({ok:false,error:"Only the host can start."});
  if(r.players.length<2)return ack?.({ok:false,error:"At least two players are needed."});
  r.started=true;r.game=freshGame(r.players.map(p=>({...p,tokens:[-1,-1,-1,-1]})));
  send(r);ack?.({ok:true});botTurn(r);
 });
 s.on("roll",ack=>{
  const r=rooms.get(s.data.room);if(!r||!r.started)return ack?.({ok:false,error:"Game not started."});
  const pi=s.data.pi,g=r.game;
  if(g.turn!==pi||g.dice!==null)return ack?.({ok:false,error:"Not your turn or dice already rolled."});
  g.dice=1+Math.floor(Math.random()*6);
  const ms=legalMoves(r,pi,g.dice);
  g.log="Dice rolled: "+g.dice;
  if(!ms.length){const six=g.dice===6;g.dice=null;if(!six)g.turn=(g.turn+1)%g.players.length;g.log="No legal move.";send(r);if(current(r).bot)botTurn(r);return ack?.({ok:true,noMove:true});}
  send(r);ack?.({ok:true,value:g.dice});
 });
 s.on("move",({token},ack)=>{
  const r=rooms.get(s.data.room);if(!r||!r.started)return ack?.({ok:false,error:"Game not started."});
  const pi=s.data.pi,g=r.game;
  if(g.turn!==pi||g.dice===null)return ack?.({ok:false,error:"Not your turn."});
  if(!legalMoves(r,pi,g.dice).includes(token))return ack?.({ok:false,error:"That token cannot move."});
  moveToken(r,pi,token);send(r);ack?.({ok:true});if(current(r).bot)botTurn(r);
 });
 s.on("disconnect",()=>{const r=rooms.get(s.data.room);if(r){const p=r.players[s.data.pi];if(p&&!p.bot){p.id=null;p.name=p.name+" (offline)";send(r);}}});
});
const PORT=process.env.PORT||3000;server.listen(PORT,()=>console.log("DHOOR running on "+PORT));

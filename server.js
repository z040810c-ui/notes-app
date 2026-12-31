const http=require('http'),net=require('net'),dns=require('dns');
const {WebSocketServer}=require('ws');
const port=process.env.PORT||3000,UUID=(process.env.UUID||'').replace(/-/g,'').toLowerCase(),WS_PATH='/ws';
const server=http.createServer(async(req,res)=>{
  if(req.url==='/exit'){try{const r=await fetch('http://ip-api.com/json/');res.end(await r.text());}catch(e){res.writeHead(502);res.end('err');}return;}
  res.end('notes-app ok\n');});
const wss=new WebSocketServer({server,path:WS_PATH});
wss.on('connection',ws=>{
  let stage=0,target=null;
  ws.on('message',data=>{
     if(stage===1){if(target&&target.writable)target.write(data);return;}
     stage=1;
     try{
         const buf=Buffer.from(data);
         const id=buf.slice(1,17).toString('hex');
         if(id!==UUID){ws.close();return;}
         let off=17;const addonLen=buf[off];off+=1+addonLen;
         const cmd=buf[off];off+=1;
         const tport=buf.readUInt16BE(off);off+=2;
         const atyp=buf[off];off+=1;let host;
         if(atyp===1){host=[...buf.slice(off,off+4)].join('.');off+=4;}
         else if(atyp===2){const l=buf[off];off+=1;host=buf.slice(off,off+l).toString();off+=l;}
         else if(atyp===3){const parts=[];for(let i=0;i<8;i++)parts.push(buf.readUInt16BE(off+i*2).toString(16));host=parts.join(':');off+=16;}
         else{ws.close();return;}
         const payload=buf.slice(off);
         target=net.connect(tport,host,()=>{
              ws.send(Buffer.from([buf[0],0]));
              if(payload.length)target.write(payload);});
         target.on('data',d=>{if(ws.readyState===1)ws.send(d);});
         target.on('error',()=>ws.close());
         target.on('close',()=>ws.close());
     }catch(e){ws.close();}
  });
  ws.on('close',()=>{if(target)target.destroy();});
});
server.listen(port,()=>console.log('listening '+port));

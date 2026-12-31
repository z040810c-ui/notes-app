const http=require('http'),fs=require('fs'),{execSync,spawn}=require('child_process');
const port=process.env.PORT||3000,UUID=process.env.UUID,WS_PATH=process.env.WS_PATH||'/ws';
if(!fs.existsSync('./xray')){execSync('curl -sL https://github.com/XTLS/Xray-core/releases/latest/download/Xray-linux-64.zip -o /tmp/x.zip && unzip -o /tmp/x.zip xray && chmod +x xray',{stdio:'inherit'});}
const cfg={log:{loglevel:'warning'},inbounds:[{port:10086,listen:'127.0.0.1',protocol:'vless',settings:{clients:[{id:UUID}],decryption:'none'},streamSettings:{network:'ws',wsSettings:{path:WS_PATH}}}],outbounds:[{protocol:'freedom'}]};
fs.writeFileSync('/tmp/cfg.json',JSON.stringify(cfg));
spawn('./xray',['run','-c','/tmp/cfg.json'],{stdio:'inherit'});
const server=http.createServer(async(req,res)=>{
 if(req.url==='/exit'){try{const r=await fetch('http://ip-api.com/json/');res.end(await r.text());}catch(e){res.writeHead(502);res.end('err');}return;}
 res.end('notes-app ok\n');});
server.on('upgrade',(req,sock,head)=>{
 if(req.url!==WS_PATH){sock.destroy();return;}
 const net=require('net');const up=net.connect(10086,'127.0.0.1',()=>{
  let h=req.method+' '+req.url+' HTTP/1.1\r\n';for(const[k,v]of Object.entries(req.headers))h+=k+': '+v+'\r\n';h+='\r\n';
  up.write(h);if(head&&head.length)up.write(head);sock.pipe(up);up.pipe(sock);});
 up.on('error',()=>sock.destroy());});
server.listen(port,()=>console.log('listening '+port));
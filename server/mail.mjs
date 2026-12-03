import nodemailer from 'nodemailer';

export function mailConfig(input,previous=null){
 const bad=()=>{throw Object.assign(Error('Indiquez le serveur SMTP, son port, le compte, le mot de passe et une adresse d’expédition valides.'),{status:400});};
 if(!input||typeof input.host!=='string'||!/^([a-zA-Z0-9-]+\.)*[a-zA-Z0-9-]+$/.test(input.host)||input.host.length>253)bad();
 const port=Number(input.port);if(!Number.isInteger(port)||port<1||port>65535||typeof input.secure!=='boolean')bad();
 if(typeof input.username!=='string'||!input.username.trim()||input.username.length>254||/[\r\n]/.test(input.username))bad();
 const password=input.password||previous?.password;if(typeof password!=='string'||!password||password.length>2048)bad();
 if(typeof input.from!=='string'||input.from.length>254||!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(input.from))bad();
 return {host:input.host.toLowerCase(),port,secure:input.secure,username:input.username.trim(),password,from:input.from.trim().toLowerCase()};
}
export function mailStatus(config,admin=false){return {configured:!!config,...(config?{from:config.from}:{}),...(admin?{admin:true,...(config?{host:config.host,port:config.port,secure:config.secure,username:config.username,passwordSaved:true}:{})}:{})};}
export function createMailer(config,{ca}={}){
 return nodemailer.createTransport({host:config.host,port:config.port,secure:config.secure,requireTLS:!config.secure,auth:{user:config.username,pass:config.password},tls:{rejectUnauthorized:true,...(ca?{ca}:{})},connectionTimeout:10000,greetingTimeout:10000,socketTimeout:20000,disableFileAccess:true,disableUrlAccess:true,logger:false,debug:false});
}
export function invitationMessage({from,to,name,title,link,replyTo}){
 return {from:{name:name+' via Moodboard',address:from},...(replyTo?{replyTo:{name,address:replyTo}}:{}),to,subject:'Invitation Moodboard : '+title.replace(/[\r\n]/g,' ').slice(0,150),text:name+' vous invite à rejoindre le projet « '+title+' » sur Moodboard.\n\n'+link+'\n\nCe lien privé est réservé à cette adresse e-mail, valable 7 jours et utilisable une fois. Créez votre compte avec cette adresse ou connectez votre compte existant.\n\nL’accès au serveur doit être disponible depuis votre appareil. Si vous ne connaissez pas cette personne, ignorez ce message.',disableFileAccess:true,disableUrlAccess:true};
}

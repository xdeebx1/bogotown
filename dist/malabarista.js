// Malabarista de semáforo. Espera en el andén y, con el rojo, se para delante del primer carro detenido, lanza tres clavas
// y se devuelve antes del verde. El sitio sale de movilidad.accesos: la línea donde de verdad frenan los carros.
// Es una de las personas en reposo de vendedores.js y hay uno solo a la vez.
import {T,scene,mobile,horaLocal} from './render.js'
import {calleCercana,bloqueo} from './espacio.js'
import {sueloDePie} from './personajes.js'
import {traffic} from './cars.js'
import {persona,vestir,soltar,animar,porVestir,brazo,rojoRestante} from './vendedores.js'
import {ALTO,CLAVAS,PULSO,VUELO,azar,clava,conMalabarista,pose,primero} from './malabares.js'
const {sin,cos,atan2,hypot,abs,min,round,PI}=Math
const GENTE=mobile?['hombre20','hombre17']:['hombre20','hombre17','mujer07','mujer14','hombre05']
// Alcance en metros y paso en m/s.
const LEJOS=mobile?60:95,PASO=1.7
const envolver=a=>atan2(sin(a),cos(a))
// Dónde esperar: en el andén derecho, a la altura de la línea. null si no hay, undefined si la cuadra aún carga.
function anden(l){
 for(let o=l.ancho-1;o<l.ancho+4;o+=.25)for(const s of [1,3,5]){
  const x=l.x-l.v*o-l.u*s,z=l.z+l.u*o-l.v*s
  if(calleCercana(x,z)[0]<.45)continue
  const b=bloqueo(x,z,.35,null,false)
  if(b===2)return
  if(!b)return {x,z}
 }
 return null
}
const INCLINA=.95,estadoPose={},estadoClava={},en=new T.Vector3(),matriz=new T.Matrix4(),giro=new T.Quaternion(),uno=new T.Vector3(1,1,1),angulos=new T.Euler(0,0,0,'YXZ')
// Del mango, que va en la mano, al centro de la clava.
const MANGO=new T.Vector3(0,.17*cos(INCLINA),.17*sin(INCLINA))
function brazos(q,t){
 for(let h=0;h<2;h++){const o=pose(h,t,estadoPose);brazo(q,h?'L':'R',-.28-.12*o.sube,.05+.1*o.fuera,1.12+.3*o.sube,-.42+.3*o.fuera)}
}
// Se miden una vez las manos donde lanzan y donde reciben: así la clava sale de una y llega a la otra.
function medir(q){
 q.manos=[q.mano,q.huesos.Hand_L]
 const donde=(h,t)=>{brazos(q,t);q.manos[h].updateWorldMatrix(true,false);return q.g.worldToLocal(q.manos[h].getWorldPosition(new T.Vector3())).add(MANGO)}
 q.g.updateWorldMatrix(true,false)
 q.lanza=[0,1].map(h=>donde(h,h*PULSO));q.recibe=[0,1].map(h=>donde(h,(h+VUELO-1)*PULSO))
}
// Las tres clavas en una sola malla con colores por vértice.
function malla(){
 const pos=[],nor=[],col=[],c=new T.Color()
 for(const [r1,r0,y0,y1,color] of [[.014,.022,-.28,-.26,0x1d1d1d],[.014,.014,-.26,-.07,0xf2efe6],[.045,.014,-.07,.1,0xe0413a],[.034,.045,.1,.2,0xf2efe6],[.012,.034,.2,.24,0xe0413a]]){
  const g=new T.CylinderGeometry(r1,r0,y1-y0,8,1).toNonIndexed();g.translate(0,(y0+y1)/2,0);c.setHex(color)
  pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array)
  for(let i=0;i<g.attributes.position.count;i++)col.push(c.r,c.g,c.b)
  g.dispose()
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 const m=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true}),CLAVAS)
 m.name='Clavas';m.castShadow=true;m.frustumCulled=false;m.visible=false
 scene.add(m)
 return m
}
export function malabarista({altura}){
 let q=null,clavas=null,repaso=0
 const sinAnden=new Set()
 function quitar(){soltar(q.persona);q=null;if(clavas)clavas.visible=false}
 function buscar(p,m){
  if(horaLocal>=0&&(horaLocal<9||horaLocal>=21))return
  let mejor=null,d0=LEJOS
  for(const l of m.accesos??[]){
   const d=hypot(l.x-p.x,l.z-p.z)
   // Nadie se materializa pegado al jugador, y sólo donde llegan carros.
   if(d>d0||d<12||!conMalabarista(l)||sinAnden.has(azar(l.x,l.z))||!primero(l,traffic,30))continue
   mejor=l;d0=d
  }
  if(!mejor)return
  const s=anden(mejor),semilla=azar(mejor.x,mejor.z)
  if(!s){if(s===null)sinAnden.add(semilla);return}
  const a=atan2(mejor.v,-mejor.u)
  q={l:mejor,...s,y:sueloDePie(altura,s.x,s.z),px:s.x,pz:s.z,tx:s.x,tz:s.z,estado:'andén',auto:null,persona:persona(GENTE[(semilla>>>5)%GENTE.length],semilla,s.x,0,s.z,a,true)}
  q.persona.malabar=true;q.persona.alcance=LEJOS;q.persona.g.position.y=q.y
 }
 function mover(dt,p,m,t){
  const v=q.persona,g=v.g,{l}=q,rojo=rojoRestante(m.reloj,l.cruce,l.principal)
  if(q.estado==='andén'){
   const c=rojo>10&&!g.userData.alarma?primero(l,p.seat?[...traffic,p.seat]:traffic):null
   // Entre el carro y la línea, sin pasarse de ella: del otro lado cruza la gente.
   if(c&&(c.a===p.seat?abs(p.v):c.a.marcha??1)<.15&&l.ancho-c.la<7){
    const s=min(c.frente-1.3,3),x=l.x-l.u*s-l.v*c.la,z=l.z-l.v*s+l.u*c.la
    // Sólo sale si alcanza a lanzar un rato y a devolverse.
    if(s>-1.6&&rojo>2*hypot(x-q.x,z-q.z)/PASO+7){q.auto=c.a;q.estado='sale';q.tx=x;q.tz=z}
   }
  }else if(q.estado!=='vuelve'){
   const a=q.auto,v2=a===p.seat?abs(p.v):a.marcha??1
   if(v2>.2||g.userData.alarma||rojo<hypot(q.px-q.x,q.pz-q.z)/(PASO*.9)+3){q.estado='vuelve';q.tx=q.x;q.tz=q.z}
  }
  const dx=q.tx-q.px,dz=q.tz-q.pz,d=hypot(dx,dz)
  if(d>.05){
   const s=min(d,PASO*dt)
   q.px+=dx/d*s;q.pz+=dz/d*s
   g.rotation.y+=envolver(atan2(dx,dz)-g.rotation.y)*min(1,dt*8)
   v.walk.weight=1;v.idle.weight=0;v.walk.timeScale=PASO*v.duracion/1.45
   v.mix.update(dt);v.caminando=true
  }else{
   if(q.estado==='vuelve')q.estado='andén'
   else if(q.estado==='sale')q.estado='malabar'
   if(v.caminando){v.caminando=false;v.walk.weight=0;v.idle.weight=1}
   // De frente a los carros y con los ojos en las clavas; en el andén, hacia la calle.
   v.ocupada=q.estado==='malabar'
   const a=v.ocupada?atan2(-l.u,-l.v):atan2(l.v,-l.u)
   g.rotation.y+=envolver(a-g.rotation.y)*min(1,dt*6)
   v.mirar=a;v.bajar=v.ocupada?-.28:.08
   animar(v,dt,t,p)
  }
  g.position.set(q.px,hypot(q.px-q.x,q.pz-q.z)>.6?altura(q.px,q.pz)+.19:q.y,q.pz)
 }
 function llevar(t){
  const v=q.persona,g=v.g,juega=q.estado==='malabar'
  if(!v.manos)medir(v)
  if(juega)brazos(v,t)
  g.updateWorldMatrix(true,false)
  for(let i=0;i<CLAVAS;i++){
   let ang=INCLINA
   if(juega&&clava(i,t,estadoClava).w>=0){
    const {mano,w}=estadoClava
    en.lerpVectors(v.lanza[mano],v.recibe[1-mano],w);en.y+=4*ALTO*w*(1-w);en.z+=.4*w*(1-w);ang-=2*PI*w
   }else{
    const mano=v.manos[juega?estadoClava.mano:0]
    mano.updateWorldMatrix(true,false);g.worldToLocal(mano.getWorldPosition(en))
    if(juega)en.add(MANGO)
    // Quieto o caminando, las tres en la derecha, en abanico y hacia abajo.
    else{ang=2.4+.16*i;en.x+=.03*(i-1);en.y+=.17*cos(ang);en.z+=.17*sin(ang)}
   }
   g.localToWorld(en)
   clavas.setMatrixAt(i,matriz.compose(en,giro.setFromEuler(angulos.set(ang,g.rotation.y,0)),uno))
  }
  clavas.instanceMatrix.needsUpdate=true;clavas.visible=v.cuerpo.visible
 }
 return {
  actualizar(dt,p,now){
   const m=p.movilidad
   if(!m)return
   if(q&&hypot(q.x-p.x,q.z-p.z)>LEJOS+15)quitar()
   if(!q){if((repaso-=dt)>0)return;repaso=1;buscar(p,m);if(!q)return}
   const v=q.persona
   if(porVestir(v,now))vestir(v)
   if(!v.cuerpo||!v.walk)return
   clavas??=malla()
   mover(dt,p,m,now/1000);llevar(now/1000)
  },
  alarmar(x,z){
   const g=q?.persona.cuerpo&&q.persona.g
   if(!g||hypot(g.position.x-x,g.position.z-z)>38)return false
   if(!(g.userData.alarma>=2.6))g.userData.alarma=3
   return true
  },
  estado:()=>q&&{x:q.px,z:q.pz,estado:q.estado,fuera:hypot(q.px-q.x,q.pz-q.z),cuerpo:!!q.persona.cuerpo,acceso:q.l}
 }
}

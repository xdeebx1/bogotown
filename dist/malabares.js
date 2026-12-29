// Cascada de tres clavas para el malabarista del semáforo (vendedores.js). Todo sale del reloj: cada pulso lanza una mano,
// alternadas, y la clava vuela VUELO pulsos hasta la otra; el resto del ciclo de tres va en la mano.
const {abs,cos,floor,min,round,sin,PI}=Math
export const CLAVAS=3,PULSO=.42,VUELO=1.75
// Altura del lanzamiento: la que da la gravedad para ese tiempo de vuelo.
export const ALTO=9.8*(VUELO*PULSO)**2/8
const suave=v=>v*v*(3-2*v)
// Dónde va la clava i: {mano, w}. Con w en 0..1 vuela de `mano` a la otra; con w=-1 la sostiene `mano`. 0 derecha, 1 izquierda.
export function clava(i,t,o={}){
 const n=t/PULSO+i,k=floor(n/3),f=n-3*k,lanza=((3*k-i)%2+2)%2
 if(f<VUELO){o.mano=lanza;o.w=f/VUELO}else{o.mano=1-lanza;o.w=-1}
 return o
}
// Pose de una mano: `fuera` va de 0, donde lanza, a 1, donde recibe; `sube` es 1 al lanzar y 0 en lo más bajo.
export function pose(mano,t,o={}){
 const s=((t/PULSO-mano)%2+2)%2,r=VUELO-1
 o.fuera=s<r?suave(s/r):1-suave(min(1,(s-r)/(2-r)))
 o.sube=.5+.5*cos(PI*s)
 return o
}
// Uno de cada UNO_DE accesos anchos con semáforo tiene malabarista, siempre los mismos.
const UNO_DE=12
export const azar=(x,z)=>{let h=Math.imul(round(x)^0x9e3779b1,0x85ebca6b)^Math.imul(round(z)+7919,0xc2b2ae35);h^=h>>>15;h=Math.imul(h,0x27d4eb2f);return (h^h>>>13)>>>0}
export const conMalabarista=l=>!l.peatonal&&!l.cruce?.salida&&l.ancho>=3&&azar(l.x,l.z)%UNO_DE===0
// El primer carro que llega a la línea l por su calzada: {a, frente} en metros antes de la línea, {la} hacia la derecha.
export function primero(l,lista,alcance=16){
 let mejor=null
 for(const a of lista){
  if(!a||a.tomado||a.obj&&!a.obj.visible||abs(a.nivel||0)>.7)continue
  const dx=a.x-l.x,dz=a.z-l.z,al=-(dx*l.u+dz*l.v),la=dz*l.u-dx*l.v
  if(al<-1||al>alcance+3||abs(la)>l.ancho||sin(a.a)*l.u-cos(a.a)*l.v<.9)continue
  const frente=al-(a.ride?1:(a.contorno?.largo??2.24)-(a.contorno?.centro??0))
  if(frente<alcance&&(!mejor||frente<mejor.frente))mejor={a,frente,la}
 }
 return mejor
}

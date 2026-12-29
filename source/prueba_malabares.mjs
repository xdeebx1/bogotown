// node source/prueba_malabares.mjs
// La cascada del malabarista: cada clava sale de una mano y llega a la otra, ninguna mano sostiene ni lanza dos a la vez,
// y las manos están donde deben cuando la clava sale y cuando llega.
import assert from 'node:assert/strict'
import {ALTO,CLAVAS,PULSO,VUELO,clava,conMalabarista,pose,primero} from '../dist/malabares.js'

const manos=new Array(CLAVAS).fill(null),lanzamientos=[]
let aire=0
for(let k=0;k<60*30;k++){
 const t=k/60,en=[0,0]
 let vuelan=0
 for(let i=0;i<CLAVAS;i++){
  const {mano,w}=clava(i,t)
  assert.ok(mano===0||mano===1);assert.ok(w===-1||w>=0&&w<1)
  if(w<0)en[mano]++;else vuelan++
  const antes=manos[i]
  if(antes?.w>=0&&w<0)assert.equal(mano,1-antes.mano,'la recibe la otra mano')
  if(antes?.w<0&&w>=0){assert.equal(mano,antes.mano,'la lanza quien la tenía');lanzamientos.push([t,mano])}
  manos[i]={mano,w}
 }
 assert.ok(en[0]<2&&en[1]<2,'una clava por mano')
 assert.ok(vuelan>=1&&vuelan<=2);aire=Math.max(aire,vuelan)
}
assert.equal(aire,2)
// Las manos se turnan, con un lanzamiento por pulso.
for(let i=1;i<lanzamientos.length;i++){
 assert.notEqual(lanzamientos[i][1],lanzamientos[i-1][1])
 assert.ok(Math.abs(lanzamientos[i][0]-lanzamientos[i-1][0]-PULSO)<.04)
}
// La mano lanza adentro y arriba, recibe afuera y no da saltos.
for(const h of [0,1]){
 const lanza=pose(h,h*PULSO+1e-6),{fuera,sube}=lanza
 assert.ok(fuera<.01&&sube>.99)
 assert.ok(pose(h,(h+VUELO-1)*PULSO).fuera>.99)
 let q={...pose(h,0)}
 for(let k=1;k<600;k++){const r=pose(h,k/60);assert.ok(Math.abs(r.fuera-q.fuera)<.2&&Math.abs(r.sube-q.sube)<.2);q={...r}}
}
assert.ok(ALTO>.5&&ALTO<.8,'algo más de medio metro sobre las manos')
// El primer carro de la fila: sólo el que viene por esa calzada, hacia la línea y a nivel.
{
 const l={x:100,z:50,u:1,v:0,ancho:5,cruce:{}},carro=(x,z,a,mas)=>({x,z,a,marcha:0,obj:{visible:true},...mas}),este=Math.PI/2
 const uno=carro(97,52,este),dos=carro(90,52,este),contra=carro(98,47,-este),otra=carro(97,58,este),arriba=carro(98,50,este,{nivel:5}),oculto=carro(98,50,este,{obj:{visible:false}}),paso=carro(108,50,este)
 const m=primero(l,[dos,contra,otra,arriba,oculto,paso,uno,null])
 assert.equal(m.a,uno);assert.ok(Math.abs(m.frente-.76)<1e-9);assert.equal(m.la,2,'positivo hacia el andén derecho')
 assert.equal(primero(l,[contra,otra,arriba,oculto,paso]),null)
 // Reparto: pocos, siempre los mismos, y ninguno en calles angostas ni en los cruces peatonales.
 let con=0;for(let k=0;k<6000;k++){const q={...l,x:k*17.3,z:-k*9.1};if(conMalabarista(q)){con++;assert.ok(conMalabarista({...q}));assert.ok(!conMalabarista({...q,ancho:2.5}));assert.ok(!conMalabarista({...q,peatonal:true}))}}
 assert.ok(con>350&&con<650,'uno de cada doce: '+con)
}
console.log({lanzamientos:lanzamientos.length,alto:+ALTO.toFixed(2)})

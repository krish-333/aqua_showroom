import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {metal,chrome,centered,ceramic,v,onyx} from './assets'

/** Dimension-based visual references for listings without a directly linked CAD model. */
export function reference(p,finish){
  const root=new T.Group(),kind=p.category,s=(p.name+' '+p.desc).toLowerCase()
  const test=r=>r.test(s)
  const dims=(s.match(/(\d{3,4})\s*[x×*]\s*(\d{3,4})(?:\s*[x×*]\s*(\d{3,4}))?/i)||[]).slice(1).map(x=>Number(x)/1000)
  const shape=test(/square|rectang|kubix|quadrant/),PI=Math.PI
  const white=/WHT|WHM|BLM/.test(p.code)?finish:ceramic
  const glass=new T.MeshPhysicalMaterial({color:0xadd5ce,transparent:true,opacity:.24,roughness:.09,metalness:.22,side:T.DoubleSide,depthWrite:false})
  function mesh(g,m,x,y,z,rx=0,rz=0){
    let o=new T.Mesh(g,m);root.add(o);o.position.set(x,y,z);o.rotation.set(rx,0,rz);return o
  }
  const cube=(w,h,d,x,y,z,m=finish,r=.008)=>mesh(new RoundedBoxGeometry(w,h,d,4,r),m,x,y,z)
  const disk=(r,h,x,y,z,m=finish,rx=0,rz=0)=>mesh(new T.CylinderGeometry(r,r,h,64),m,x,y,z,rx,rz)
  const tube=(pts,r,m=finish)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>v(...a))),80,r,18,false),m,0,0,0)
  function basin(w,d,h,round=2,m=white,base=0){
    let N=96,rings=[[.03,0],[.71,0],[.78,.014],[.82,.05],[.85,.13],[.97,.76],[.997,.95],[1,.99],[.991,1],[.95,1],[.943,.99],[.922,.9],[.814,.37],[.766,.28],[.68,.195],[.57,.17],[.18,.118],[.055,.11]]
    const pts=[],idx=[]
    const curve=x=>Math.sign(x)*Math.pow(Math.abs(x),2/round)
    for(let j=0;j<rings.length;j++){
      let [r,y]=rings[j]
      for(let i=0;i<N;i++){
        let a=2*PI*i/N
        pts.push(w*.5*r*curve(Math.cos(a)),h*y+base,d*.5*r*curve(Math.sin(a)))
        const k=j*N+i,l=j*N+(i+1)%N
        if(j)idx.push(k-N,k,l,l,l-N,k-N)
      }
    }
    let g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals();mesh(g,m,0,0,0)
    disk(.034,.009,0,base+.113*h,0,chrome)
    mesh(new T.TorusGeometry(.037,.0018,10,54),onyx,0,base+.117*h,0,PI/2)
  }
  function head(y,z,size=.235){
    let r=size/2
    if(shape)cube(size,.017,size,0,y,z)
    else disk(r,.018,0,y,z)
    disk(.021,.044,0,y+.023,z)
    for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
      if(!shape&&Math.hypot(i,j)>5.42)continue
      disk(r*.024,.006,r*i*.165,y-.01,z+r*j*.165,onyx)
    }
  }
  function tap(){
    const high=test(/tall|extension|sink|swan|kitchen/),h=high?.295:.156
    disk(.029,.007,0,.0035,0)
    if(shape)cube(.048,h,.044,0,h/2,0)
    else disk(.024,h,0,h/2,0)
    if(test(/swan|sink|swing|goose/)){
      tube([[0,h*.52,0],[0,h,0],[0,h+.088,.079],[0,h+.068,.153],[0,h,.174]],.012)
      disk(.014,.022,0,h-.014,.174)
    }else{
      cube(.037,.019,.16,0,h-.039,.072,finish,.006)
      disk(.013,.007,0,h-.051,.132)
      disk(.011,.003,0,h-.055,.132,onyx)
    }
    if(test(/sensor/))cube(.019,.031,.004,0,.056,.024,onyx)
    else{
      disk(.021,.007,0,h+.002,0,onyx)
      disk(.025,.023,0,h+.016,0)
      cube(.032,.009,.114,0,h+.03,.033)
    }
  }
  const tub=kind==='Baths'||kind==='Whirlpools'||kind==='Spas'||kind==='Wellness'
  if(kind==='Basins'||tub||test(/bidet/) && kind==='Sanitaryware'){
    let w=dims[0]||(tub?1.74:.55),d=dims[1]||(tub?.8:.4),h=dims[2]||(tub?.56:.16)
    basin(w,d,h,shape?5.6:2.15)
    if(kind==='Whirlpools'||kind==='Spas')for(let side of [-1,1])for(let i=-2;i<=2;i++)disk(.03,.054,i*w*.142,h*.55,side*d*.414,chrome,PI/2)
  }else if(kind==='Sanitaryware'){
    let urinal=test(/urinal/),height=test(/floor|piece/)? .39:.326,w=dims[0]||.365,d=dims[1]||.54
    if(w>.57&&d<.52)[w,d]=[d,w]
    if(urinal){cube(.34,.63,.23,0,.35,-.09,white,.1);basin(.31,.36,.26,2.55)}
    else{
      cube(w*.9,height*.9,d*.88,0,height*.456,-d*.04,white,.109)
      cube(w*.83,height*.92,d*.48,0,height*.46,-d*.26,white,.033)
      cube(w,.15,d,0,height-.073,0,white,.073)
      cube(w*.985,.029,d*.96,0,height+.026,.008,white,.014)
      if(test(/cistern|single piece|two piece/)){
        cube(w,.41,.176,0,height+.192,-d*.61,white,.043)
        cube(w*.99,.028,.175,0,height+.401,-d*.61,white,.01)
        disk(.024,.009,0,height+.42,-d*.61,chrome)
      }
    }
  }else if(kind==='Showers'&&!test(/hand shower/)){
    const sz=Number(s.match(/(\d{3})\s*(?:mm|x|dia)/)?.[1]||250)/1000
    head(0,0,sz);disk(.018,.08,0,.039,0)
    root.rotation.x=-1.65
  }else if(kind==='Enclosures'||kind==='Steam rooms'||kind==='Saunas'){
    if(test(/tray|ledge/))cube(dims[0]||.9,.065,dims[1]||.9,0,0,0,white,.027)
    else{
      const w=Math.min(2.8,dims[0]||1.25),h=2.02,sauna=kind==='Saunas',wood=metal(0xb38458,.67,.02)
      cube(w,.046,1,0,0,0,sauna?wood:white)
      for(let i of [-1,1]){
        cube(w*.496,h,.012,i*w*.25,h/2,.49,glass)
        cube(.014,h,.98,i*w*.5,h/2,0,sauna?wood:glass)
        for(let z of [-.49,.49])cube(.024,h,.025,i*w*.5,h/2,z)
      }
      for(let y of [.013,h])cube(w,.032,.038,0,y,.49)
      for(let y of [.83,1.16])disk(.013,.078,-.068,y,.52,finish,PI/2)
      disk(.012,.36,-.068,.995,.557)
      if(sauna){
        for(let i=0;i<19;i++)cube(w,.102,.053,0,i*.107+.04,-.49,wood)
        cube(w,.137,.44,0,.452,-.26,wood);cube(w,.07,1,0,h,0,wood)
      }
    }
  }else if(kind==='Water heaters'){
    let h=.47+Math.min(.36,Number(s.match(/(\d+)\s*(litre|ltr)/)?.[1]||15)*.006)
    if(test(/instant|square|cube/))cube(.382,h,.276,0,0,0,white,.074)
    else{disk(.194,h,0,0,0,white);disk(.195,.032,0,-h/2,0,onyx);disk(.194,.024,0,h/2,0,white)}
    for(let x of [-.076,.076])disk(.014,.085,x,-h/2-.047,0,chrome)
    disk(.059,.023,0,-.08,.192,onyx,PI/2);disk(.035,.031,0,-.08,.2,chrome,PI/2)
  }else if(kind==='Shower panels'||test(/shower pipe/)){
    cube(.195,1.37,.057,0,.75,0,finish,.025)
    cube(.195,.055,.52,0,1.425,.23,finish,.017)
    head(1.389,.349,.17)
    for(let y of [.28,.48,.81,1.02])disk(.041,.026,0,y,.041,chrome,PI/2)
    tube([[.079,.4,0],[.15,.09,.105],[.26,.034,.13],[.255,.88,.108]],.009,chrome)
    disk(.018,.263,.255,.91,.108,chrome)
  }else if(kind==='Bath fillers'){
    tube([[0,0,0],[0,.93,0],[0,1.1,.114],[0,1.08,.24],[0,.986,.267]],.024)
    disk(.083,.017,0,0,0);disk(.03,.117,.044,.787,0,finish,0,PI/2)
  }else if(test(/rail|rack|grab bar|holder|towel|handle/)){
    const w=dims[0]||.486
    for(let x of [-w/2,w/2]){disk(.033,.009,x,0,0,finish,PI/2);disk(.012,.074,x,0,.037,finish,PI/2)}
    disk(.011,w+.03,0,0,.074,finish,0,PI/2)
    if(test(/ring/))mesh(new T.TorusGeometry(.095,.009,15,80),finish,0,-.088,.071)
  }else if(test(/hand shower/)){
    disk(.016,.18,0,-.131,0);disk(.058,.032,0,0,0,finish,PI/2);disk(.052,.008,0,0,.018,onyx,PI/2)
  }else if(kind==='Faucets'&&!test(/valve|diverter|concealed|wall mount|exposed|mixer body/))tap()
  else if(kind==='Accessories'&&test(/soap|dispenser|tumbler/)){
    disk(.04,.15,0,0,0,ceramic);disk(.023,.038,0,.091,0);cube(.022,.011,.096,0,.113,.03)
  }else if(kind==='Flushing'&&test(/cistern/)){
    cube(.45,.54,.074,0,0,0,white,.031);disk(.055,.25,0,-.327,0)
    cube(.246,.151,.023,0,.088,.052,chrome)
  }else{
    const flush=kind==='Flushing',width=flush?.246:.195
    if(shape||flush||kind==='Thermostats'||test(/spout|wall mount/))cube(width,.152,.014,0,0,0)
    else disk(.08,.014,0,0,0,finish,PI/2)
    if(flush){for(let x of [-.044,.044])disk(x<0?.044:.029,.009,x,0,.011,finish,PI/2)}
    else{
      for(let x of (kind==='Thermostats'?[-.056,.056]:[0])){
        disk(.031,.06,x,0,.038,finish,PI/2)
        disk(.027,.004,x,0,.068,onyx,PI/2)
        disk(.032,.02,x,0,.079,finish,PI/2)
        cube(.019,.09,.009,x,-.025,.094)
      }
      if(test(/spout|wall mount/))tube([[-.072,0,.011],[-.072,0,.158],[-.072,-.032,.177]],.012)
    }
  }
  return centered(root)
}

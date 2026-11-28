import {randomUUID} from 'node:crypto';
import {products} from '../lib/catalog.js';
export function validate(body){
 const customer={}; for(const k of ['name','phone','pincode','address']){if(typeof body?.[k]!=='string'||!body[k].trim()||body[k].length>500)throw Error('Enter valid delivery details');customer[k]=body[k].trim()}
 if(!/^[0-9+ ()-]{10,16}$/.test(customer.phone)||!/^\d{6}$/.test(customer.pincode))throw Error('Invalid phone or pincode');
 const items=body.items;if(!items||typeof items!=='object'||Array.isArray(items)||!Object.keys(items).length||Object.keys(items).length>100)throw Error('Invalid cart');
 const lines=Object.entries(items).map(([id,quantity])=>{const p=products.find(p=>p.id===id);if(!p||!Number.isInteger(quantity)||quantity<1||quantity>99)throw Error('Invalid product or quantity');return {id,quantity,unit_price:p.p}});
 return {customer,items:lines,total:lines.reduce((s,l)=>s+l.quantity*l.unit_price,0)};
}
export default async function handler(req,res){
 if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
 let order;try{order=validate(typeof req.body==='string'?JSON.parse(req.body):req.body)}catch(e){return res.status(400).json({error:e.message})}
 const id='AC-'+randomUUID().slice(0,12).toUpperCase();const status='DEMO_CONFIRMED';
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(Boolean(url)!==Boolean(key))return res.status(503).json({error:'Database configuration incomplete'});
 if(url&&key){try{const r=await fetch(`${url.replace(/\/$/,'')}/rest/v1/orders`,{method:'POST',headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({id,status,...order})});if(!r.ok)throw Error('Database rejected order')}catch{return res.status(503).json({error:'Order storage unavailable. Please retry.'})}}
 return res.status(201).json({id,status,total:order.total,persisted:!!url});
}

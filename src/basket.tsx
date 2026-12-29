import { useState, useRef, useEffect, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import type { Product } from './product';

type Item = {sku: string; size: string; qty: number};
type Details = Record<string,{sizes?: {label: string; available: boolean; note?: string}[]}>;
type Products = Record<string,Product>;
const key = 'gs-local-basket-v1';
const listeners = new Set<()=>void>();
const subscribe = (fn:()=>void) => { listeners.add(fn); return () => {listeners.delete(fn)}; };
let items: Item[] = [];
let open: (sku?:string)=>void = ()=>{};
function save(next: Item[]) {
  items=next;
  try { localStorage.setItem(key,JSON.stringify(next)); } catch {}
  listeners.forEach(fn=>fn());
}
export function CartButton({product}: {product: Product}) {
  const count=useSyncExternalStore(subscribe,()=>items.filter(x=>x.sku===product.sku).reduce((sum,x)=>sum+x.qty,0));
  return <button type="button" className="card-cart" data-in-cart={count>0} aria-haspopup="dialog"
      aria-label={'Добавить в корзину: '+product.title} title="Добавить в корзину" onClick={()=>open(product.sku)}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 4h3l2.4 11h11l2-7H6M9 19a.85.85 0 1 1-1.7 0 .85.85 0 1 1 1.7 0M19 19a.85.85 0 1 1-1.7 0 .85.85 0 1 1 1.7 0"/>
    </svg>
    {count>0 && <span>{count}</span>}
  </button>
}
function Basket({products,details,priceFor}:{products:Products;details:Details;priceFor:(p:Product)=>string}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [sku,setSku]=useState('');
  const [size,setSize]=useState('');
  const rows=useSyncExternalStore(subscribe,()=>items);
  const product=products[sku];
  const sizes=details[sku]?.sizes||[];
  const count=rows.reduce((sum,r)=>sum+r.qty,0);
  useEffect(()=>{
    open=(id='')=>{
      setSku(id);
      const selected=new URLSearchParams(location.search).get('size');
      setSize(details[id]?.sizes?.find(s=>s.available&&s.label===selected)?.label||'');
      dialog.current?.showModal();
    };
    const links=document.querySelectorAll<HTMLAnchorElement>('a[href="https://goodsports.by/cart"]:not(#basket a)');
    function show(e: MouseEvent) {
      if(!items.length||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
      e.preventDefault();open();
    }
    links.forEach(a=>a.addEventListener('click',show));
    return ()=>links.forEach(a=>a.removeEventListener('click',show));
  },[details]);
  useEffect(()=>{
    document.querySelectorAll('.account [data-icon="cart"],.mobile-nav [data-icon="cart"]').forEach(el=>{
      if(count)el.setAttribute('data-count',String(count));else el.removeAttribute('data-count');
    });
  },[count]);
  function change(index:number,delta:number) {
    save(rows.map((item,i)=>i===index?{...item,qty:Math.min(99,item.qty+delta)}:item).filter(item=>item.qty>0));
  }
  function add(){
    if(!product || product.unavailable || (sizes.length&&!sizes.some(s=>s.available&&s.label===size)))return;
    const index=rows.findIndex(x=>x.sku===sku&&x.size===size);
    if(index>=0)change(index,1);
    else save([...rows,{sku,size,qty:1}]);
    setSku('');
  }
  return <dialog id="basket" ref={dialog} aria-labelledby="basket-title" onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close()}}>
    <div className="basket-inner">
      <div className="basket-head"><h2 id="basket-title">{product?'Добавить в корзину':'Корзина'}</h2>
      <button type="button" aria-label="Закрыть корзину" onClick={()=>dialog.current?.close()}>×</button></div>
      {product ? <>
        <div className="basket-item"><img src={product.image} alt="" /><div><strong>{product.title}</strong><p>{priceFor(product)}</p></div></div>
        {sizes.length ? <fieldset><legend>Выберите размер</legend>{sizes.map(s=>
          <button type="button" key={s.label} disabled={!s.available} aria-pressed={s.label===size} onClick={()=>setSize(s.label)}>{s.label}{s.note && <small className="size-note">{s.note}</small>}</button>)}</fieldset>
          : <p className="basket-note">Размер и наличие можно уточнить на странице товара в магазине.</p>}
        {sizes.length && !sizes.some(s=>s.available)
          ? <a className="basket-store" href={product.url}>Уточнить сроки в магазине</a>
          : <button type="button" className="basket-cta" disabled={!!sizes.length&&!size} onClick={add}>В корзину</button>}
      </> : <>
        {!rows.length && <p>В корзине пока пусто</p>}
        {rows.map((row,i)=>{
          const p=products[row.sku];
          return <div key={row.sku+'-'+row.size} className="basket-item">
            <img src={p.image} alt=""/><div><a href={'?product='+encodeURIComponent(row.sku)}><strong>{p.title}</strong></a>
              <p>{row.size && row.size+' · '}{priceFor(p)}</p>
              <div className="basket-qty"><button aria-label="Уменьшить количество" disabled={row.qty===1} onClick={()=>change(i,-1)}>−</button>
              <span>{row.qty}</span><button aria-label="Увеличить количество" disabled={p.unavailable||row.qty>=99} onClick={()=>change(i,1)}>+</button>
              <button onClick={()=>change(i,-row.qty)}>Удалить</button></div>
              <a className="basket-buy" href={p.url}>{p.unavailable ? 'Проверить наличие' : 'Купить на GoodSports.by'}</a>
            </div></div>
        })}
        <p className="basket-note">Подборка хранится в этом браузере. Для заказа добавьте товары в корзину магазина по ссылкам выше.</p>
        <button className="basket-cta" onClick={()=>dialog.current?.close()}>Продолжить покупки</button>
        <a className="basket-store" href="https://goodsports.by/cart">Корзина на GoodSports.by</a>
      </>}
    </div>
  </dialog>
}
export function mountBasket(products:Products, details:Details, priceFor:(p:Product)=>string) {
  try {
    const saved=JSON.parse(localStorage.getItem(key)||'[]');
    if(Array.isArray(saved))items=saved.filter(r=>r && Object.hasOwn(products,r.sku)&&typeof r.size==='string'&&Number.isInteger(r.qty)&&r.qty>0&&r.qty<=99);
  } catch {}
  const host=document.createElement('div');document.body.appendChild(host);
  createRoot(host).render(<Basket products={products} details={details} priceFor={priceFor}/>);
}

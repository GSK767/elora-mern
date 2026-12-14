import { useContext, useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api, money } from '../api.js';
import { CartCtx } from '../context.js';

function useStore(slug) {
  const [store, setStore] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('/store/' + slug).then(setStore).catch(e => setErr(e.message)); }, [slug]);
  return { store, err };
}

function Shell({ store, onCart, children }) {
  const { cart } = useContext(CartCtx);
  return (
    <div className="shop" style={{ '--brand': store.themeColor }}>
      <header className="top">
        <Link to={'/shop/' + store.slug} className="logo">{store.name}</Link>
        {onCart && <button className="btn" onClick={onCart}>Cart ({cart.reduce((a, i) => a + i.qty, 0)})</button>}
      </header>
      {children}
      <footer className="foot">{store.name}</footer>
    </div>
  );
}

export function Storefront() {
  const { slug } = useParams();
  const { cart, add, setQty, remove } = useContext(CartCtx);
  const { store, err } = useStore(slug);
  const [items, setItems] = useState([]);
  const [cats, setCats] = useState([]);
  const [flt, setFlt] = useState({ q: '', category: '', sort: '', max: '' });
  const [sizes, setSizes] = useState({});
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const qs = new URLSearchParams(Object.entries(flt).filter(([, v]) => v));
    api(`/shop/${slug}/products?${qs}`).then(d => {
      setItems(d);
      if (!flt.category && !flt.q && !flt.max) setCats([...new Set(d.map(p => p.category).filter(Boolean))]);
    }).catch(() => {});
  }, [slug, flt]);

  if (err) return <p className="center err">{err}</p>;
  if (!store) return <p className="center">Loading…</p>;
  const total = cart.reduce((a, i) => a + i.price * i.qty, 0);
  const set = k => e => setFlt({ ...flt, [k]: e.target.value });

  return (
    <Shell store={store} onCart={() => setOpen(true)}>
      <section className="banner" style={store.banner ? { backgroundImage: `url(${store.banner})` } : null}>
        <h1>{store.name}</h1><p>{store.tagline}</p>
      </section>
      <div className="filters">
        <input placeholder="Search clothing" value={flt.q} onChange={set('q')} />
        <select value={flt.category} onChange={set('category')}><option value="">All categories</option>{cats.map(c => <option key={c}>{c}</option>)}</select>
        <select value={flt.sort} onChange={set('sort')}><option value="">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option></select>
        <input type="number" min="0" placeholder="Max price" value={flt.max} onChange={set('max')} />
      </div>
      {items.length === 0 ? <p className="center">No products match. Try clearing the filters.</p> :
        <div className="products">{items.map(p => {
          const size = sizes[p._id] || p.sizes[0];
          return (
            <article className="product" key={p._id}>
              <div className="frame">
                <div className="img" style={{ backgroundImage: `url(${p.image})` }} />
                {p.stock < 1 && <span className="tag">Sold out</span>}
                {p.stock > 0 && p.stock <= 5 && <span className="tag">Only {p.stock} left</span>}
              </div>
              <h3>{p.name}</h3><p className="mute">{p.category}</p><b>{money(p.price)}</b>
              {p.sizes.length > 0 && <select value={size} onChange={e => setSizes({ ...sizes, [p._id]: e.target.value })}>{p.sizes.map(s => <option key={s}>{s}</option>)}</select>}
              <button className="btn" disabled={p.stock < 1} onClick={() => { add(p, size); setOpen(true); }}>{p.stock < 1 ? 'Sold out' : 'Add to cart'}</button>
            </article>
          );
        })}</div>}
      {open && <aside className="drawer">
        <div className="line"><h2 style={{ flex: 1 }}>Your cart</h2><button className="btn ghost" onClick={() => setOpen(false)}>Close</button></div>
        {cart.length === 0 ? <p className="mute">Your cart is empty. Add something you like.</p> : <>
          {cart.map(i => (
            <div className="line" key={i._id + i.size}>
              <div className="img" style={{ backgroundImage: `url(${i.image})` }} />
              <div style={{ flex: 1 }}><b>{i.name}</b><br /><small>Size {i.size || '-'} · {money(i.price)}</small>
                <div className="qty"><button onClick={() => setQty(i._id, i.size, i.qty - 1)}>−</button>{i.qty}<button onClick={() => setQty(i._id, i.size, i.qty + 1)}>+</button>
                  <span className="link" onClick={() => remove(i._id, i.size)}>Remove</span></div></div>
            </div>))}
          <h3>Total {money(total)}</h3>
          <Link className="btn" to={`/shop/${slug}/checkout`}>Checkout</Link>
        </>}
      </aside>}
    </Shell>
  );
}

const FIELDS = [['name', 'Full name'], ['phone', 'Phone number'], ['address', 'Street address'], ['city', 'City'], ['pincode', 'Pincode']];
export function Checkout() {
  const { slug } = useParams();
  const nav = useNavigate();
  const { cart, clear } = useContext(CartCtx);
  const { store } = useStore(slug);
  const [c, setC] = useState({ name: '', phone: '', address: '', city: '', pincode: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (!store) return <p className="center">Loading…</p>;
  const total = cart.reduce((a, i) => a + i.price * i.qty, 0);
  const submit = async e => {
    e.preventDefault(); setBusy(true);
    try {
      const o = await api(`/shop/${slug}/orders`, { method: 'POST', body: { customer: c, items: cart.map(i => ({ product: i._id, qty: i.qty, size: i.size })) } });
      clear(); nav(`/shop/${slug}/order/${o._id}`);
    } catch (x) { setErr(x.message); setBusy(false); }
  };
  return (
    <Shell store={store}>
      {cart.length === 0 ? <p className="center">Your cart is empty. <Link to={'/shop/' + slug}>Keep shopping</Link></p> :
        <div className="checkout">
          <form className="card" onSubmit={submit}>
            <h2>Delivery details</h2>
            {FIELDS.map(([k, l]) => <input key={k} required placeholder={l} value={c[k]} onChange={e => setC({ ...c, [k]: e.target.value })} />)}
            {err && <p className="err">{err}</p>}
            <button className="btn" disabled={busy}>{busy ? 'Placing order…' : `Place order · ${money(total)}`}</button>
          </form>
          <div className="card"><h2>Order summary</h2>
            {cart.map(i => <p key={i._id + i.size}>{i.name} ({i.size || '-'}) ×{i.qty} <b>{money(i.price * i.qty)}</b></p>)}
            <h3>Total {money(total)}</h3></div>
        </div>}
    </Shell>
  );
}

export function Confirmation() {
  const { slug, id } = useParams();
  const { store } = useStore(slug);
  const [o, setO] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('/confirmation/' + id).then(setO).catch(e => setErr(e.message)); }, [id]);
  if (err) return <p className="center err">{err}</p>;
  if (!store || !o) return <p className="center">Loading…</p>;
  return (
    <Shell store={store}>
      <div className="checkout" style={{ gridTemplateColumns: '1fr' }}>
        <div className="card">
          <h1>Thank you, {o.customer.name}. Your order is placed.</h1>
          <p>Order <b>#{o._id.slice(-6)}</b> · <span className="badge">{o.status}</span></p>
          {o.items.map((i, k) => <p key={k}>{i.name} ({i.size || '-'}) ×{i.qty} <b>{money(i.price * i.qty)}</b></p>)}
          <h3>Total {money(o.total)}</h3>
          <p className="mute">Delivering to {o.customer.address}, {o.customer.city} {o.customer.pincode}</p>
          <Link className="btn" to={'/shop/' + slug}>Continue shopping</Link>
        </div>
      </div>
    </Shell>
  );
}
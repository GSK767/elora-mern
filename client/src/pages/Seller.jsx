import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api, money } from '../api.js';

export function Login() {
  const nav = useNavigate();
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({});
  const [err, setErr] = useState('');
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const submit = async e => {
    e.preventDefault();
    try {
      const d = await api('/auth/' + mode, { method: 'POST', body: f });
      localStorage.setItem('elora_token', d.token);
      nav('/seller');
    } catch (x) { setErr(x.message); }
  };
  return (
    <div className="auth">
      <form className="card" onSubmit={submit}>
        <h2>{mode === 'login' ? 'Seller login' : 'Create your store'}</h2>
        {mode === 'register' && <>
          <input placeholder="Your name" required onChange={set('name')} />
          <input placeholder="Store name" required onChange={set('storeName')} />
        </>}
        <input type="email" placeholder="Email" required onChange={set('email')} />
        <input type="password" placeholder="Password (6+ characters)" required minLength={6} onChange={set('password')} />
        {err && <p className="err">{err}</p>}
        <button className="btn">{mode === 'login' ? 'Log in' : 'Create store'}</button>
        <p className="link" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setErr(''); }}>
          {mode === 'login' ? 'New here? Create a store' : 'Already have a store? Log in'}
        </p>
      </form>
    </div>
  );
}

export default function Seller() {
  const nav = useNavigate();
  const [tab, setTab] = useState('Analytics');
  const [store, setStore] = useState(null);
  const logout = () => { localStorage.removeItem('elora_token'); nav('/'); };
  useEffect(() => { api('/store/mine', { auth: true }).then(setStore).catch(logout); }, []);
  if (!store) return <p className="center">Loading…</p>;
  const tabs = { Analytics: <Analytics />, Products: <Products />, Orders: <Orders />, Store: <StoreTab store={store} onSave={setStore} /> };
  return (
    <div className="dash">
      <aside>
        <h2>{store.name}</h2>
        {Object.keys(tabs).map(t => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}
        <Link to={'/shop/' + store.slug} target="_blank">View storefront</Link>
        <button onClick={logout}>Log out</button>
      </aside>
      <main>{tabs[tab]}</main>
    </div>
  );
}

function Analytics() {
  const [d, setD] = useState(null);
  useEffect(() => { api('/analytics', { auth: true }).then(setD); }, []);
  if (!d) return <p>Loading…</p>;
  const days = Array.from({ length: 7 }, (_, i) => {
    const t = new Date(); t.setDate(t.getDate() - (6 - i));
    const key = t.toISOString().slice(0, 10);
    return { key, label: t.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), v: d.byDay[key] || 0 };
  });
  const max = Math.max(1, ...days.map(x => x.v));
  return (<>
    <h1>Sales and business analytics</h1>
    <div className="grid">
      {[['Revenue', money(d.revenue)], ['Orders', d.orders], ['Products', d.products], ['Low stock (5 or fewer)', d.lowStock]]
        .map(([k, v]) => <div className="card stat" key={k}><span>{k}</span><b>{v}</b></div>)}
    </div>
    <div className="grid two">
      <div className="card"><h3>Sales, last 7 days</h3>
        <div className="bars">
          {days.map(x => (
            <div className="bar" key={x.key}>
              <span className="bv">{x.v ? money(x.v) : ''}</span>
              <i style={{ height: (x.v / max * 100) + '%' }} />
              <small>{x.label}</small>
            </div>
          ))}
        </div>
      </div>
      <div className="card"><h3>Best sellers</h3>
        {d.topProducts.length ? d.topProducts.map(([n, q]) => <p key={n}>{n} <b>· {q} sold</b></p>) : <p className="mute">Sold items will show up here.</p>}
      </div>
    </div>
  </>);
}

const empty = { name: '', description: '', price: '', category: '', image: '', sizes: 'S,M,L,XL', stock: '' };
function Products() {
  const [list, setList] = useState([]);
  const [f, setF] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [err, setErr] = useState('');
  const load = () => api('/products', { auth: true }).then(setList);
  useEffect(() => { load(); }, []);
  const submit = async e => {
    e.preventDefault();
    const body = { ...f, price: +f.price, stock: +f.stock, sizes: String(f.sizes).split(',').map(s => s.trim()).filter(Boolean) };
    try {
      await api(editing ? '/products/' + editing : '/products', { method: editing ? 'PUT' : 'POST', body, auth: true });
      setF(empty); setEditing(null); setErr(''); load();
    } catch (x) { setErr(x.message); }
  };
  const edit = p => { setEditing(p._id); setF({ ...p, sizes: p.sizes.join(',') }); window.scrollTo(0, 0); };
  const del = async id => { if (confirm('Delete this product?')) { await api('/products/' + id, { method: 'DELETE', auth: true }); load(); } };
  const stock = async (p, n) => { await api('/products/' + p._id, { method: 'PUT', body: { stock: Math.max(0, n) }, auth: true }); load(); };
  const num = ['price', 'stock'];
  return (<>
    <h1>Products and inventory</h1>
    <form className="card form" onSubmit={submit}>
      {[['name', 'Name'], ['category', 'Category'], ['price', 'Price'], ['stock', 'Stock'], ['image', 'Image URL'], ['sizes', 'Sizes (comma separated)']].map(([k, l]) =>
        <label key={k}>{l}<input required={['name', 'price', 'stock'].includes(k)} type={num.includes(k) ? 'number' : 'text'} min="0"
          value={f[k] ?? ''} onChange={e => setF({ ...f, [k]: e.target.value })} /></label>)}
      <label style={{ gridColumn: '1/-1' }}>Description<textarea value={f.description || ''} onChange={e => setF({ ...f, description: e.target.value })} /></label>
      {err && <p className="err">{err}</p>}
      <div>
        <button className="btn">{editing ? 'Save changes' : 'Add product'}</button>{' '}
        {editing && <button type="button" className="btn ghost" onClick={() => { setEditing(null); setF(empty); }}>Cancel</button>}
      </div>
    </form>
    {list.length === 0 ? <p className="mute">No products yet. Add your first one above.</p> :
      <table>
        <thead><tr><th>Product</th><th>Price</th><th>Stock</th><th></th></tr></thead>
        <tbody>{list.map(p => <tr key={p._id}>
          <td>{p.name}<br /><small className="mute">{p.category} · {p.sizes.join('/')}</small></td>
          <td>{money(p.price)}</td>
          <td><div className="qty"><button onClick={() => stock(p, p.stock - 1)}>−</button><b>{p.stock}</b><button onClick={() => stock(p, p.stock + 1)}>+</button></div></td>
          <td><button className="btn ghost" onClick={() => edit(p)}>Edit</button> <button className="btn ghost" onClick={() => del(p._id)}>Delete</button></td>
        </tr>)}</tbody>
      </table>}
  </>);
}

const STATUS = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];
function Orders() {
  const [list, setList] = useState([]);
  const load = () => api('/orders', { auth: true }).then(setList);
  useEffect(() => { load(); }, []);
  const upd = async (id, status) => { await api(`/orders/${id}/status`, { method: 'PATCH', body: { status }, auth: true }); load(); };
  return (<>
    <h1>Incoming orders</h1>
    {list.length === 0 ? <p className="mute">No orders yet. Share your storefront link to get your first one.</p> :
      <table>
        <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
        <tbody>{list.map(o => <tr key={o._id}>
          <td>#{o._id.slice(-6)}<br /><small>{new Date(o.createdAt).toLocaleDateString()}</small></td>
          <td>{o.customer.name}<br /><small>{o.customer.phone}, {o.customer.address}, {o.customer.city} {o.customer.pincode}</small></td>
          <td>{o.items.map(i => `${i.name} (${i.size || '-'}) ×${i.qty}`).join(', ')}</td>
          <td>{money(o.total)}</td>
          <td><select value={o.status} onChange={e => upd(o._id, e.target.value)}>{STATUS.map(s => <option key={s}>{s}</option>)}</select></td>
        </tr>)}</tbody>
      </table>}
  </>);
}

function StoreTab({ store, onSave }) {
  const [f, setF] = useState(store);
  const [msg, setMsg] = useState('');
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const save = async e => { e.preventDefault(); onSave(await api('/store/mine', { method: 'PUT', body: f, auth: true })); setMsg('Store saved'); };
  return (<>
    <h1>Customize your store</h1>
    <form className="card form" onSubmit={save}>
      <label>Store name<input value={f.name} onChange={set('name')} required /></label>
      <label>Tagline<input value={f.tagline || ''} onChange={set('tagline')} /></label>
      <label>Banner image URL<input value={f.banner || ''} onChange={set('banner')} /></label>
      <label>Brand colour<input type="color" value={f.themeColor} onChange={set('themeColor')} /></label>
      <div><button className="btn">Save changes</button> {msg && <span>{msg}</span>}</div>
    </form>
    <p>Your customers can shop at <b>/shop/{store.slug}</b></p>
  </>);
}
import { useState } from 'react';
import { Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import { CartCtx } from './context.js';
import { getToken } from './api.js';
import Seller, { Login } from './pages/Seller.jsx';
import { Storefront, Checkout, Confirmation } from './pages/Shop.jsx';
import './App.css';

const pic = (id, w = 1000) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=85`;
const COLS = [
  ['01 / THE EDIT', 'Women', 'photo-1483985988355-763728e1935b'],
  ['02 / THE EDIT', 'Men', 'photo-1516257984-b1b4d707412e'],
  ['03 / THE FINISHING TOUCH', 'Accessories', 'photo-1490481651871-ab68de25d43d'],
];

function Home() {
  const [slug, setSlug] = useState('');
  const nav = useNavigate();
  const go = e => { e.preventDefault(); slug.trim() && nav('/shop/' + slug.trim()); };
  return (
    <div>
      <div className="announce">Considered fashion from independent boutiques</div>
      <header className="top">
        <a className="logo" href="#top">ÉLORA<span>.</span></a>
        <nav className="links"><a href="#collections">Collections</a><a href="#visit">Visit a store</a><a href="#story">Our story</a></nav>
        <Link className="nav-cta" to="/seller/login">Sell with us</Link>
      </header>

      <section className="hero" style={{ backgroundImage: `url(${pic('photo-1529139574466-a303027c1d8b', 2000)})` }}>
        <div className="hero-in">
          <p className="eyebrow">The new season</p>
          <h1>Quiet luxury.<br /><em>Lasting style.</em></h1>
          <p className="lead">Thoughtfully chosen pieces for a wardrobe that feels entirely your own.</p>
          <a className="btn light" href="#visit">Discover a store ↗</a>
        </div>
      </section>

      <section className="sec intro">
        <p className="eyebrow">A more considered wardrobe</p>
        <h2>Elegance lives in<br /><em>the details.</em></h2>
        <p>Modern silhouettes, beautiful textures and timeless pieces. Meet the essentials you'll reach for, season after season.</p>
      </section>

      <section className="sec" id="collections" style={{ paddingTop: 0 }}>
        <div className="head">
          <div><p className="eyebrow">Explore ÉLORA</p><h2>Find your <em>edit.</em></h2></div>
        </div>
        <div className="cgrid">
          {COLS.map(([n, t, id]) => (
            <a className="ccard" href="#visit" key={t}>
              <img src={pic(id)} alt={t} />
              <span className="clabel"><small>{n}</small><strong>{t}</strong><b>EXPLORE ↗</b></span>
            </a>
          ))}
        </div>
      </section>

      <section className="sec visit" id="visit">
        <p className="eyebrow">Step inside</p>
        <h2>Visit a <em>boutique.</em></h2>
        <p className="sub">Enter the store name from its link, for example k-botique-2bgn.</p>
        <form onSubmit={go}>
          <input placeholder="Store name" value={slug} onChange={e => setSlug(e.target.value)} />
          <button className="btn light">Enter store ↗</button>
        </form>
      </section>

      <section className="story" id="story">
        <div className="story-img" style={{ backgroundImage: `url(${pic('photo-1548126032-079a0fb0099d', 1400)})` }} />
        <div className="story-txt">
          <div>
            <p className="eyebrow">The ÉLORA philosophy</p>
            <h2>Style is not<br />about more.<br /><em>It's about meaning.</em></h2>
            <p>We believe in buying thoughtfully and wearing confidently. ÉLORA brings together considered designs, versatile forms and understated details, made to become part of your story.</p>
            <a className="btn" href="#visit">Find a store ↗</a>
          </div>
        </div>
      </section>

      <section className="sec sell">
        <p className="eyebrow">Own a boutique?</p>
        <h2>Open your <em>own store.</em></h2>
        <p>Add products, track stock and fulfil orders from one dashboard.</p>
        <Link className="btn" to="/seller/login">Open seller dashboard ↗</Link>
      </section>

      <footer className="sfoot">
        <div className="fgrid">
          <div><span className="fbrand">ÉLORA.</span><p style={{ marginTop: '.8rem' }}>The art of dressing, thoughtfully.</p></div>
          <div><h4>EXPLORE</h4><a href="#collections">Collections</a><a href="#visit">Visit a store</a><a href="#story">Our story</a></div>
          <div><h4>SELLERS</h4><Link to="/seller/login">Seller login</Link><Link to="/seller/login">Create a store</Link></div>
        </div>
        <div className="fbottom"><span>© 2026 ÉLORA STUDIO. ALL RIGHTS RESERVED.</span><span>MADE WITH INTENTION.</span></div>
      </footer>
    </div>
  );
}

export default function App() {
  const [cart, setCart] = useState([]);
  const same = (x, id, size) => x._id === id && x.size === size;
  const add = (p, size) => setCart(c => {
    const i = c.findIndex(x => same(x, p._id, size));
    if (i > -1) { const n = [...c]; n[i] = { ...n[i], qty: Math.min(n[i].qty + 1, p.stock) }; return n; }
    return [...c, { _id: p._id, name: p.name, price: p.price, image: p.image, stock: p.stock, size, qty: 1 }];
  });
  const setQty = (id, size, qty) => setCart(c => c.map(x => same(x, id, size) ? { ...x, qty: Math.max(1, Math.min(qty, x.stock)) } : x));
  const remove = (id, size) => setCart(c => c.filter(x => !same(x, id, size)));
  const clear = () => setCart([]);

  return (
    <CartCtx.Provider value={{ cart, add, setQty, remove, clear }}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/seller/login" element={<Login />} />
        <Route path="/seller" element={getToken() ? <Seller /> : <Navigate to="/seller/login" />} />
        <Route path="/shop/:slug" element={<Storefront />} />
        <Route path="/shop/:slug/checkout" element={<Checkout />} />
        <Route path="/shop/:slug/order/:id" element={<Confirmation />} />
        <Route path="*" element={<p className="center">Page not found. <Link to="/">Go home</Link></p>} />
      </Routes>
    </CartCtx.Provider>
  );
}
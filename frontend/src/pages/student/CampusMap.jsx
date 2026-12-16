import { Bus, MapPin, Clock, ArrowRight } from 'lucide-react';

const shuttleRoutes = [
  { route: 'Route A', stops: ['Main Gate','Block A','Library','Cafeteria','Sports Complex','Main Gate'], next: '6 min', color: '#4338ca' },
  { route: 'Route B', stops: ['East Gate','Block C','Innovation Hub','Block D','East Gate'],            next: '14 min', color: '#0ea5e9' },
  { route: 'Route C', stops: ['West Gate','Engineering','Block B','Cafeteria','West Gate'],              next: 'Suspended', color: '#dc2626' },
];

export default function CampusMap() {
  return (
    <div className="stack">
      <header>
        <h1>Campus Map & Transport</h1>
        <p className="muted">Interactive campus map and real-time shuttle tracking.</p>
      </header>

      <div className="grid grid--2" style={{ alignItems: 'start' }}>
        {/* Google Maps Embed */}
        <section className="card" aria-labelledby="map-title" style={{ padding:0, overflow:'hidden' }}>
          <div style={{ padding:'16px 20px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', gap:8 }}>
            <MapPin size={16} style={{ color:'var(--primary)' }} />
            <h2 id="map-title" style={{ margin:0 }}>Chitkara University, Rajpura</h2>
          </div>
          <div style={{ position:'relative', width:'100%', paddingBottom:'56.25%' }}>
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3437.175135209828!2d76.65720287557176!3d30.516086474689534!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x390fc32344a6e2d7%3A0x81b346dee91799ca!2sChitkara%20University!5e0!3m2!1sen!2sin!4v1797407817267!5m2!1sen!2sin"
              title="Chitkara University Campus Map"
              style={{ position:'absolute', top:0, left:0, width:'100%', height:'100%', border:0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
          <div style={{ padding:'12px 20px', borderTop:'1px solid var(--border)', display:'flex', alignItems:'center', gap:6 }}>
            <MapPin size={13} style={{ color:'var(--muted)', flexShrink:0 }} />
            <span className="muted small">Chitkara University, Rajpura – Patiala Highway, Punjab 140401</span>
            <a
              href="https://maps.google.com/?q=Chitkara+University+Rajpura"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--ghost btn--sm"
              style={{ marginLeft:'auto', flexShrink:0 }}
            >
              Open in Maps <ArrowRight size={12} />
            </a>
          </div>
        </section>

        {/* Shuttle routes */}
        <section aria-labelledby="shuttle-title">
          <div className="section-header">
            <h2 id="shuttle-title">Shuttle Routes</h2>
            <span className="badge badge--live" style={{ display:'flex', alignItems:'center', gap:4 }}>
              <Bus size={11} /> Live tracking
            </span>
          </div>
          <div style={{ display:'grid', gap:12 }}>
            {shuttleRoutes.map(r => (
              <div key={r.route} className="card" style={{ padding:16, borderLeft: `4px solid ${r.color}` }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
                  <h3 style={{ margin:0, color: r.color }}>{r.route}</h3>
                  <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                    <Clock size={13} style={{ color: r.next==='Suspended'?'var(--danger)':'var(--ok)' }} />
                    <span style={{ fontSize:'.82rem', fontWeight:600, color: r.next==='Suspended'?'var(--danger)':'var(--ok)' }}>
                      {r.next === 'Suspended' ? 'Suspended' : `Arrives in ${r.next}`}
                    </span>
                  </div>
                </div>
                <div style={{ display:'flex', alignItems:'center', flexWrap:'wrap', gap:4 }}>
                  {r.stops.map((s, i) => (
                    <span key={i} style={{ display:'flex', alignItems:'center', gap:4 }}>
                      <span style={{ fontSize:'.75rem', background:`${r.color}14`, color: r.color, padding:'2px 8px', borderRadius:99 }}>{s}</span>
                      {i < r.stops.length - 1 && <ArrowRight size={10} style={{ color:'var(--muted)' }} />}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="card" style={{ marginTop:12, background:'var(--grad-brand)', border:0, color:'#fff', padding:20 }}>
            <div style={{ display:'flex', gap:12, alignItems:'center' }}>
              <div style={{ width:40, height:40, borderRadius:12, background:'rgba(255,255,255,.15)', display:'grid', placeItems:'center' }}>
                <Bus size={20} color="#fff" />
              </div>
              <div>
                <p style={{ margin:0, fontWeight:700 }}>Next arrival at your stop</p>
                <p style={{ margin:'2px 0 0', color:'#c7cbf0', fontSize:'.88rem' }}>Route A · Main Gate</p>
              </div>
              <div style={{ marginLeft:'auto', textAlign:'right' }}>
                <p style={{ margin:0, fontSize:'1.6rem', fontWeight:800 }}>6 min</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

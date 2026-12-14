import React, { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || (import.meta.env.DEV ? 'http://localhost:3001' : '');

const initialOrganisms = [
  { id: 'human-01', kind: 'human', label: 'HUMAN', x: 13, zone: 'top', variant: 0 },
  { id: 'mosquito-01', kind: 'mosquito', label: 'MOSQUITO', x: 73, zone: 'top' },
  { id: 'human-02', kind: 'human', label: 'HUMAN', x: 79, zone: 'bottom', variant: 1 },
  { id: 'mosquito-02', kind: 'mosquito', label: 'MOSQUITO', x: 25, zone: 'bottom' }
];

function Organism({ item, onSlap }) {
  const image = item.kind === 'human'
    ? (item.variant ? 'walker-woman.png' : 'walker-man.png')
    : 'mosquito.png';

  return (
    <button
      className={`organism ${item.kind} ${item.zone}`}
      style={{ left: `${item.x}%` }}
      onClick={() => onSlap(item)}
      aria-label={`Click to slap ${item.label.toLowerCase()}`}
      title="Click to interact"
    >
      <img src={`${import.meta.env.BASE_URL}assets/${image}`} alt="" draggable="false" />
      <span className="scan-box">
        <b>SPECIES: {item.label}</b>
        <em>IMPORTANCE: 01%</em>
        <i>TRACKING / UNSTABLE</i>
      </span>
    </button>
  );
}

function Growth({ item }) {
  const stages = {
    blood: ['blood.png', 'LIFE ENDED'],
    acorn: ['acorn.png', 'RETURNING TO EARTH'],
    tree: ['sapling.png', 'NEW GROWTH']
  };
  const [image, label] = stages[item.stage] || stages.blood;

  return (
    <div className={`growth ${item.stage} ${item.zone}`} style={{ left: `${item.x}%` }}>
      <img src={`${import.meta.env.BASE_URL}assets/${image}`} alt="" />
      <span>{label}</span>
    </div>
  );
}

function App() {
  const [organisms, setOrganisms] = useState(initialOrganisms);
  const [growth, setGrowth] = useState([]);
  const [online, setOnline] = useState(1);
  const [connected, setConnected] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const videoRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!SERVER_URL) return;
    const socket = io(SERVER_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('world-state', (state) => {
      setGrowth(state.growth || []);
      setOnline(state.online || 1);
    });
    socket.on('online-count', setOnline);
    socket.on('life-ended', (event) => {
      setOrganisms((old) => old.filter((item) => item.id !== event.organismId));
      setGrowth((old) => old.some((item) => item.id === event.id) ? old : [...old, event]);
    });
    socket.on('growth-stage', ({ id, stage }) => {
      setGrowth((old) => old.map((item) => item.id === id ? { ...item, stage } : item));
    });

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('world-state');
      socket.off('online-count');
      socket.off('life-ended');
      socket.off('growth-stage');
      socket.disconnect();
    };
  }, []);

  function slap(item) {
    const zone = item.zone;
    const record = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      organismId: item.id,
      kind: item.kind,
      x: item.x,
      zone,
      stage: 'blood'
    };

    setOrganisms((old) => old.filter((organism) => organism.id !== item.id));
    setGrowth((old) => [...old, record]);

    if (socketRef.current?.connected) {
      socketRef.current.emit('slap', record);
    } else {
      window.setTimeout(() => setGrowth((old) => old.map((g) => g.id === record.id ? { ...g, stage: 'acorn' } : g)), 1400);
      window.setTimeout(() => setGrowth((old) => old.map((g) => g.id === record.id ? { ...g, stage: 'tree' } : g)), 11400);
    }
  }

  function toggleSound() {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setSoundOn(!video.muted);
    if (video.paused) video.play().catch(() => {});
  }

  return (
    <main className="page">
      <header className="topline">
        <span>FIELD OBSERVATION / 04</span>
        <span className="signal">{connected ? '● SIGNAL CONNECTED' : '○ LOCAL OBSERVATION'}</span>
        <span>OBSERVERS ONLINE: {online}</span>
      </header>

      <section className={`ecosystem ${expanded ? 'expanded' : ''}`}>
        <div className="life-band top-band">
          {organisms.filter((item) => item.zone === 'top').map((item) =>
            <Organism key={item.id} item={item} onSlap={slap} />
          )}
          {growth.filter((item) => item.zone === 'top').map((item) =>
            <Growth key={item.id} item={item} />
          )}
        </div>

        <section className="observation">
          <video
            ref={videoRef}
            className="film"
            src={`${import.meta.env.BASE_URL}film.mp4`}
            autoPlay
            muted
            loop
            playsInline
          />
          <div className="video-wash" />
          <div className="scanlines" />
          <div className="camera-label">CAM 04 / UNKNOWN HABITAT</div>
          <div className="record-label">REC <b>●</b></div>
          <div className="coordinates">LAT 64.120 · LONG 18.420<br />SIGNAL: UNSTABLE</div>
          <div className="field-counter">NEW GROWTH: {growth.filter((item) => item.stage === 'tree').length.toString().padStart(2, '0')}</div>
          <button className="expand-button" onClick={() => setExpanded(!expanded)}>
            {expanded ? 'CLOSE ×' : 'EXPAND ↗'}
          </button>
          <button className="sound-button" onClick={toggleSound}>
            {soundOn ? 'SOUND ON ◗' : 'SOUND OFF ◖'}
          </button>
        </section>

        <div className="life-band bottom-band">
          {organisms.filter((item) => item.zone === 'bottom').map((item) =>
            <Organism key={item.id} item={item} onSlap={slap} />
          )}
          {growth.filter((item) => item.zone === 'bottom').map((item) =>
            <Growth key={item.id} item={item} />
          )}
        </div>
      </section>

      <section className="poem">
        <div>A flutter of wings.</div>
        <div>A slap of a hand.</div>
        <div>A life falls.</div>
      </section>

      <footer className="bottomline">
        <span>THE EARTH CONTINUES TO GROW</span>
        <span>ECOSYSTEM STATUS: ACTIVE</span>
      </footer>
      <div className="hint">CLICK A MOVING FORM · LEAVE SOMETHING GROWING</div>
    </main>
  );
}

export default App;

import React, { Suspense, useCallback, useRef, useState } from 'react';
import City from './components/City.jsx';
import { TourOverlay } from './components/TourRider.jsx';
import { portfolio as p } from './data/portfolio.js';
import { ArrowUpRight, Award, BadgeCheck, Bike, BriefcaseBusiness, Code2, ExternalLink, GraduationCap, Handshake, Languages, Mail, MapPin, Menu, MousePointer2, Rotate3D, Sparkles, X } from 'lucide-react';

const sections = [
  {id:'about', label:'About me', icon:Sparkles},
  {id:'education', label:'Academic qualifications', icon:GraduationCap},
  {id:'experience', label:'Internship experience', icon:BriefcaseBusiness},
  {id:'projects', label:'Projects', icon:Code2},
  {id:'certifications', label:'Certifications', icon:BadgeCheck},
  {id:'skills', label:'Technical skills', icon:Code2},
  {id:'softSkills', label:'Soft skills', icon:Handshake},
  {id:'achievements', label:'Achievements', icon:Award},
  {id:'languages', label:'Languages', icon:Languages},
  {id:'contact', label:'Contact', icon:Mail}
];

function Panel({section,onClose}) {
  if(!section) return null;
  const title = sections.find(s=>s.id===section)?.label || 'Welcome';
  return <div className="panel-backdrop" onClick={onClose}>
    <section className="info-panel" onClick={e=>e.stopPropagation()}>
      <div className="panel-top"><div><span className="eyebrow">MOUBONI GHOSH / PORTFOLIO</span><h2>{title}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close panel"><X size={20}/></button></div>
      <div className="panel-content">
        {section==='home' && <><p className="lead">Welcome to my little corner of the digital world.</p><p>Explore the miniature city by dragging to rotate, scrolling to zoom, and selecting the glowing buildings.</p></>}
        {section==='about' && <><p className="lead">Aspiring Software Developer · Kolkata, India</p><p>{p.objective}</p><div className="mini-stats"><div><b>8.0</b><span>BCA CGPA</span></div><div><b>3</b><span>Languages</span></div><div><b>2</b><span>Featured projects</span></div></div></>}
        {section==='experience' && p.experience.map((x,i)=><article className="timeline-card" key={x.company}><div className="timeline-dot"/><span className="eyebrow">{x.period}</span><h3>{x.role}</h3><b>{x.company}</b><p>{x.detail}</p></article>)}
        {section==='projects' && p.projects.map((x,i)=><article className="project-card" key={x.name}><span className="eyebrow">FEATURED PROJECT / 0{i+1}</span><h3>{x.name}</h3><h4>{x.subtitle}</h4><p>{x.description}</p><div className="tag-row">{x.tech.split(' · ').map(t=><span className="tag" key={t}>{t}</span>)}</div><ul>{x.points.map(point=><li key={point}>{point}</li>)}</ul></article>)}
        {section==='skills' && Object.entries(p.skills).map(([group,items])=><div className="skill-group" key={group}><h3>{group}</h3><div className="tag-row">{items.map(x=><span className="tag" key={x}>{x}</span>)}</div></div>)}
        {section==='education' && <div className="timeline-card"><span className="eyebrow">ACADEMIC QUALIFICATIONS</span>{p.education.map(x=><div className="education-item" key={x.title}><div><h3>{x.title}</h3><p>{x.place}</p></div><div className="edu-result"><b>{x.result}</b><span>{x.year}</span></div></div>)}</div>}
        {section==='certifications' && <div className="skill-group"><span className="eyebrow">CERTIFICATIONS & TRAINING</span><ul className="cert-list">{p.certifications.map(x=><li key={x}>{x}</li>)}</ul></div>}
        {section==='softSkills' && <div className="skill-group"><span className="eyebrow">SOFT SKILLS</span><p className="lead">This section is ready for the soft-skill details from Mouboni’s CV.</p><p>The current portfolio data does not include those entries, so none have been invented.</p></div>}
        {section==='achievements' && <div className="skill-group"><span className="eyebrow">ACHIEVEMENTS</span><ul>{p.achievements.map(x=><li key={x}>{x}</li>)}</ul></div>}
        {section==='languages' && <div className="skill-group"><span className="eyebrow">LANGUAGES</span><div className="tag-row">{p.languages.map(x=><span className="tag" key={x}>{x}</span>)}</div></div>}
        {section==='contact' && <><p className="lead">Have an opportunity or an idea to discuss?</p><p>Reach out using the contact details below.</p><a className="contact-link" href={`mailto:${p.email}`}><Mail size={17}/>{p.email}<ExternalLink size={14}/></a><a className="contact-link" href={`tel:${p.phone.replaceAll(' ','')}`}>{p.phone}</a><p className="small-note">LinkedIn and GitHub profile URLs were not supplied in the CV, so no placeholder links are published.</p></>}
      </div>
      <div className="panel-footer"><span><MapPin size={13}/> {p.location}</span><span>BUILT WITH CURIOSITY ✦</span></div>
    </section>
  </div>;
}

export default function App(){
  const [active,setActive]=useState(null);
  const [menuOpen,setMenuOpen]=useState(false);
  const [buildingsLit,setBuildingsLit]=useState(true);
  const [tourMode,setTourMode]=useState(false);
  const tourInput=useRef({joystick:{x:0,y:0}});
  const open=(id)=>{setActive(id);setMenuOpen(false);};
  const startTour=()=>{setActive(null);setMenuOpen(false);setTourMode(true);};
  const exitTour=useCallback(()=>setTourMode(false),[]);
  return <main className={`app-shell ${tourMode?'tour-active':''}`}>
    <div className="scene-wrap" id="city"><Suspense fallback={<div className="loading">Building the city<span>✦</span></div>}><City onSelect={open} buildingsLit={buildingsLit} tourMode={tourMode} onExit={exitTour} tourInput={tourInput}/></Suspense></div>
    {tourMode && <TourOverlay onExit={exitTour} input={tourInput}/>}
    <header className="topbar">
      <a className="brand" href="#top" onClick={e=>{e.preventDefault();setActive(null);setTourMode(false)}}><span className="brand-mark">M</span><span>MOUBONI<span className="brand-light">.GHOSH</span></span></a>
      <nav className="desktop-nav">{sections.map(s=><button key={s.id} onClick={()=>open(s.id)}>{s.label}</button>)}</nav>
      <div className="top-actions"><button className={`building-toggle ${buildingsLit?'is-on':''}`} onClick={()=>setBuildingsLit(v=>!v)} aria-pressed={buildingsLit} title="Toggle building lights only"><span className="toggle-indicator"/>{buildingsLit?'BUILDINGS ON':'BUILDINGS OFF'}</button><button className="menu-toggle" onClick={()=>setMenuOpen(!menuOpen)} aria-label="Toggle menu">{menuOpen?<X/>:<Menu/>}</button></div>
    </header>
    {menuOpen && <nav className="mobile-menu">{sections.map(s=><button key={s.id} onClick={()=>open(s.id)}>{s.label}<ArrowUpRight size={15}/></button>)}</nav>}
    <section className="hero-copy">
      <div className="hero-kicker"><span className="live-dot"/> INTERACTIVE 3D PORTFOLIO <span className="kicker-line"/></div>
      <h1>Mouboni<br/><em>Ghosh.</em></h1>
      <p className="hero-role">{p.role}</p>
      <p className="hero-description">{p.tagline}</p>
      <button className="explore-button" onClick={startTour}>Have a tour <Bike size={17}/></button>
    </section>
    <aside className="scene-hint"><Rotate3D size={16}/><span>DRAG TO ROTATE</span><i/> <span>SCROLL TO ZOOM</span></aside>
    <div className="city-label city-label-left"><span>01 / THE CITY</span><b>Ideas take shape here.</b></div>
    <div className="city-label city-label-right"><span>LOCATION</span><b>KOLKATA · INDIA</b></div>
    <footer className="bottom-bar"><span>© {new Date().getFullYear()} MOUBONI GHOSH</span><span className="footer-center">A SMALL WORLD OF BIG IDEAS</span><button onClick={()=>open('contact')}>LET'S CONNECT <ArrowUpRight size={14}/></button></footer>
    <Panel section={active} onClose={()=>setActive(null)}/>
    <div className="mobile-hint"><MousePointer2 size={14}/> Drag the city to explore · Tap a glowing building</div>
  </main>;
}

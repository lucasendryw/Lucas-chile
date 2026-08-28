import { useEffect, useMemo, useState } from "react";

const hero = "/manus-storage/santiago-andes-hero_95dc245e.jpg";
const portillo = "/manus-storage/portillo-snow_2d965d2b.jpg";
const cajon = "https://res.cloudinary.com/plktnmbg/image/upload/v1787720074/f730c4ee-f7b4-47e9-98c5-f76e82f3eb51.png";
const sunset = "https://res.cloudinary.com/plktnmbg/image/upload/v1787720125/e379d0f1-3313-4812-be91-3de061879aac.png";
const alyan = "/manus-storage/alyan-vineyard_72aadddb.jpg";
const amorPasta = "https://res.cloudinary.com/plktnmbg/image/upload/v1787720207/80663124-8148-4b8a-a38d-0af0289a2151.png";
const iconHotel = "https://res.cloudinary.com/plktnmbg/image/upload/v1787720493/ac195c2f-142c-491e-9da1-efc47c282ff0.png";
const mark = "/manus-storage/atlas-sun-mark_a99cd535.png";

const days = [
  { id: 1, date: "Qui 03/09", title: "Chegada em Santiago", route: "BEL 05h05 → GRU → SCL 18h15", tone: "sand", activities: [
    ["05h05", "Embarque em Belém", "BEL → GRU. Chegada em Guarulhos às 08h45.", "flight"],
    ["08h45", "Conexão em Guarulhos", "~6h de conexão. Aproveitar para comer, descansar e checar últimos detalhes da viagem.", "coffee"],
    ["14h55", "Embarque para Santiago", "GRU → SCL. Chegada às 18h15.", "flight"],
    ["~19h30", "Check-in no Icon Hotel", "Alonso de Cordova 6050, Piso 23, Las Condes. Descanso, organizar malas.", "hotel", ["Uber do aeroporto"]],
    ["~21h", "Jantar leve", "Opção próximo ao hotel em Las Condes. Dormir cedo — amanhã tem city tour pesado.", "food"]
  ]},
  { id: 2, date: "Sex 04/09", title: "City Tour + Logística", route: "Centro → Providencia/Bellavista → Las Condes", tone: "mint", activities: [
    ["08h00", "Café da manhã no hotel", "Sair cedo para aproveitar o centro antes de lotar.", "coffee"],
    ["09h00", "Rua Agustinas — câmbio", "Trocar reais por pesos chilenos nas casas de câmbio. Taxas geralmente melhores que no aeroporto.", "money", ["Metrô → Estação Baquedano ou Santa Lucía"]],
    ["10h00", "Cerro Santa Lucía + Feirinha", "Subir o cerro a pé (entrada grátis). Feirinha na base para comprar lembranças.", "walk", ["A pé desde o câmbio"]],
    ["11h00", "Mercado Central de Santiago", "Passagem rápida para conhecer a arquitetura e o movimento. Perto do metrô.", "market", ["Metrô → Estação Cal y Canto"]],
    ["12h00", "Paseo La Villa", "Espaço cultural com lojas e gastronomia. Almoço por aqui.", "food", ["Metrô → Estação Tobalaba ou Pedro de Valdivia"]],
    ["14h00", "Bellavista — Aluguel De Neve + Castro", "Aluguel De Neve (Constitución 6, Providencia) — roupa de neve para o Cajón del Maipo. Supermercado Comercial Castro logo na sequência para comprar lanchinhos dos passeios de neve.", "shopping", ["Metrô → Estação Baquedano + caminhada", "Confirmar disponibilidade da roupa"]],
    ["16h00", "Bellavista — explorar o bairro", "Grafites, galerias, café. Bairro tranquilo durante o dia.", "walk", ["A pé"]],
    ["17h30", "Las Condes — compras finais", "Supermercado Diez (vinho) · La Mundial (chocolate) · Falabella ou Ripley no Shopping Alto Las Condes para roupas de frio (preços acessíveis, ampla variedade).", "shopping", ["Metrô → Estação Escuela Militar"]],
    ["20h00", "Jantar e descanso", "Dormir cedo — amanhã saída às 05h00.", "food"]
  ]},
  { id: 3, date: "Sáb 05/09", title: "Cajón del Maipo (moto)", route: "05h00 às ~18h · Transfer incluso", tone: "rose", activities: [
    ["04h30", "Acordar e preparar", "Separar lanches comprados no Castro (Dia 2). Vestir a roupa de neve alugada.", "sunrise"],
    ["05h00", "Saída do hotel", "Transfer busca no hotel. Café da manhã incluso no passeio.", "bus", ["Transfer incluso"]],
    ["05h00–18h", "Cajón del Maipo — passeio de moto", "Dia completo: café da manhã, piquenique, moto/quadriciclo, piscinas aquecidas Lodge El Morado, casa de chocolates. Percurso de ~3–4h de moto.", "mountain", ["Transfer incluso"]],
    ["~18h", "Retorno ao hotel + devolução da roupa", "Devolver a roupa de neve na Aluguel De Neve (Constitución 6, Providencia) — aberta 24h, sem pressa. Depois Uber para o hotel.", "return", ["Uber da loja ao hotel", "Devolver roupa de neve hoje"]],
    ["~20h", "Jantar leve e descanso", "Dia físico. Comer algo simples perto do hotel. Amanhã saída às 05h30.", "food"]
  ]},
  { id: 4, date: "Dom 06/09", title: "Portillo + Laguna del Inca", route: "05h30 às ~19h · Transfer incluso", tone: "lavender", activities: [
    ["05h00", "Acordar e preparar", "Separar lanches para o dia. Agasalhar bem.", "sunrise"],
    ["05h30", "Saída para Portillo", "Transfer busca no hotel. ~2h de trajeto até Portillo (2.880m de altitude). Atenção: altitude pode causar mal-estar — hidratação é essencial.", "bus", ["Transfer incluso"]],
    ["05h30–19h", "Portillo + Laguna del Inca", "Paisagem da Laguna del Inca (água turquesa cercada de neve). Ski ou passeio livre na neve. Almoço no local.", "snow", ["Sem roupa de neve (não necessário para Portillo)"]],
    ["~19h", "Retorno ao hotel", "Jantar leve e descanso. Amanhã saída às 05h30 novamente.", "return"]
  ]},
  { id: 5, date: "Seg 07/09", title: "Sunset Infinitum 3K", route: "05h30 às ~21h30/22h · Transfer incluso", tone: "gold", activities: [
    ["05h00", "Acordar e preparar", "Agasalhar bem. Levar lanches do Castro para o dia todo em altitude.", "sunrise"],
    ["05h30", "Saída para El Montañés", "Transfer busca no hotel. Destino: El Montañés, Valle Nevado (3.000m de altitude).", "bus", ["Transfer incluso"]],
    ["05h30–16h", "Tarde na neve", "Dia livre na neve antes do evento começar. Passeios, trilhas ou descanso em altitude.", "snow", ["Sem roupa de neve necessária"]],
    ["16h00", "Sunset Infinitum 3K — DJ a partir das 16h", "Festa com DJ a 3.000m de altitude com vista para os Andes. Um dos passeios mais únicos da viagem.", "sunset"],
    ["~21h30", "Retorno ao hotel", "Chegada ~22h. Descanso — amanhã é dia mais tranquilo.", "return"]
  ]},
  { id: 6, date: "Ter 08/09", title: "Cerros + Vinícola Alyan", route: "Manhã livre · Alyan 17h–21h", tone: "mint", activities: [
    ["09h00", "Café da manhã tranquilo", "Aproveitar para descansar dos últimos três dias pesados.", "coffee"],
    ["10h00", "Cerro San Cristóbal — funicular", "Subir de funicular até o topo (460m de altitude). Vista panorâmica de Santiago. Estátua da Virgem no topo. ~2h de passeio.", "mountain", ["Metrô → Estação Baquedano + caminhada", "Ingresso funicular ~R$25/pessoa"]],
    ["12h30", "Almoço em Bellavista", "Bairro animado aos pés do San Cristóbal. Boa variedade de restaurantes.", "food", ["A pé descendo do cerro"]],
    ["14h00", "Parque Araucano (opcional)", "Parque grande e bonito em Las Condes, perto do hotel. Bom para relaxar antes da Vinícola.", "park", ["Metrô → Estação Manquehue"]],
    ["14h00", "Sky Costanera (opcional — mesmo período)", "Se o grupo preferir, trocar o Parque Araucano pelo Sky Costanera (Providencia). Vista 360° de Santiago do edifício mais alto da América do Sul.", "city", ["Metrô → Estação Tobalaba", "Ingresso ~R$170/pessoa"]],
    ["15h30", "Retorno ao hotel — se preparar", "Descansar e se arrumar para a Vinícola.", "hotel", ["Uber ou Metrô de volta"]],
    ["17h00", "Vinícola Alyan — início", "Transfer busca no hotel. Degustação de 6 taças, snacks harmonizados, jantar informal, tour guiado bilíngue. Proibido menores de 18 anos.", "wine", ["Transfer incluso · ~R$600/pessoa à vista", "Sem reembolso ou alteração"]],
    ["~21h", "Retorno ao hotel", "Transfer incluso. Noite tranquila.", "return"]
  ]},
  { id: 7, date: "Qua 09/09", title: "Shopping + Amor y Pasta", route: "Manhã livre · Amor y Pasta 18h–22h", tone: "peach", activities: [
    ["09h00", "Café da manhã + arrumar bagagem", "Último dia completo. Separar o que vai na mala.", "coffee"],
    ["10h30", "Shopping MUT", "Mall de design em Vitacura. Lojas de marcas nacionais e internacionais, gastronomia. Almoço no mall.", "shopping", ["Metrô → Estação Escuela Militar + Uber curto"]],
    ["14h00", "Templo Bahá'í (opcional)", "Um dos poucos templos Bahá'í do mundo. Arquitetura linda e jardins impecáveis. Entrada gratuita. ~30min de Uber do MUT.", "temple", ["Uber recomendado"]],
    ["15h30", "Retorno ao hotel — finalizar malas", "Amanhã check-out cedo. Deixar tudo organizado.", "hotel"] ,
    ["18h00", "Amor y Pasta — jantar de despedida", "Restaurante italiano famoso em Santiago. Ambiente especial para fechar a viagem.", "food", ["Uber recomendado (noite)", "~R$500/pessoa"]],
    ["~22h", "Retorno ao hotel", "Última noite em Santiago. Dormir cedo — voo às 12h45 amanhã.", "return"]
  ]},
  { id: 8, date: "Qui 10/09", title: "Volta para Belém", route: "SCL 12h45 → GRU → BEL 00h15", tone: "sand", activities: [
    ["08h00", "Café da manhã + check-out", "Últimas compras rápidas se necessário. Check-out no hotel.", "coffee"],
    ["09h30", "Saída para o aeroporto", "~35–40min do hotel até o Aeroporto Internacional Arturo Merino Benítez. Sair com folga para despachar bagagem com neve, vinhos e chocolates.", "uber", ["Uber ao aeroporto"]],
    ["12h45", "Embarque SCL → GRU", "Chegada em Guarulhos às 16h40.", "flight"],
    ["20h35", "Embarque GRU → BEL", "Chegada em Belém às 00h15 do dia 11/09.", "flight"]
  ]}
];

const iconMap: Record<string, string> = { flight: "ti-plane", coffee: "ti-coffee", hotel: "ti-building", food: "ti-tools-kitchen-2", money: "ti-currency-real", walk: "ti-walk", market: "ti-building-store", shopping: "ti-shopping-bag", sunrise: "ti-sunrise", bus: "ti-bus", mountain: "ti-mountain", return: "ti-arrow-back-up", snow: "ti-snowflake", sunset: "ti-sunset-2", park: "ti-trees", city: "ti-building-skyscraper", wine: "ti-wine", temple: "ti-building-monument", uber: "ti-car" };

function AppIcon({ name }: { name: string }) { return <i aria-hidden="true" className={`ti ${iconMap[name] || "ti-point"}`} />; }

type WeatherPoint = { city: string; temp: number; code: number; fetchedAt: number; };
const weatherPlaces = [{ city: "Santiago", latitude: -33.4489, longitude: -70.6693 }, { city: "Valle Nevado", latitude: -33.3528, longitude: -70.2486 }];
const weatherLabel = (code: number) => code === 0 ? ["Céu limpo", "ti-sun"] : code <= 3 ? ["Parcialmente nublado", "ti-cloud-sun"] : code <= 48 ? ["Nevoeiro", "ti-cloud-fog"] : code <= 67 ? ["Chuva", "ti-cloud-rain"] : code <= 77 ? ["Neve", "ti-snowflake"] : code <= 82 ? ["Aguaceiros", "ti-cloud-storm"] : ["Trovoada", "ti-cloud-storm"];

function HeroCountdown() {
  const start = useMemo(() => new Date("2026-09-03T05:05:00-03:00").getTime(), []);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(id); }, []);
  const diff = start - now;
  if (diff <= 0) return <div className="hero-started"><span>A viagem começou</span><b>✈</b></div>;
  const values = [Math.floor(diff / 86400000), Math.floor((diff / 3600000) % 24), Math.floor((diff / 60000) % 60), Math.floor((diff / 1000) % 60)];
  return <div className="hero-countdown" aria-label="Contagem regressiva até ao início da viagem">{values.map((value, i) => <span key={i}><b>{String(value).padStart(2, "0")}</b><small>{["dias", "horas", "min", "seg"][i]}</small></span>)}</div>;
}

function WeatherCards() {
  const [weather, setWeather] = useState<Record<string, WeatherPoint>>({});
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    const cacheKey = "santiago-weather-v1";
    const cached = window.localStorage.getItem(cacheKey);
    if (cached) { try { const parsed = JSON.parse(cached) as Record<string, WeatherPoint>; setWeather(parsed); setUpdatedAt(Math.max(...Object.values(parsed).map(item => item.fetchedAt))); setLoading(false); } catch { window.localStorage.removeItem(cacheKey); } }
    const fetchWeather = async () => {
      try {
        const results = await Promise.all(weatherPlaces.map(async place => {
          const url = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code&temperature_unit=celsius&timezone=auto`;
          const response = await fetch(url, { headers: { Accept: "application/json" } });
          if (!response.ok) throw new Error("weather unavailable");
          const data = await response.json();
          return { city: place.city, temp: Number(data.current.temperature_2m), code: Number(data.current.weather_code), fetchedAt: Date.now() } as WeatherPoint;
        }));
        if (!cancelled) { const next = Object.fromEntries(results.map(item => [item.city, item])) as Record<string, WeatherPoint>; setWeather(next); setUpdatedAt(Date.now()); setLoading(false); window.localStorage.setItem(cacheKey, JSON.stringify(next)); }
      } catch { if (!cancelled) setLoading(false); }
    };
    fetchWeather();
    const refresh = window.setInterval(fetchWeather, 15 * 60 * 1000);
    return () => { cancelled = true; window.clearInterval(refresh); };
  }, []);
  return <div className="hero-weather" aria-label="Clima atual nas cidades do roteiro">{weatherPlaces.map(place => { const point = weather[place.city]; const [condition, icon] = point ? weatherLabel(point.code) : ["A obter dados", "ti-loader-2"]; return <div className="weather-card" key={place.city}><div className="weather-top"><span><i className="ti ti-map-pin" /> {place.city}</span><i className={`ti ${icon} ${loading && !point ? "spin" : ""}`} /></div><strong>{point ? `${Math.round(point.temp)}°C` : "—"}</strong><small>{condition}</small></div>; })}<span className="weather-updated">{updatedAt ? `atualizado ${new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(updatedAt)}` : "dados em atualização"}</span></div>;
}

function Countdown() {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const id = window.setInterval(() => setNow(new Date()), 1000); return () => window.clearInterval(id); }, []);
  const start = new Date("2026-09-03T05:05:00").getTime();
  const end = new Date("2026-09-11T00:15:00").getTime();
  const diff = start - now.getTime();
  const elapsed = now.getTime() - start;
  const inTrip = elapsed >= 0 && now.getTime() <= end;
  const progress = inTrip ? Math.min(100, Math.max(0, (elapsed / (end - start)) * 100)) : now.getTime() > end ? 100 : 0;
  const parts = diff > 0 ? [Math.floor(diff / 86400000), Math.floor((diff / 3600000) % 24), Math.floor((diff / 60000) % 60)] : [0, 0, 0];
  return <section className="countdown reveal" id="countdown"><div className="section-shell countdown-grid"><div><p className="eyebrow light">A próxima coordenada</p><h2>{diff > 0 ? "A viagem começa em" : inTrip ? `Dia ${Math.min(8, Math.floor(elapsed / 86400000) + 1)} da viagem` : "Viagem concluída"}</h2><p className="muted-light">03 setembro 2026 · primeiro embarque às 05h05</p></div><div className="count-values">{diff > 0 ? parts.map((value, i) => <div className="count-unit" key={i}><strong>{String(value).padStart(2, "0")}</strong><span>{["dias", "horas", "minutos"][i]}</span></div>) : <div className="trip-progress"><div className="progress-copy"><span>Progresso do roteiro</span><b>{Math.round(progress)}%</b></div><div className="progress-bar"><span style={{ width: `${progress}%` }} /></div></div>}</div></div></section>;
}

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openDay, setOpenDay] = useState(1);
  const [activeDay, setActiveDay] = useState(1);
  const currentDate = new Date("2026-08-26T12:00:00");
  const currentTripDay = currentDate >= new Date("2026-09-03") ? Math.min(8, Math.floor((currentDate.getTime() - new Date("2026-09-03").getTime()) / 86400000) + 1) : 0;
  const featured = useMemo(() => [
    { title: "Cajón del Maipo", kicker: "Dia 03", image: cajon, text: "Moto, piscinas aquecidas, piquenique e a cordilheira de perto." },
    { title: "Portillo", kicker: "Dia 04 · 2.880m", image: portillo, text: "A água turquesa da Laguna del Inca cercada de neve." },
    { title: "Sunset Infinitum", kicker: "Dia 05 · 3.000m", image: sunset, text: "Um sunset com vista para os Andes, em altitude." },
    { title: "Vinícola Alyan", kicker: "Dia 06", image: alyan, text: "Seis taças, snacks harmonizados e jantar informal." },
    { title: "Amor y Pasta", kicker: "Dia 07", image: amorPasta, text: "O jantar de despedida para fechar a viagem." }
  ], []);
  useEffect(() => { const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) entry.target.classList.add("is-visible"); }), { threshold: 0.12 }); document.querySelectorAll(".reveal").forEach(el => observer.observe(el)); return () => observer.disconnect(); }, []);
  useEffect(() => { const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) setActiveDay(Number((entry.target as HTMLElement).dataset.day)); }), { rootMargin: "-20% 0px -60% 0px" }); document.querySelectorAll("[data-day]").forEach(el => observer.observe(el)); return () => observer.disconnect(); }, []);
  const jump = (id: string) => { document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }); setMenuOpen(false); };
  return <div className="site-shell">
    <header className="site-nav"><a className="brand" href="#top" onClick={e => { e.preventDefault(); jump("top"); }}><img src={mark} alt="" /><span>ARAÚJO / 26</span></a><button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Fechar menu" : "Abrir menu"} aria-expanded={menuOpen}><span className="menu-glyph" aria-hidden="true">{menuOpen ? "×" : "☰"}</span></button><nav className={menuOpen ? "nav-links open" : "nav-links"}>{[["summary", "Resumo"], ["route", "Rota"], ["itinerary", "Roteiro"], ["notes", "Notas"]].map(([id, label]) => <a href={`#${id}`} key={id} onClick={e => { e.preventDefault(); jump(id); }}>{label}</a>)}</nav></header>
    <main id="top">
      <section className="hero"><video className="hero-video" autoPlay muted loop playsInline poster={hero} preload="auto" aria-hidden="true"><source src="https://res.cloudinary.com/plktnmbg/video/upload/v1787718712/0826.mp4" type="video/mp4" /></video><div className="hero-shade" /><div className="hero-content"><div className="hero-kicker"><span className="rule" /> diário de viagem · 2026</div><h1>Santiago,<br /><em>Chile.</em></h1><p className="hero-sub">Entre a cidade e a cordilheira,<br />oito dias para mudar de altitude.</p><div className="hero-meta"><span>03—10 setembro</span><span className="dot" /><span>3 pessoas</span><span className="dot" /><span>Las Condes</span></div><div className="hero-dynamic"><HeroCountdown /><WeatherCards /></div></div><button className="scroll-cue" onClick={() => jump("summary")}><span>descer para explorar</span><i className="ti ti-arrow-down" /></button><div className="hero-stamp">SCL<br /><small>33°27′S</small></div></section>
      <section className="summary section-shell reveal" id="summary"><div className="section-intro"><p className="eyebrow">01 / visão geral</p><h2>O mapa da<br /><em>viagem.</em></h2><p>Um roteiro que cruza voos, ruas, cerros, neve, vinho e mesa — com tempo para respirar entre cada coordenada.</p></div><div className="summary-cards"><div className="fact-card fact-wide"><span className="fact-label">destino</span><strong>Santiago</strong><small>Chile · Las Condes como base</small></div><div className="fact-card"><span className="fact-label">quando</span><strong>03—10</strong><small>setembro 2026</small></div><div className="fact-card"><span className="fact-label">duração</span><strong>8 dias</strong><small>7 noites em Santiago</small></div><div className="fact-card accent-card"><span className="fact-label">companhia</span><strong>3</strong><small>pessoas na viagem</small></div><div className="experience-line"><span>experiências no caminho</span><b>cidade · neve · vinho · altitude</b></div></div></section>

      <section className="route-section section-shell reveal" id="route"><div className="section-heading"><div><p className="eyebrow">02 / deslocações</p><h2>O caminho<br /><em>desenhado.</em></h2></div><p className="section-note">Uma leitura visual das principais passagens do roteiro — do primeiro voo ao regresso.</p></div><div className="route-map"><div className="route-line" /><div className="route-stop start"><span className="stop-dot" /><div><b>Belém</b><small>BEL · partida</small></div></div><div className="route-stop"><span className="stop-dot" /><div><b>São Paulo</b><small>GRU · conexão</small></div></div><div className="route-stop main"><span className="stop-dot" /><div><b>Santiago</b><small>SCL · base</small></div></div><div className="route-stop"><span className="stop-dot" /><div><b>Cajón del Maipo</b><small>moto · Dia 03</small></div></div><div className="route-stop"><span className="stop-dot" /><div><b>Portillo</b><small>2.880m · Dia 04</small></div></div><div className="route-stop"><span className="stop-dot" /><div><b>Valle Nevado</b><small>3.000m · Dia 05</small></div></div><div className="route-stop"><span className="stop-dot" /><div><b>Alyan</b><small>vinícola · Dia 06</small></div></div><div className="route-stop end"><span className="stop-dot" /><div><b>Belém</b><small>BEL · 11/09</small></div></div></div></section>
      <section className="timeline-section reveal"><div className="section-shell"><div className="section-heading"><div><p className="eyebrow">03 / oito capítulos</p><h2>Uma semana<br /><em>em movimento.</em></h2></div><p className="section-note">Toque num dia para ir diretamente ao seu itinerário.</p></div><div className="timeline">{days.map(day => <button key={day.id} className={`timeline-node ${activeDay === day.id ? "active" : ""}`} onClick={() => { setOpenDay(day.id); jump(`day-${day.id}`); }}><span className="timeline-number">0{day.id}</span><span className="timeline-date">{day.date}</span><strong>{day.title}</strong></button>)}</div></div></section>
      <section className="itinerary section-shell" id="itinerary"><div className="section-intro reveal"><p className="eyebrow">04 / o roteiro</p><h2>Dia a dia,<br /><em>sem pressa.</em></h2><p>Abra cada capítulo para consultar horários, deslocações e pequenas notas de preparação.</p></div><div className="days-list">{days.map(day => <article className={`day-card reveal ${openDay === day.id ? "expanded" : ""}`} id={`day-${day.id}`} data-day={day.id} key={day.id}><button className={`day-header tone-${day.tone}`} onClick={() => setOpenDay(openDay === day.id ? 0 : day.id)} aria-expanded={openDay === day.id}><span className="day-badge">{day.date}</span><span className="day-title"><b>Dia {day.id} — {day.title}</b><small>{day.route}</small></span><i className={`ti ${openDay === day.id ? "ti-minus" : "ti-plus"}`} /></button><div className="day-content"><div className="activity-list">{day.activities.map((activity, index) => <div className="activity" key={`${day.id}-${index}`}><time>{activity[0]}</time><div className="activity-icon"><AppIcon name={String(activity[3])} /></div><div className="activity-copy"><h3>{activity[1]}</h3><p>{activity[2]}</p>{Array.isArray(activity[4]) && <div className="tags">{(activity[4] as string[]).map((tag, i) => <span className={tag.toLowerCase().includes("confirmar") || tag.toLowerCase().includes("sem ") || tag.toLowerCase().includes("reembolso") ? "tag alert" : "tag"} key={i}><AppIcon name={tag.toLowerCase().includes("metrô") ? "train" : tag.toLowerCase().includes("uber") ? "uber" : tag.toLowerCase().includes("transfer") ? "bus" : "walk"} />{tag}</span>)}</div>}</div></div>)}</div></div></article>)}</div></section>
      <section className="featured-section reveal"><div className="section-shell"><div className="section-heading"><div><p className="eyebrow">05 / momentos</p><h2>O que fica<br /><em>na memória.</em></h2></div><p className="section-note">Cinco cenas que dão o tom desta passagem pelos Andes.</p></div><div className="featured-grid">{featured.map((item, i) => <div className={`feature-card feature-${i + 1}`} key={item.title}><img src={item.image} alt="" loading="lazy" decoding="async" /><div className="feature-overlay" /><div className="feature-copy"><span>{item.kicker}</span><h3>{item.title}</h3><p>{item.text}</p></div></div>)}</div></div></section>
      <section className="stay-food section-shell reveal" id="notes"><div className="stay-card"><div className="stay-photo" style={{ backgroundImage: `url(${iconHotel})` }} /><div className="stay-copy"><p className="eyebrow">06 / base</p><h2>Icon<br /><em>Hotel.</em></h2><p>Alonso de Cordova 6050<br />Piso 23 · Las Condes</p><span className="mini-note"><AppIcon name="hotel" /> base da viagem</span></div></div><div className="food-column"><p className="eyebrow">07 / à mesa</p><h2>Duas pausas<br /><em>para saborear.</em></h2><div className="food-card"><div><span>Dia 06 · Vinícola Alyan</span><h3>Degustação de 6 taças,<br />snacks e jantar informal.</h3></div><img src={alyan} alt="" loading="lazy" decoding="async" /></div><div className="food-card simple"><div><span>Dia 07 · jantar de despedida</span><h3>Amor y Pasta</h3><p>Ambiente especial para fechar a viagem.</p></div><i className="ti ti-tools-kitchen-2" /></div></div></section>
      <section className="practical-section reveal"><div className="section-shell"><div className="section-heading"><div><p className="eyebrow">08 / notas de campo</p><h2>Antes de<br /><em>partir.</em></h2></div><p className="section-note">Tudo o que o próprio roteiro pede para ter em mente.</p></div><div className="notes-grid"><div className="note-card"><i className="ti ti-cash" /><span>moeda</span><strong>Peso chileno</strong><p>Câmbio na Rua Agustinas. Taxas geralmente melhores que no aeroporto.</p></div><div className="note-card"><i className="ti ti-language" /><span>idioma</span><strong>Espanhol</strong><p>Informação adicional: a confirmar.</p></div><div className="note-card"><i className="ti ti-train" /><span>transporte</span><strong>Metrô + Uber</strong><p>O roteiro alterna metrô, caminhada, Uber e transfers incluídos.</p></div><div className="note-card"><i className="ti ti-passport" /><span>documentos</span><strong>A confirmar</strong><p>Verificar documentos necessários antes da partida.</p></div><div className="note-card altitude"><i className="ti ti-mountain" /><span>atenção à altitude</span><strong>2.880m — 3.000m</strong><p>Portillo e Sunset Infinitum. Hidratação essencial; altitude pode causar mal-estar.</p></div></div></div></section>
      <footer className="closing"><div className="closing-mark"><img src={mark} alt="" /></div><p className="eyebrow light">Santiago · setembro 2026</p><h2>O roteiro termina.<br /><em>A paisagem fica.</em></h2><span className="closing-line" /><p className="site-credit">Desenvolvido por ENDRYW</p></footer>
    </main>
  </div>;
}
